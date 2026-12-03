import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  UserPlus,
  Swords,
  MessageCircle,
  Send,
  X,
  CheckCircle2,
  Sparkles,
  Grid3X3,
  BookOpen,
  Zap,
} from 'lucide-react';
import { api } from '../api';
import { socket } from '../socket';
import {
  ChallengeGameType,
  DirectMessage,
  FriendChallenge,
  FriendSummary,
  UserProfile,
} from '../types';
import { PlayerAvatar } from './PlayerAvatar';

interface Props {
  user: UserProfile;
  friends: FriendSummary[];
  setFriends: React.Dispatch<React.SetStateAction<FriendSummary[]>>;
  challenges: FriendChallenge[];
  setChallenges: React.Dispatch<React.SetStateAction<FriendChallenge[]>>;
}

interface BlitzQuestion {
  q: string;
  options: [string, string, string, string];
  correct: number;
}

const BLITZ_POOL: BlitzQuestion[] = [
  {
    q: 'Who built the ark before the great flood?',
    options: ['Moses', 'Noah', 'Abraham', 'David'],
    correct: 1,
  },
  {
    q: 'How many days and nights did Jesus fast in the wilderness?',
    options: ['7', '12', '40', '70'],
    correct: 2,
  },
  {
    q: 'Which prophet was swallowed by a great fish?',
    options: ['Elijah', 'Jonah', 'Isaiah', 'Daniel'],
    correct: 1,
  },
  {
    q: 'Who defeated Goliath with a sling and a stone?',
    options: ['Jonathan', 'Saul', 'Samson', 'David'],
    correct: 3,
  },
  {
    q: 'Where was Jesus born?',
    options: ['Nazareth', 'Jerusalem', 'Bethlehem', 'Capernaum'],
    correct: 2,
  },
  {
    q: 'Who parted the Red Sea by stretching out his staff?',
    options: ['Joshua', 'Moses', 'Aaron', 'Elijah'],
    correct: 1,
  },
  {
    q: 'Which disciple walked on water toward Jesus?',
    options: ['John', 'Andrew', 'Peter', 'Thomas'],
    correct: 2,
  },
  {
    q: 'Who interpreted Pharaoh’s dreams in Egypt?',
    options: ['Joseph', 'Daniel', 'Samuel', 'Jacob'],
    correct: 0,
  },
];

const WORD_DUEL_WORDS = [
  { word: 'BETHLEHEM', hint: 'Town where Jesus was born' },
  { word: 'GOLIATH', hint: 'Giant defeated by David' },
  { word: 'NAZARETH', hint: 'Hometown of Jesus' },
  { word: 'DAMASCUS', hint: 'Road where Paul saw a bright light' },
  { word: 'SOLOMON', hint: 'Wisest king of Israel' },
  { word: 'GALILEE', hint: 'Sea where Jesus calmed the storm' },
  { word: 'SHEPHERD', hint: 'The Lord is my ___ (Psalm 23)' },
];

function checkTicTacToeWinner(board: (string | null)[]): 'X' | 'O' | 'draw' | null {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a] as 'X' | 'O';
    }
  }
  return board.every(Boolean) ? 'draw' : null;
}

export const FriendsTab: React.FC<Props> = ({
  user,
  friends,
  setFriends,
  challenges,
  setChallenges,
}) => {
  const [userCodeInput, setUserCodeInput] = useState('');
  const [friendError, setFriendError] = useState<string | null>(null);
  const [addingFriend, setAddingFriend] = useState(false);

  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);

  // Live DM chat (only shown when selected friend is online)
  const [messagesByUser, setMessagesByUser] = useState<Record<string, DirectMessage[]>>({});
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Local state for playing a 3-question Blitz turn
  const [blitzIndex, setBlitzIndex] = useState(0);
  const [blitzScore, setBlitzScore] = useState(0);

  const selectedFriend = friends.find((f) => f.id === selectedFriendId) ?? null;
  const activeChallenge = challenges.find((c) => c.id === activeChallengeId) ?? null;

  useEffect(() => {
    const onDm = (msg: DirectMessage) => {
      const peerId = msg.fromUserId === user.id ? msg.toUserId : msg.fromUserId;
      setMessagesByUser((prev) => ({
        ...prev,
        [peerId]: [...(prev[peerId] ?? []), msg].slice(-50),
      }));
    };
    socket.on('dm:message', onDm);
    return () => {
      socket.off('dm:message', onDm);
    };
  }, [user.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesByUser, selectedFriendId]);

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userCodeInput.trim()) return;
    setFriendError(null);
    setAddingFriend(true);
    try {
      const { friends: updated } = await api.addFriend(userCodeInput.trim());
      setFriends(updated);
      setUserCodeInput('');
    } catch (err) {
      setFriendError((err as Error).message);
    } finally {
      setAddingFriend(false);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFriend || !selectedFriend.online || !chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    socket.emit('dm:send', { toUserId: selectedFriend.id, text });
  };

  const startChallenge = async (friend: FriendSummary, gameType: ChallengeGameType) => {
    if (gameType === 'tic_tac_toe') {
      const { challenge } = await api.createChallenge({
        toUserId: friend.id,
        gameType: 'tic_tac_toe',
        turnUserId: user.id,
        state: {
          board: Array(9).fill(null),
          xUserId: user.id,
          oUserId: friend.id,
        },
      });
      setChallenges((prev) => [challenge, ...prev.filter((c) => c.id !== challenge.id)]);
      setActiveChallengeId(challenge.id);
    } else if (gameType === 'trivia_blitz') {
      const questions = [...BLITZ_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
      const { challenge } = await api.createChallenge({
        toUserId: friend.id,
        gameType: 'trivia_blitz',
        turnUserId: user.id,
        state: {
          questions,
          scores: {},
        },
      });
      setBlitzIndex(0);
      setBlitzScore(0);
      setChallenges((prev) => [challenge, ...prev.filter((c) => c.id !== challenge.id)]);
      setActiveChallengeId(challenge.id);
    } else {
      const pick = WORD_DUEL_WORDS[Math.floor(Math.random() * WORD_DUEL_WORDS.length)];
      const { challenge } = await api.createChallenge({
        toUserId: friend.id,
        gameType: 'word_duel',
        turnUserId: friend.id,
        state: {
          word: pick.word,
          hint: pick.hint,
          guessed: [],
          wrongCount: 0,
        },
      });
      setChallenges((prev) => [challenge, ...prev.filter((c) => c.id !== challenge.id)]);
      setActiveChallengeId(challenge.id);
    }
  };

  const handleTicTacToeMove = async (challenge: FriendChallenge, cellIndex: number) => {
    if (challenge.status !== 'active' || challenge.turnUserId !== user.id) return;
    const board = [...((challenge.state.board as (string | null)[]) ?? Array(9).fill(null))];
    if (board[cellIndex]) return;

    const myMark = challenge.state.xUserId === user.id ? 'X' : 'O';
    board[cellIndex] = myMark;

    const result = checkTicTacToeWinner(board);
    const otherUserId =
      challenge.fromUserId === user.id ? challenge.toUserId : challenge.fromUserId;

    const status = result ? 'completed' : 'active';
    const winnerUserId =
      result === 'X'
        ? (challenge.state.xUserId as string)
        : result === 'O'
          ? (challenge.state.oUserId as string)
          : null;

    const { challenge: updated } = await api.submitChallengeMove(challenge.id, {
      state: { ...challenge.state, board },
      turnUserId: otherUserId,
      status,
      winnerUserId,
    });
    setChallenges((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleBlitzAnswer = async (challenge: FriendChallenge, optionIdx: number) => {
    const questions = challenge.state.questions as BlitzQuestion[];
    const currentQ = questions[blitzIndex];
    const nextScore = blitzScore + (optionIdx === currentQ.correct ? 1 : 0);

    if (blitzIndex + 1 < questions.length) {
      setBlitzScore(nextScore);
      setBlitzIndex((i) => i + 1);
      return;
    }

    const scores = { ...((challenge.state.scores as Record<string, number>) ?? {}), [user.id]: nextScore };
    const otherUserId =
      challenge.fromUserId === user.id ? challenge.toUserId : challenge.fromUserId;
    const bothDone = scores[otherUserId] !== undefined;

    let winnerUserId: string | null = null;
    if (bothDone) {
      if (nextScore > scores[otherUserId]) winnerUserId = user.id;
      else if (scores[otherUserId] > nextScore) winnerUserId = otherUserId;
    }

    const { challenge: updated } = await api.submitChallengeMove(challenge.id, {
      state: { ...challenge.state, scores },
      turnUserId: otherUserId,
      status: bothDone ? 'completed' : 'active',
      winnerUserId,
    });
    setBlitzIndex(0);
    setBlitzScore(0);
    setChallenges((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleWordDuelLetter = async (challenge: FriendChallenge, letter: string) => {
    if (challenge.status !== 'active' || challenge.turnUserId !== user.id) return;
    const word = challenge.state.word as string;
    const guessed = [...((challenge.state.guessed as string[]) ?? [])];
    if (guessed.includes(letter)) return;
    guessed.push(letter);

    const wrongCount =
      (challenge.state.wrongCount as number) + (word.includes(letter) ? 0 : 1);
    const solved = word.split('').every((ch) => guessed.includes(ch));
    const failed = wrongCount >= 6;
    const otherUserId =
      challenge.fromUserId === user.id ? challenge.toUserId : challenge.fromUserId;

    const status = solved || failed ? 'completed' : 'active';
    const winnerUserId = solved ? user.id : failed ? otherUserId : null;

    const { challenge: updated } = await api.submitChallengeMove(challenge.id, {
      state: { ...challenge.state, guessed, wrongCount },
      turnUserId: user.id,
      status,
      winnerUserId,
    });
    setChallenges((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const peerMessages = selectedFriend ? (messagesByUser[selectedFriend.id] ?? []) : [];

  return (
    <motion.div
      key="tab-friends"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      {/* Header */}
      <div className="pt-1 flex items-center justify-between">
        <div>
          <h1 className="px-2 font-display text-2xl font-semibold text-white">Friends</h1>
        </div>
        <div className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-extrabold">
          {friends.filter((f) => f.online).length} Online
        </div>
      </div>

      {/* Add Friend by ID */}
      <form onSubmit={handleAddFriend} className="space-y-1.5">
        <div className="flex gap-2 p-1.5 rounded-2xl bg-zinc-900/90 border-2 border-white/15 shadow-[0_6px_0_rgba(0,0,0,0.35)]">
          <input
            type="text"
            value={userCodeInput}
            onChange={(e) => setUserCodeInput(e.target.value.toUpperCase())}
            placeholder="Add friend by ID..."
            className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-sm font-bold text-white placeholder:text-zinc-400 focus:outline-none font-mono tracking-wider"
          />
          <button
            type="submit"
            disabled={addingFriend || !userCodeInput.trim()}
            className="shrink-0 px-4 py-2 rounded-xl bg-gradient-to-b from-orange-400 to-orange-500 border-b-4 border-orange-700 text-zinc-950 font-display font-extrabold text-xs uppercase flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
        {friendError && <p className="text-xs text-rose-300 font-bold px-2">{friendError}</p>}
      </form>

      {/* Friends List with Online Indicator */}
      <div className="space-y-2.5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-400 px-1">
          Your Friends ({friends.length})
        </div>

        {friends.length === 0 ? (
          <div className="p-5 rounded-3xl bg-zinc-900/80 border-2 border-white/10 text-center space-y-1.5">
            <Users className="w-8 h-8 text-orange-300/70 mx-auto" />
            <div className="font-display text-base font-semibold text-white">No Friends Yet</div>
            <p className="text-xs text-zinc-400">
              Add a friend by their ID above or join a Tribe group to challenge them!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {friends.map((friend) => {
              const isSelected = selectedFriendId === friend.id;
              return (
                <div
                  key={friend.id}
                  className={`rounded-2xl border-2 transition overflow-hidden ${isSelected
                    ? 'bg-zinc-900 border-orange-400/60 shadow-lg'
                    : 'bg-zinc-900/85 border-white/10'
                    }`}
                >
                  <div className="p-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedFriendId((prev) => (prev === friend.id ? null : friend.id))
                      }
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="relative shrink-0">
                        <PlayerAvatar
                          nickname={friend.nickname}
                          avatarUrl={friend.avatarUrl}
                          className="w-11 h-11 rounded-2xl border-2 border-white/20"
                        />
                        <span
                          title={friend.online ? 'Online' : 'Offline'}
                          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-zinc-900 ${friend.online ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
                            }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-white truncate">
                          {friend.nickname}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <span className={friend.online ? 'text-emerald-300' : 'text-zinc-400'}>
                            {friend.online ? 'Online' : 'Offline'}
                          </span>
                          <span className="text-zinc-600">·</span>
                          <span className="text-orange-300">
                            {friend.totalPoints.toLocaleString()} pts
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {friend.online && (
                        <button
                          type="button"
                          onClick={() => setSelectedFriendId(friend.id)}
                          title="Live Chat"
                          className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30 transition cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFriendId((prev) => (prev === friend.id ? null : friend.id))
                        }
                        className="px-3 py-2 rounded-xl bg-orange-400/20 border border-orange-400/40 text-orange-200 text-xs font-extrabold flex items-center gap-1 hover:bg-orange-400/30 transition cursor-pointer"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        Play
                      </button>
                    </div>
                  </div>

                  {/* Expanded Friend Actions: Bible iMessage Challenges + Online-only Chat */}
                  <AnimatePresence>
                    {isSelected && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-white/10 bg-zinc-950/60 p-3 space-y-3"
                      >
                        {/* iMessage-style Bible Mini-Games */}
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-orange-300">
                            Send Bible Game Challenge
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => startChallenge(friend, 'tic_tac_toe')}
                              className="p-2.5 rounded-xl bg-zinc-900 border border-sky-400/35 hover:border-sky-400 text-center space-y-1 transition cursor-pointer"
                            >
                              <Grid3X3 className="w-4 h-4 text-sky-300 mx-auto" />
                              <div className="text-[11px] font-bold text-white">Cross &amp; Dove</div>
                            </button>
                            <button
                              type="button"
                              onClick={() => startChallenge(friend, 'trivia_blitz')}
                              className="p-2.5 rounded-xl bg-zinc-900 border border-purple-400/35 hover:border-purple-400 text-center space-y-1 transition cursor-pointer"
                            >
                              <Zap className="w-4 h-4 text-purple-300 mx-auto" />
                              <div className="text-[11px] font-bold text-white">Bible Blitz</div>
                            </button>
                            <button
                              type="button"
                              onClick={() => startChallenge(friend, 'word_duel')}
                              className="p-2.5 rounded-xl bg-zinc-900 border border-emerald-400/35 hover:border-emerald-400 text-center space-y-1 transition cursor-pointer"
                            >
                              <BookOpen className="w-4 h-4 text-emerald-300 mx-auto" />
                              <div className="text-[11px] font-bold text-white">Word Duel</div>
                            </button>
                          </div>
                        </div>

                        {/* Live Chat — ONLY appears when friend is online */}
                        {friend.online && (
                          <div className="space-y-2 pt-2 border-t border-white/10">
                            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              Live Chat with {friend.nickname}
                            </div>
                            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                              {peerMessages.length === 0 ? (
                                <p className="text-[11px] text-zinc-500 italic">
                                  Say hello or talk strategy!
                                </p>
                              ) : (
                                peerMessages.map((m) => {
                                  const isMe = m.fromUserId === user.id;
                                  return (
                                    <div
                                      key={m.id}
                                      className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                    >
                                      <span
                                        className={`px-3 py-1.5 rounded-2xl text-xs font-medium max-w-[80%] ${isMe
                                          ? 'bg-orange-400 text-zinc-950 font-semibold'
                                          : 'bg-zinc-800 text-zinc-100'
                                          }`}
                                      >
                                        {m.text}
                                      </span>
                                    </div>
                                  );
                                })
                              )}
                              <div ref={chatEndRef} />
                            </div>
                            <form onSubmit={handleSendChat} className="flex gap-1.5">
                              <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder={`Message ${friend.nickname}...`}
                                className="min-w-0 flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
                              />
                              <button
                                type="submit"
                                disabled={!chatInput.trim()}
                                className="px-3 py-2 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs disabled:opacity-40 cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </form>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* iMessage-Style Active & Recent Challenges */}
      {challenges.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-400 px-1">
            Game Challenges ({challenges.length})
          </div>
          <div className="space-y-2">
            {challenges.map((c) => {
              const opponent = c.fromUserId === user.id ? c.toNickname : c.fromNickname;
              const isMyTurn = c.status === 'active' && c.turnUserId === user.id;
              const label =
                c.gameType === 'tic_tac_toe'
                  ? 'Cross & Dove'
                  : c.gameType === 'trivia_blitz'
                    ? 'Bible Blitz'
                    : 'Word Duel';

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setBlitzIndex(0);
                    setBlitzScore(0);
                    setActiveChallengeId(c.id);
                  }}
                  className="w-full p-3.5 rounded-2xl bg-zinc-900/90 border-2 border-white/10 hover:border-orange-400/50 flex items-center justify-between gap-3 text-left transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-white truncate">
                      {label} vs {opponent}
                    </div>
                    <div className="text-[11px] font-bold mt-0.5">
                      {c.status === 'completed' ? (
                        c.winnerUserId === user.id ? (
                          <span className="text-emerald-300">You Won! 🏆</span>
                        ) : c.winnerUserId === null ? (
                          <span className="text-zinc-300">Draw 🤝</span>
                        ) : (
                          <span className="text-rose-300">{opponent} Won</span>
                        )
                      ) : isMyTurn ? (
                        <span className="text-orange-300">Your Turn — Tap to Play →</span>
                      ) : (
                        <span className="text-zinc-400">Waiting for {opponent}...</span>
                      )}
                    </div>
                  </div>

                  {isMyTurn && (
                    <span className="px-2.5 py-1 rounded-full bg-orange-400 text-zinc-950 text-[10px] font-extrabold uppercase shrink-0">
                      Play
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Challenge Modal */}
      <AnimatePresence>
        {activeChallenge && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
            onClick={() => setActiveChallengeId(null)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-zinc-900 border-2 border-white/15 border-b-[6px] border-b-zinc-950 p-5 space-y-4 text-white shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-orange-300">
                    iMessage Bible Challenge
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {activeChallenge.gameType === 'tic_tac_toe'
                      ? 'Cross & Dove (3×3)'
                      : activeChallenge.gameType === 'trivia_blitz'
                        ? 'Bible 3-Card Blitz'
                        : 'Scripture Word Duel'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveChallengeId(null)}
                  className="p-1.5 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Cross & Dove (Tic Tac Toe) */}
              {activeChallenge.gameType === 'tic_tac_toe' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {((activeChallenge.state.board as (string | null)[]) ?? Array(9).fill(null)).map(
                      (cell, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={
                            Boolean(cell) ||
                            activeChallenge.status !== 'active' ||
                            activeChallenge.turnUserId !== user.id
                          }
                          onClick={() => handleTicTacToeMove(activeChallenge, idx)}
                          className="aspect-square rounded-2xl bg-zinc-950 border-2 border-white/15 flex items-center justify-center text-3xl hover:border-orange-400/50 disabled:opacity-80 transition cursor-pointer"
                        >
                          {cell === 'X' ? '✝️' : cell === 'O' ? '🕊️' : ''}
                        </button>
                      )
                    )}
                  </div>
                  <div className="text-center text-xs font-bold text-zinc-300">
                    {activeChallenge.status === 'completed'
                      ? activeChallenge.winnerUserId === user.id
                        ? 'You won the match!'
                        : activeChallenge.winnerUserId === null
                          ? 'It’s a draw!'
                          : 'Your friend won!'
                      : activeChallenge.turnUserId === user.id
                        ? 'Tap a square to make your move!'
                        : 'Waiting for your friend’s move...'}
                  </div>
                </div>
              )}

              {/* 2. Bible 3-Card Blitz */}
              {activeChallenge.gameType === 'trivia_blitz' && (() => {
                const scores = (activeChallenge.state.scores as Record<string, number>) ?? {};
                const questions = activeChallenge.state.questions as BlitzQuestion[];
                const myDone = scores[user.id] !== undefined;
                const currentQ = questions[blitzIndex];

                if (activeChallenge.status === 'completed') {
                  const oppId =
                    activeChallenge.fromUserId === user.id
                      ? activeChallenge.toUserId
                      : activeChallenge.fromUserId;
                  return (
                    <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 text-center space-y-2">
                      <Sparkles className="w-7 h-7 text-orange-300 mx-auto" />
                      <div className="font-display text-xl font-bold">
                        You: {scores[user.id] ?? 0}/3 · Friend: {scores[oppId] ?? 0}/3
                      </div>
                      <div className="text-xs font-bold text-emerald-300">
                        {activeChallenge.winnerUserId === user.id
                          ? 'You won!'
                          : activeChallenge.winnerUserId === null
                            ? 'Tie game!'
                            : 'Friend won!'}
                      </div>
                    </div>
                  );
                }

                if (myDone) {
                  return (
                    <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 text-center space-y-2">
                      <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
                      <div className="font-display text-lg font-bold">
                        You scored {scores[user.id]}/3!
                      </div>
                      <p className="text-xs text-zinc-400">
                        Waiting for your friend to finish their 3 questions...
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    <div className="text-[11px] font-bold text-orange-300">
                      Question {blitzIndex + 1} of {questions.length}
                    </div>
                    <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/10 font-bold text-sm">
                      {currentQ.q}
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {currentQ.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleBlitzAnswer(activeChallenge, idx)}
                          className="p-3 rounded-xl bg-zinc-800 hover:bg-orange-400 hover:text-zinc-950 font-bold text-xs text-left transition cursor-pointer"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* 3. Scripture Word Duel */}
              {activeChallenge.gameType === 'word_duel' && (() => {
                const word = activeChallenge.state.word as string;
                const hint = activeChallenge.state.hint as string;
                const guessed = (activeChallenge.state.guessed as string[]) ?? [];
                const wrongCount = (activeChallenge.state.wrongCount as number) ?? 0;
                const canPlay =
                  activeChallenge.status === 'active' && activeChallenge.turnUserId === user.id;

                return (
                  <div className="space-y-3">
                    <div className="text-center space-y-1">
                      <div className="text-xs font-bold text-orange-300">{hint}</div>
                      <div className="font-mono text-2xl font-extrabold tracking-[0.25em] text-white py-2">
                        {word
                          .split('')
                          .map((ch) =>
                            guessed.includes(ch) || activeChallenge.status === 'completed' ? ch : '_'
                          )
                          .join(' ')}
                      </div>
                      <div className="text-[11px] font-bold text-zinc-400">
                        Mistakes: {wrongCount} / 6
                      </div>
                    </div>

                    {activeChallenge.status === 'completed' ? (
                      <div className="text-center text-sm font-bold text-emerald-300">
                        {activeChallenge.winnerUserId === user.id
                          ? 'You solved it!'
                          : 'Challenge finished!'}
                      </div>
                    ) : !canPlay ? (
                      <div className="text-center text-xs text-zinc-400">
                        Sent to your friend to solve!
                      </div>
                    ) : (
                      <div className="flex flex-wrap justify-center gap-1">
                        {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((letter) => (
                          <button
                            key={letter}
                            type="button"
                            disabled={guessed.includes(letter)}
                            onClick={() => handleWordDuelLetter(activeChallenge, letter)}
                            className="w-7 h-8 rounded-lg bg-zinc-800 hover:bg-orange-400 hover:text-zinc-950 text-xs font-bold disabled:opacity-25 cursor-pointer"
                          >
                            {letter}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
