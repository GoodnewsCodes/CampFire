import { Server, Socket } from 'socket.io';
import {
  DifficultyLevel,
  getSeenQuestionsForUsers,
  getUserById,
  markQuestionsSeen,
  recordGameCompletion,
} from './db.js';
import {
  EMOJI_PICTIONARY_QUESTIONS,
  EmojiPictionaryQuestion,
  pickRandomEmojiPictionary,
  pickRandomRiddles,
  pickRandomTrivia,
  pickRandomWhoSaidIt,
  pickSkribblWordChoices,
  RIDDLE_QUESTIONS,
  RiddleQuestion,
  SKRIBBL_WORDS,
  SkribblWord,
  TRIVIA_QUESTIONS,
  TriviaQuestion,
  WHO_SAID_IT_QUESTIONS,
  WhoSaidItQuestion,
} from './data/questions.js';

export type GameType = 'trivia' | 'riddles' | 'who_said_it' | 'emoji_pictionary' | 'skribbl';
export type PowerUpType = 'fifty_fifty' | 'double_points' | 'time_freeze';

export interface PlayerState {
  socketId: string;
  userId: string;
  nickname: string;
  avatarUrl?: string;
  difficulty: DifficultyLevel;
  score: number;
  inGameStreak: number;
  bestInGameStreak: number;
  powerUps: Record<PowerUpType, boolean>;
  answeredThisRound: boolean;
  lastRoundPoints: number;
  lastRoundCorrect: boolean;
  doubleActiveThisRound: boolean;
  freezeActiveThisRound: boolean;
}

type RoomPhase = 'lobby' | 'playing' | 'reveal' | 'finished';

interface SkribblStrokeSegment {
  strokeId: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  size: number;
}

interface SkribblRoomData {
  drawerOrder: string[];
  currentDrawerId: string;
  wordChoices: SkribblWord[];
  selectedWord: SkribblWord | null;
  revealedIndices: Set<number>;
  usedWords: Set<string>;
  seenByPlayer: Set<string>[];
  strokes: SkribblStrokeSegment[];
  hintTimers: NodeJS.Timeout[];
}

interface RoomState {
  code: string;
  hostUserId: string;
  gameType: GameType;
  roundCount: number;
  difficulty: DifficultyLevel;
  isEndless?: boolean;
  phase: RoomPhase;
  currentRound: number; // 0-indexed
  players: Map<string, PlayerState>; // keyed by userId
  triviaQuestions: TriviaQuestion[];
  riddleQuestions: RiddleQuestion[];
  whoSaidItQuestions: WhoSaidItQuestion[];
  emojiQuestions: EmojiPictionaryQuestion[];
  skribbl?: SkribblRoomData;
  roundStartTime: number;
  roundDurationMs: number;
  cluesRevealed: number; // 1..4 for riddles
  timer?: NodeJS.Timeout;
  clueTimer?: NodeJS.Timeout;
}

const DIFFICULTY_MULTIPLIER: Record<DifficultyLevel, number> = {
  easy: 0.75,
  medium: 1,
  hard: 1.5,
};

const SCORING = {
  triviaBase: 50,
  triviaSpeedBonus: 50,
  riddleClueBase: { 1: 100, 2: 75, 3: 50, 4: 25 } as Record<number, number>,
  promptBase: 50,
  promptSpeedBonus: 50,
  skribblGuessBase: 35,
  skribblSpeedBonus: 45,
  skribblDrawerPerGuess: 15,
  maxStreakBonusSteps: 4,
  streakStepMultiplier: 0.25, // up to 2.0x
};

function getStreakMultiplier(inGameStreak: number): number {
  return 1 + Math.min(inGameStreak - 1, SCORING.maxStreakBonusSteps) * SCORING.streakStepMultiplier;
}

const rooms = new Map<string, RoomState>();
const onlineUsers = new Map<string, Set<string>>();

export function isUserOnline(userId: string): boolean {
  const sockets = onlineUsers.get(userId);
  return Boolean(sockets && sockets.size > 0);
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

function serializePlayers(room: RoomState) {
  return Array.from(room.players.values())
    .map((p) => ({
      userId: p.userId,
      nickname: p.nickname,
      avatarUrl: p.avatarUrl,
      score: p.score,
      inGameStreak: p.inGameStreak,
      bestInGameStreak: p.bestInGameStreak,
      powerUps: p.powerUps,
      answeredThisRound: p.answeredThisRound,
      lastRoundPoints: p.lastRoundPoints,
      lastRoundCorrect: p.lastRoundCorrect,
    }))
    .sort((a, b) => b.score - a.score);
}

function emitRoomState(io: Server, room: RoomState) {
  io.to(room.code).emit('room:state', {
    code: room.code,
    hostUserId: room.hostUserId,
    gameType: room.gameType,
    roundCount: room.roundCount,
    difficulty: room.difficulty,
    phase: room.phase,
    currentRound: room.currentRound,
    players: serializePlayers(room),
  });
}

function clearRoomTimers(room: RoomState) {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = undefined;
  }
  if (room.clueTimer) {
    clearInterval(room.clueTimer);
    room.clueTimer = undefined;
  }
  if (room.skribbl?.hintTimers.length) {
    for (const t of room.skribbl.hintTimers) clearTimeout(t);
    room.skribbl.hintTimers = [];
  }
}

function revealNextRiddleClue(io: Server, room: RoomState): boolean {
  const r = getRiddleQ(room);
  if (!r || room.cluesRevealed >= r.clues.length) return false;
  room.cluesRevealed += 1;
  io.to(room.code).emit('game:riddle_clue', {
    clues: r.clues.slice(0, room.cluesRevealed),
    cluesRevealed: room.cluesRevealed,
  });
  return true;
}

function maskSkribblWord(word: string, revealedIndices: Set<number>): string {
  return word
    .split('')
    .map((ch, idx) => {
      if (ch === ' ' || ch === "'" || ch === '-') return ch;
      return revealedIndices.has(idx) ? ch : '_';
    })
    .join('');
}

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

function normalizeGuess(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTriviaQ(room: RoomState) {
  return room.triviaQuestions[room.currentRound % room.triviaQuestions.length];
}

function getRiddleQ(room: RoomState) {
  return room.riddleQuestions[room.currentRound % room.riddleQuestions.length];
}

function getWhoSaidItQ(room: RoomState) {
  return room.whoSaidItQuestions[room.currentRound % room.whoSaidItQuestions.length];
}

function getEmojiQ(room: RoomState) {
  return room.emojiQuestions[room.currentRound % room.emojiQuestions.length];
}

export function registerGameHandlers(io: Server) {
  function startRound(room: RoomState) {
    clearRoomTimers(room);
    room.phase = 'playing';
    room.roundStartTime = Date.now();

    for (const p of room.players.values()) {
      p.answeredThisRound = false;
      p.lastRoundPoints = 0;
      p.lastRoundCorrect = false;
      p.doubleActiveThisRound = false;
      p.freezeActiveThisRound = false;
    }

    emitRoomState(io, room);

    if (room.gameType === 'trivia') {
      const q = getTriviaQ(room);
      void markQuestionsSeen(
        Array.from(room.players.keys()),
        'trivia',
        [q.id],
        TRIVIA_QUESTIONS.length
      );
      room.roundDurationMs = 15000;
      io.to(room.code).emit('game:trivia_question', {
        round: room.currentRound + 1,
        totalRounds: room.isEndless ? 0 : room.roundCount,
        category: q.category,
        question: q.question,
        options: q.options,
        durationMs: room.roundDurationMs,
      });

      room.timer = setTimeout(() => {
        revealRound(room);
      }, room.roundDurationMs);
    } else if (room.gameType === 'riddles') {
      const r = getRiddleQ(room);
      void markQuestionsSeen(
        Array.from(room.players.keys()),
        'riddles',
        [r.id],
        RIDDLE_QUESTIONS.length
      );
      const isSoloEndless = Boolean(room.isEndless);
      room.roundDurationMs = isSoloEndless
        ? 0
        : Math.max(18000, r.clues.length * 8000);
      room.cluesRevealed = 1;

      io.to(room.code).emit('game:riddle_question', {
        round: room.currentRound + 1,
        totalRounds: isSoloEndless ? 0 : room.roundCount,
        category: r.category,
        clues: [r.clues[0]],
        cluesRevealed: 1,
        totalClues: r.clues.length,
        durationMs: room.roundDurationMs,
      });

      if (!isSoloEndless && r.clues.length > 1) {
        const clueIntervalMs = Math.floor(room.roundDurationMs / r.clues.length);
        room.clueTimer = setInterval(() => {
          if (room.phase !== 'playing') return;
          if (!revealNextRiddleClue(io, room) && room.clueTimer) {
            clearInterval(room.clueTimer);
            room.clueTimer = undefined;
          }
        }, clueIntervalMs);
      }

      if (!isSoloEndless) {
        room.timer = setTimeout(() => {
          revealRound(room);
        }, room.roundDurationMs);
      }
    } else if (room.gameType === 'who_said_it') {
      const q = getWhoSaidItQ(room);
      void markQuestionsSeen(
        Array.from(room.players.keys()),
        'who_said_it',
        [q.id],
        WHO_SAID_IT_QUESTIONS.length
      );
      room.roundDurationMs = 18000;
      io.to(room.code).emit('game:prompt_question', {
        round: room.currentRound + 1,
        totalRounds: room.isEndless ? 0 : room.roundCount,
        gameType: 'who_said_it',
        promptTitle: 'Who Said It?',
        content: q.quote,
        subPrompt: 'Who said this?',
        durationMs: room.roundDurationMs,
      });

      room.timer = setTimeout(() => {
        revealRound(room);
      }, room.roundDurationMs);
    } else if (room.gameType === 'emoji_pictionary') {
      const q = getEmojiQ(room);
      void markQuestionsSeen(
        Array.from(room.players.keys()),
        'emoji_pictionary',
        [q.id],
        EMOJI_PICTIONARY_QUESTIONS.length
      );
      room.roundDurationMs = 20000;
      io.to(room.code).emit('game:prompt_question', {
        round: room.currentRound + 1,
        totalRounds: room.isEndless ? 0 : room.roundCount,
        gameType: 'emoji_pictionary',
        promptTitle: 'Bible Emoji Pictionary',
        content: q.emojis,
        subPrompt: q.prompt,
        durationMs: room.roundDurationMs,
      });

      room.timer = setTimeout(() => {
        revealRound(room);
      }, room.roundDurationMs);
    } else if (room.gameType === 'skribbl' && room.skribbl) {
      const activeIds = Array.from(room.players.keys());
      const candidateId = room.skribbl.drawerOrder[room.currentRound % room.skribbl.drawerOrder.length];
      const drawerId = room.players.has(candidateId) ? candidateId : activeIds[0];
      const drawer = room.players.get(drawerId);
      if (!drawer) return;

      const choices = pickSkribblWordChoices(
        room.skribbl.usedWords,
        3,
        room.skribbl.seenByPlayer
      );
      room.skribbl.currentDrawerId = drawerId;
      room.skribbl.wordChoices = choices;
      room.skribbl.selectedWord = null;
      room.skribbl.revealedIndices = new Set();
      room.skribbl.strokes = [];
      room.roundDurationMs = 12000;

      io.to(room.code).emit('game:skribbl_state', {
        round: room.currentRound + 1,
        totalRounds: room.roundCount,
        phase: 'choosing',
        drawerId,
        drawerNickname: drawer.nickname,
        maskedWord: '',
        category: '',
        durationMs: room.roundDurationMs,
      });

      io.to(drawer.socketId).emit('game:skribbl_choices', { choices });

      room.timer = setTimeout(() => {
        if (room.phase === 'playing' && room.skribbl && !room.skribbl.selectedWord) {
          beginSkribblDrawing(room, choices[0]);
        }
      }, room.roundDurationMs);
    }
  }

  function beginSkribblDrawing(room: RoomState, word: SkribblWord) {
    if (!room.skribbl || room.phase !== 'playing') return;
    clearRoomTimers(room);

    room.skribbl.selectedWord = word;
    room.skribbl.usedWords.add(word.word);
    for (const set of room.skribbl.seenByPlayer) {
      set.add(word.word);
    }
    void markQuestionsSeen(
      Array.from(room.players.keys()),
      'skribbl',
      [word.word],
      SKRIBBL_WORDS.length
    );
    room.skribbl.revealedIndices = new Set();
    room.roundStartTime = Date.now();
    room.roundDurationMs = 60000;

    const drawer = room.players.get(room.skribbl.currentDrawerId);
    io.to(room.code).emit('game:skribbl_state', {
      round: room.currentRound + 1,
      totalRounds: room.roundCount,
      phase: 'drawing',
      drawerId: room.skribbl.currentDrawerId,
      drawerNickname: drawer?.nickname ?? 'Drawer',
      maskedWord: maskSkribblWord(word.word, room.skribbl.revealedIndices),
      category: word.category,
      durationMs: room.roundDurationMs,
    });

    if (drawer) {
      io.to(drawer.socketId).emit('game:skribbl_word', {
        word: word.word,
        reference: word.reference,
      });
    }

    const revealLetter = () => {
      if (!room.skribbl || room.phase !== 'playing' || !room.skribbl.selectedWord) return;
      const w = room.skribbl.selectedWord.word;
      const unrevealed: number[] = [];
      for (let i = 0; i < w.length; i++) {
        const ch = w[i];
        if (ch !== ' ' && ch !== "'" && ch !== '-' && !room.skribbl.revealedIndices.has(i)) {
          unrevealed.push(i);
        }
      }
      if (unrevealed.length <= 1) return;
      const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
      room.skribbl.revealedIndices.add(pick);
      io.to(room.code).emit('game:skribbl_hint', {
        maskedWord: maskSkribblWord(w, room.skribbl.revealedIndices),
      });
    };

    room.skribbl.hintTimers = [
      setTimeout(revealLetter, 25000),
      setTimeout(revealLetter, 45000),
    ];

    room.timer = setTimeout(() => {
      revealRound(room);
    }, room.roundDurationMs);
  }

  function revealRound(room: RoomState) {
    if (room.phase !== 'playing') return;
    clearRoomTimers(room);
    room.phase = 'reveal';

    // Reset streaks for players who didn't answer or got it wrong
    for (const p of room.players.values()) {
      if (!p.answeredThisRound || !p.lastRoundCorrect) {
        p.inGameStreak = 0;
      }
    }

    emitRoomState(io, room);

    if (room.gameType === 'trivia') {
      const q = getTriviaQ(room);
      io.to(room.code).emit('game:trivia_reveal', {
        correctIndex: q.correctIndex,
        reference: q.reference,
        funFact: q.funFact,
        players: serializePlayers(room),
      });
    } else if (room.gameType === 'riddles') {
      const r = getRiddleQ(room);
      io.to(room.code).emit('game:riddle_reveal', {
        answer: r.answer,
        reference: r.reference,
        revealNote: r.revealNote,
        players: serializePlayers(room),
      });
    } else if (room.gameType === 'who_said_it') {
      const q = getWhoSaidItQ(room);
      io.to(room.code).emit('game:prompt_reveal', {
        answer: q.answer,
        reference: q.reference,
        players: serializePlayers(room),
      });
    } else if (room.gameType === 'emoji_pictionary') {
      const q = getEmojiQ(room);
      io.to(room.code).emit('game:prompt_reveal', {
        answer: q.answer,
        reference: q.reference,
        revealNote: q.revealNote,
        players: serializePlayers(room),
      });
    } else if (room.gameType === 'skribbl' && room.skribbl) {
      const word = room.skribbl.selectedWord ?? room.skribbl.wordChoices[0];
      io.to(room.code).emit('game:skribbl_reveal', {
        word: word?.word ?? '',
        reference: word?.reference ?? '',
        players: serializePlayers(room),
      });
    }

    room.timer = setTimeout(async () => {
      if (room.isEndless) {
        room.currentRound += 1;
        const deckLen =
          room.gameType === 'trivia'
            ? room.triviaQuestions.length
            : room.gameType === 'riddles'
              ? room.riddleQuestions.length
              : room.gameType === 'who_said_it'
                ? room.whoSaidItQuestions.length
                : room.emojiQuestions.length;
        if (deckLen > 0 && room.currentRound % deckLen === 0) {
          const seenMap = await getSeenQuestionsForUsers(
            Array.from(room.players.keys()),
            room.gameType
          );
          const seenSets = Array.from(seenMap.values());
          if (room.gameType === 'trivia') room.triviaQuestions = pickRandomTrivia(999, seenSets, room.difficulty);
          else if (room.gameType === 'riddles') room.riddleQuestions = pickRandomRiddles(999, seenSets, room.difficulty);
          else if (room.gameType === 'who_said_it') room.whoSaidItQuestions = pickRandomWhoSaidIt(999, seenSets, room.difficulty);
          else if (room.gameType === 'emoji_pictionary') room.emojiQuestions = pickRandomEmojiPictionary(999, seenSets, room.difficulty);
        }
        startRound(room);
      } else if (room.currentRound + 1 < room.roundCount) {
        room.currentRound += 1;
        startRound(room);
      } else {
        finishGame(room);
      }
    }, 5000);
  }

  async function finishGame(room: RoomState) {
    clearRoomTimers(room);
    room.phase = 'finished';

    const updatedProfiles: Record<string, { currentStreak: number; longestStreak: number; totalPoints: number }> = {};
    await Promise.all(
      Array.from(room.players.values()).map(async (p) => {
        const updated = await recordGameCompletion(p.userId, p.score);
        if (updated) {
          updatedProfiles[p.userId] = {
            currentStreak: updated.currentStreak,
            longestStreak: updated.longestStreak,
            totalPoints: updated.totalPoints,
          };
        }
      })
    );

    emitRoomState(io, room);
    io.to(room.code).emit('game:finished', {
      players: serializePlayers(room),
      updatedProfiles,
    });
  }

  async function initializeRoomMatch(room: RoomState) {
    for (const p of room.players.values()) {
      p.score = 0;
      p.inGameStreak = 0;
      p.bestInGameStreak = 0;
      p.powerUps = { fifty_fifty: true, double_points: true, time_freeze: true };
    }

    const playerIds = Array.from(room.players.keys());
    const seenMap = await getSeenQuestionsForUsers(playerIds, room.gameType);
    const seenSets = Array.from(seenMap.values());

    room.currentRound = 0;
    const pickCount = room.isEndless ? 999 : room.roundCount;
    if (room.gameType === 'trivia') {
      room.triviaQuestions = pickRandomTrivia(pickCount, seenSets, room.difficulty);
      room.roundCount = room.isEndless ? 0 : room.triviaQuestions.length;
    } else if (room.gameType === 'riddles') {
      room.riddleQuestions = pickRandomRiddles(pickCount, seenSets, room.difficulty);
      room.roundCount = room.isEndless ? 0 : room.riddleQuestions.length;
    } else if (room.gameType === 'who_said_it') {
      room.whoSaidItQuestions = pickRandomWhoSaidIt(pickCount, seenSets, room.difficulty);
      room.roundCount = room.isEndless ? 0 : room.whoSaidItQuestions.length;
    } else if (room.gameType === 'emoji_pictionary') {
      room.emojiQuestions = pickRandomEmojiPictionary(pickCount, seenSets, room.difficulty);
      room.roundCount = room.isEndless ? 0 : room.emojiQuestions.length;
    } else {
      room.skribbl = {
        drawerOrder: Array.from(room.players.keys()),
        currentDrawerId: '',
        wordChoices: [],
        selectedWord: null,
        revealedIndices: new Set(),
        usedWords: new Set(),
        seenByPlayer: seenSets,
        strokes: [],
        hintTimers: [],
      };
    }
  }

  io.on('connection', (socket: Socket) => {
    const connUserId = socket.data.userId as string | undefined;
    if (connUserId) {
      socket.join(`user:${connUserId}`);
      let set = onlineUsers.get(connUserId);
      const wasOffline = !set || set.size === 0;
      if (!set) {
        set = new Set();
        onlineUsers.set(connUserId, set);
      }
      set.add(socket.id);
      if (wasOffline) {
        io.emit('presence:update', { userId: connUserId, online: true });
      }
    }

    socket.on(
      'dm:send',
      async (
        payload: { toUserId: string; text: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const fromUserId = socket.data.userId as string | undefined;
        if (!fromUserId || !payload.toUserId || !payload.text?.trim()) {
          ack?.({ ok: false, error: 'Invalid message.' });
          return;
        }
        if (!isUserOnline(payload.toUserId)) {
          ack?.({ ok: false, error: 'Friend is offline.' });
          return;
        }
        const profile = await getUserById(fromUserId);
        const msg = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          fromUserId,
          toUserId: payload.toUserId,
          fromNickname: profile?.nickname || 'Player',
          text: payload.text.trim().slice(0, 300),
          createdAt: new Date().toISOString(),
        };
        io.to(`user:${payload.toUserId}`).emit('dm:message', msg);
        io.to(`user:${fromUserId}`).emit('dm:message', msg);
        ack?.({ ok: true });
      }
    );

    socket.on(
      'room:create',
      async (
        payload: { gameType?: GameType; roundCount?: number; solo?: boolean },
        ack?: (res: { ok: boolean; code?: string; error?: string }) => void
      ) => {
        const userId = socket.data.userId as string;
        const profile = await getUserById(userId);
        if (!profile || !profile.nickname) {
          ack?.({ ok: false, error: 'Complete onboarding before creating a room.' });
          return;
        }

        const code = generateRoomCode();
        const player: PlayerState = {
          socketId: socket.id,
          userId,
          nickname: profile.nickname,
          avatarUrl: profile.avatarUrl,
          difficulty: profile.difficulty ?? 'medium',
          score: 0,
          inGameStreak: 0,
          bestInGameStreak: 0,
          powerUps: { fifty_fifty: true, double_points: true, time_freeze: true },
          answeredThisRound: false,
          lastRoundPoints: 0,
          lastRoundCorrect: false,
          doubleActiveThisRound: false,
          freezeActiveThisRound: false,
        };

        const isEndlessSolo = Boolean(payload.solo && (payload.gameType ?? 'trivia') !== 'skribbl');
        const room: RoomState = {
          code,
          hostUserId: userId,
          gameType: payload.gameType ?? 'trivia',
          roundCount: isEndlessSolo ? 0 : (payload.roundCount ?? 5),
          difficulty: profile.difficulty ?? 'medium',
          isEndless: isEndlessSolo,
          phase: 'lobby',
          currentRound: 0,
          players: new Map([[userId, player]]),
          triviaQuestions: [],
          riddleQuestions: [],
          whoSaidItQuestions: [],
          emojiQuestions: [],
          roundStartTime: 0,
          roundDurationMs: 15000,
          cluesRevealed: 1,
        };

        rooms.set(code, room);
        socket.join(code);
        socket.data.roomCode = code;

        if (payload.solo && room.gameType !== 'skribbl') {
          await initializeRoomMatch(room);
          startRound(room);
        } else {
          emitRoomState(io, room);
        }
        ack?.({ ok: true, code });
      }
    );

    socket.on(
      'room:join',
      async (
        payload: { code: string },
        ack?: (res: { ok: boolean; code?: string; error?: string }) => void
      ) => {
        const userId = socket.data.userId as string;
        const profile = await getUserById(userId);
        if (!profile || !profile.nickname) {
          ack?.({ ok: false, error: 'Complete onboarding before joining a room.' });
          return;
        }

        const code = payload.code.trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          ack?.({ ok: false, error: 'Room not found. Double-check the 4-letter code!' });
          return;
        }
        if (room.phase !== 'lobby') {
          ack?.({ ok: false, error: 'That game is already in progress!' });
          return;
        }

        const existing = room.players.get(userId);
        if (existing) {
          existing.socketId = socket.id;
          existing.nickname = profile.nickname;
          existing.avatarUrl = profile.avatarUrl;
          existing.difficulty = profile.difficulty ?? 'medium';
        } else {
          room.players.set(userId, {
            socketId: socket.id,
            userId,
            nickname: profile.nickname,
            avatarUrl: profile.avatarUrl,
            difficulty: profile.difficulty ?? 'medium',
            score: 0,
            inGameStreak: 0,
            bestInGameStreak: 0,
            powerUps: { fifty_fifty: true, double_points: true, time_freeze: true },
            answeredThisRound: false,
            lastRoundPoints: 0,
            lastRoundCorrect: false,
            doubleActiveThisRound: false,
            freezeActiveThisRound: false,
          });
        }

        socket.join(code);
        socket.data.roomCode = code;
        emitRoomState(io, room);
        ack?.({ ok: true, code });
      }
    );

    socket.on(
      'room:configure',
      (payload: { code: string; gameType: GameType; roundCount: number; difficulty?: DifficultyLevel }) => {
        const room = rooms.get(payload.code);
        if (!room || room.hostUserId !== socket.data.userId || room.phase !== 'lobby') return;
        room.gameType = payload.gameType;
        room.roundCount = Math.max(3, Math.min(8, payload.roundCount));
        if (payload.difficulty === 'easy' || payload.difficulty === 'medium' || payload.difficulty === 'hard') {
          room.difficulty = payload.difficulty;
        }
        emitRoomState(io, room);
      }
    );

    socket.on('room:reaction', (payload: { code: string; emoji: string }) => {
      const room = rooms.get(payload.code);
      if (!room) return;
      const player = room.players.get(socket.data.userId);
      io.to(room.code).emit('room:reaction', {
        id: `${Date.now()}-${Math.random()}`,
        nickname: player?.nickname ?? 'Player',
        emoji: payload.emoji,
      });
    });

    socket.on('game:start', async (payload: { code: string }) => {
      const room = rooms.get(payload.code);
      if (!room || room.hostUserId !== socket.data.userId) return;

      await initializeRoomMatch(room);
      startRound(room);
    });

    socket.on('game:return_lobby', (payload: { code: string }) => {
      const room = rooms.get(payload.code);
      if (!room || room.hostUserId !== socket.data.userId) return;
      clearRoomTimers(room);
      room.phase = 'lobby';
      room.currentRound = 0;
      emitRoomState(io, room);
    });

    socket.on(
      'game:use_powerup',
      (
        payload: { code: string; powerUp: PowerUpType },
        ack?: (res: { ok: boolean; eliminatedIndices?: number[] }) => void
      ) => {
        const room = rooms.get(payload.code);
        if (!room || room.phase !== 'playing' || room.gameType !== 'trivia') return;
        const player = room.players.get(socket.data.userId);
        if (!player || !player.powerUps[payload.powerUp] || player.answeredThisRound) {
          ack?.({ ok: false });
          return;
        }

        player.powerUps[payload.powerUp] = false;

        if (payload.powerUp === 'fifty_fifty') {
          const q = getTriviaQ(room);
          const wrongIndices = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
          const eliminatedIndices = wrongIndices.sort(() => Math.random() - 0.5).slice(0, 2);
          emitRoomState(io, room);
          ack?.({ ok: true, eliminatedIndices });
          return;
        }

        if (payload.powerUp === 'double_points') {
          player.doubleActiveThisRound = true;
        } else if (payload.powerUp === 'time_freeze') {
          player.freezeActiveThisRound = true;
        }

        emitRoomState(io, room);
        ack?.({ ok: true });
      }
    );

    socket.on('game:trivia_answer', (payload: { code: string; optionIndex: number }) => {
      const room = rooms.get(payload.code);
      if (!room || room.phase !== 'playing' || room.gameType !== 'trivia') return;
      const player = room.players.get(socket.data.userId);
      if (!player || player.answeredThisRound) return;

      const q = getTriviaQ(room);
      player.answeredThisRound = true;
      const isCorrect = payload.optionIndex === q.correctIndex;
      player.lastRoundCorrect = isCorrect;

      if (isCorrect) {
        const elapsed = Date.now() - room.roundStartTime;
        const speedRatio = player.freezeActiveThisRound
          ? 1
          : Math.max(0, 1 - elapsed / room.roundDurationMs);
        const basePoints = Math.round(SCORING.triviaBase + speedRatio * SCORING.triviaSpeedBonus);

        player.inGameStreak += 1;
        if (player.inGameStreak > player.bestInGameStreak) {
          player.bestInGameStreak = player.inGameStreak;
        }

        const streakMultiplier = getStreakMultiplier(player.inGameStreak);
        const powerMultiplier = player.doubleActiveThisRound ? 2 : 1;
        const diffMultiplier = DIFFICULTY_MULTIPLIER[player.difficulty];
        const earned = Math.round(basePoints * streakMultiplier * powerMultiplier * diffMultiplier);

        player.lastRoundPoints = earned;
        player.score += earned;
      } else {
        player.inGameStreak = 0;
        player.lastRoundPoints = 0;
      }

      emitRoomState(io, room);

      // If everyone answered, reveal early
      const allAnswered = Array.from(room.players.values()).every((p) => p.answeredThisRound);
      if (allAnswered) {
        revealRound(room);
      }
    });

    socket.on(
      'game:riddle_guess',
      (
        payload: { code: string; guess: string },
        ack?: (res: { correct: boolean; points?: number }) => void
      ) => {
        const room = rooms.get(payload.code);
        if (!room || room.phase !== 'playing' || room.gameType !== 'riddles') return;
        const player = room.players.get(socket.data.userId);
        if (!player || player.answeredThisRound) return;

        const r = getRiddleQ(room);
        const normalized = normalizeGuess(payload.guess);
        const isCorrect = r.aliases.some((a) => normalizeGuess(a) === normalized);

        if (!isCorrect) {
          ack?.({ correct: false });
          return;
        }

        player.answeredThisRound = true;
        player.lastRoundCorrect = true;
        player.inGameStreak += 1;
        if (player.inGameStreak > player.bestInGameStreak) {
          player.bestInGameStreak = player.inGameStreak;
        }

        const base = SCORING.riddleClueBase[room.cluesRevealed] ?? SCORING.riddleClueBase[4];
        const streakMultiplier = getStreakMultiplier(player.inGameStreak);
        const diffMultiplier = DIFFICULTY_MULTIPLIER[player.difficulty];
        const earned = Math.round(base * streakMultiplier * diffMultiplier);

        player.lastRoundPoints = earned;
        player.score += earned;

        io.to(room.code).emit('game:riddle_solved_by', {
          nickname: player.nickname,
          cluesRevealed: room.cluesRevealed,
          points: earned,
        });

        emitRoomState(io, room);
        ack?.({ correct: true, points: earned });

        const allSolved = Array.from(room.players.values()).every((p) => p.answeredThisRound);
        if (allSolved) {
          revealRound(room);
        }
      }
    );

    socket.on('game:riddle_next_clue', (payload: { code: string }) => {
      const room = rooms.get(payload.code);
      if (!room || room.phase !== 'playing' || room.gameType !== 'riddles' || !room.isEndless) {
        return;
      }
      if (room.hostUserId !== socket.data.userId) return;
      revealNextRiddleClue(io, room);
    });

    socket.on('game:riddle_skip', (payload: { code: string }) => {
      const room = rooms.get(payload.code);
      if (!room || room.phase !== 'playing' || room.gameType !== 'riddles' || !room.isEndless) {
        return;
      }
      if (room.hostUserId !== socket.data.userId) return;
      revealRound(room);
    });

    socket.on(
      'game:prompt_guess',
      (
        payload: { code: string; guess: string },
        ack?: (res: { correct: boolean; points?: number }) => void
      ) => {
        const room = rooms.get(payload.code);
        if (
          !room ||
          room.phase !== 'playing' ||
          (room.gameType !== 'who_said_it' && room.gameType !== 'emoji_pictionary')
        ) {
          return;
        }
        const player = room.players.get(socket.data.userId);
        if (!player || player.answeredThisRound) return;

        const currentItem =
          room.gameType === 'who_said_it'
            ? getWhoSaidItQ(room)
            : getEmojiQ(room);
        const normalized = normalizeGuess(payload.guess);
        const isCorrect = currentItem.aliases.some((a) => normalizeGuess(a) === normalized);

        if (!isCorrect) {
          ack?.({ correct: false });
          return;
        }

        player.answeredThisRound = true;
        player.lastRoundCorrect = true;
        player.inGameStreak += 1;
        if (player.inGameStreak > player.bestInGameStreak) {
          player.bestInGameStreak = player.inGameStreak;
        }

        const elapsed = Date.now() - room.roundStartTime;
        const speedRatio = Math.max(0, 1 - elapsed / room.roundDurationMs);
        const basePoints = Math.round(SCORING.promptBase + speedRatio * SCORING.promptSpeedBonus);
        const streakMultiplier = getStreakMultiplier(player.inGameStreak);
        const diffMultiplier = DIFFICULTY_MULTIPLIER[player.difficulty];
        const earned = Math.round(basePoints * streakMultiplier * diffMultiplier);

        player.lastRoundPoints = earned;
        player.score += earned;

        io.to(room.code).emit('game:prompt_solved_by', {
          nickname: player.nickname,
          points: earned,
        });

        emitRoomState(io, room);
        ack?.({ correct: true, points: earned });

        const allSolved = Array.from(room.players.values()).every((p) => p.answeredThisRound);
        if (allSolved) {
          revealRound(room);
        }
      }
    );

    socket.on('game:skribbl_pick', (payload: { code: string; wordIndex: number }) => {
      const room = rooms.get(payload.code);
      if (!room || room.phase !== 'playing' || room.gameType !== 'skribbl' || !room.skribbl) {
        return;
      }
      if (socket.data.userId !== room.skribbl.currentDrawerId || room.skribbl.selectedWord) {
        return;
      }
      const chosen = room.skribbl.wordChoices[payload.wordIndex];
      if (!chosen) return;
      beginSkribblDrawing(room, chosen);
    });

    socket.on(
      'game:skribbl_draw',
      (payload: { code: string; stroke: SkribblStrokeSegment }) => {
        const room = rooms.get(payload.code);
        if (
          !room ||
          room.phase !== 'playing' ||
          room.gameType !== 'skribbl' ||
          !room.skribbl?.selectedWord
        ) {
          return;
        }
        if (socket.data.userId !== room.skribbl.currentDrawerId) return;
        if (room.skribbl.strokes.length < 5000) {
          room.skribbl.strokes.push(payload.stroke);
        }
        socket.to(room.code).emit('game:skribbl_draw', payload.stroke);
      }
    );

    socket.on('game:skribbl_clear', (payload: { code: string }) => {
      const room = rooms.get(payload.code);
      if (!room || room.phase !== 'playing' || room.gameType !== 'skribbl' || !room.skribbl) {
        return;
      }
      if (socket.data.userId !== room.skribbl.currentDrawerId) return;
      room.skribbl.strokes = [];
      io.to(room.code).emit('game:skribbl_clear');
    });

    socket.on('game:skribbl_undo', (payload: { code: string; strokeId: string }) => {
      const room = rooms.get(payload.code);
      if (!room || room.phase !== 'playing' || room.gameType !== 'skribbl' || !room.skribbl) {
        return;
      }
      if (socket.data.userId !== room.skribbl.currentDrawerId) return;
      room.skribbl.strokes = room.skribbl.strokes.filter((s) => s.strokeId !== payload.strokeId);
      io.to(room.code).emit('game:skribbl_strokes', room.skribbl.strokes);
    });

    socket.on('game:skribbl_guess', (payload: { code: string; guess: string }) => {
      const room = rooms.get(payload.code);
      if (
        !room ||
        room.phase !== 'playing' ||
        room.gameType !== 'skribbl' ||
        !room.skribbl?.selectedWord
      ) {
        return;
      }
      const userId = socket.data.userId as string;
      const player = room.players.get(userId);
      if (!player || userId === room.skribbl.currentDrawerId || player.answeredThisRound) return;

      const rawGuess = payload.guess.trim().slice(0, 80);
      if (!rawGuess) return;

      const normalizedGuess = normalizeGuess(rawGuess);
      const normalizedTarget = normalizeGuess(room.skribbl.selectedWord.word);

      if (normalizedGuess === normalizedTarget) {
        player.answeredThisRound = true;
        player.lastRoundCorrect = true;
        player.inGameStreak += 1;
        if (player.inGameStreak > player.bestInGameStreak) {
          player.bestInGameStreak = player.inGameStreak;
        }

        const elapsed = Date.now() - room.roundStartTime;
        const speedRatio = Math.max(0, 1 - elapsed / room.roundDurationMs);
        const diffMultiplier = DIFFICULTY_MULTIPLIER[player.difficulty];
        const earned = Math.round(
          (SCORING.skribblGuessBase + speedRatio * SCORING.skribblSpeedBonus) * diffMultiplier
        );

        player.lastRoundPoints = earned;
        player.score += earned;

        // Drawer also earns points for each player who guesses correctly
        const drawer = room.players.get(room.skribbl.currentDrawerId);
        if (drawer) {
          drawer.score += SCORING.skribblDrawerPerGuess;
          drawer.lastRoundPoints += SCORING.skribblDrawerPerGuess;
          drawer.lastRoundCorrect = true;
        }

        io.to(room.code).emit('game:skribbl_chat', {
          id: `${Date.now()}-${Math.random()}`,
          nickname: player.nickname,
          text: `${player.nickname} guessed the word! (+${earned} pts)`,
          type: 'correct',
        });

        emitRoomState(io, room);

        const nonDrawers = Array.from(room.players.values()).filter(
          (p) => p.userId !== room.skribbl!.currentDrawerId
        );
        if (nonDrawers.length > 0 && nonDrawers.every((p) => p.answeredThisRound)) {
          revealRound(room);
        }
        return;
      }

      if (
        normalizedTarget.length >= 4 &&
        levenshtein(normalizedGuess, normalizedTarget) <= 2
      ) {
        io.to(socket.id).emit('game:skribbl_chat', {
          id: `${Date.now()}-${Math.random()}`,
          nickname: 'Hint',
          text: `"${rawGuess}" is close!`,
          type: 'close',
        });
        return;
      }

      io.to(room.code).emit('game:skribbl_chat', {
        id: `${Date.now()}-${Math.random()}`,
        nickname: player.nickname,
        text: rawGuess,
        type: 'guess',
      });
    });

    async function saveEndlessProgressIfNeeded(room: RoomState, userId: string) {
      const player = room.players.get(userId);
      if (
        !room.isEndless ||
        room.phase !== 'playing' ||
        !player ||
        (player.score === 0 && room.currentRound === 0 && !player.answeredThisRound)
      ) {
        return undefined;
      }
      const updated = await recordGameCompletion(userId, player.score);
      if (!updated) return undefined;
      return {
        currentStreak: updated.currentStreak,
        longestStreak: updated.longestStreak,
        totalPoints: updated.totalPoints,
      };
    }

    socket.on(
      'room:leave',
      async (
        ack?: (res: {
          saved?: { currentStreak: number; longestStreak: number; totalPoints: number };
        }) => void
      ) => {
        const code = socket.data.roomCode as string | undefined;
        const userId = socket.data.userId as string | undefined;
        if (!code || !userId) {
          ack?.({});
          return;
        }
        const room = rooms.get(code);
        if (!room) {
          ack?.({});
          return;
        }

        const saved = await saveEndlessProgressIfNeeded(room, userId);
        room.players.delete(userId);
        socket.leave(code);
        socket.data.roomCode = undefined;

        if (room.players.size === 0) {
          clearRoomTimers(room);
          rooms.delete(code);
        } else {
          if (room.hostUserId === userId) {
            const nextHost = room.players.values().next().value;
            if (nextHost) room.hostUserId = nextHost.userId;
          }
          emitRoomState(io, room);
        }
        ack?.({ saved });
      }
    );

    socket.on('disconnect', async () => {
      const uid = socket.data.userId as string | undefined;
      if (uid) {
        const set = onlineUsers.get(uid);
        if (set) {
          set.delete(socket.id);
          if (set.size === 0) {
            onlineUsers.delete(uid);
            io.emit('presence:update', { userId: uid, online: false });
          }
        }
      }

      const code = socket.data.roomCode as string | undefined;
      const userId = socket.data.userId as string | undefined;
      if (!code || !userId) return;
      const room = rooms.get(code);
      if (!room) return;

      await saveEndlessProgressIfNeeded(room, userId);
      room.players.delete(userId);
      if (room.players.size === 0) {
        clearRoomTimers(room);
        rooms.delete(code);
      } else {
        if (room.hostUserId === userId) {
          const nextHost = room.players.values().next().value;
          if (nextHost) room.hostUserId = nextHost.userId;
        }
        emitRoomState(io, room);
      }
    });
  });
}
