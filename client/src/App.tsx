import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase';
import { api, wakeBackend } from './api';
import { connectAuthenticatedSocket, disconnectSocket, socket } from './socket';
import {
  GameType,
  PowerUpType,
  PromptQuestionPayload,
  PromptRevealPayload,
  RiddleQuestionPayload,
  RiddleRevealPayload,
  RoomPlayer,
  RoomState,
  SkribblChatMessage,
  SkribblRevealPayload,
  SkribblStatePayload,
  SkribblStrokeSegment,
  SkribblWordChoice,
  TriviaQuestionPayload,
  TriviaRevealPayload,
  UserProfile,
} from './types';
import { AuthOnboarding } from './components/AuthOnboarding';
import { Dashboard } from './components/Dashboard';
import { Lobby } from './components/Lobby';
import { TriviaGame } from './components/TriviaGame';
import { RiddleGame } from './components/RiddleGame';
import { TextPromptGame } from './components/TextPromptGame';
import { SkribblGame } from './components/SkribblGame';
import { Podium } from './components/Podium';
import { InstallPromptModal } from './components/InstallPromptModal';
import { LoadingSpinner } from './components/LoadingSpinner';
import { initGlobalClickSound, playClue, playReaction } from './sound';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(true);

  const [room, setRoom] = useState<RoomState | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [launchingLabel, setLaunchingLabel] = useState<string | null>(null);
  const [reactions, setReactions] = useState<
    Array<{ id: string; nickname: string; emoji: string }>
  >([]);

  // Trivia state
  const [triviaQ, setTriviaQ] = useState<TriviaQuestionPayload | null>(null);
  const [triviaReveal, setTriviaReveal] = useState<TriviaRevealPayload | null>(null);

  // Riddle state
  const [riddleQ, setRiddleQ] = useState<RiddleQuestionPayload | null>(null);
  const [riddleReveal, setRiddleReveal] = useState<RiddleRevealPayload | null>(null);
  const [riddleSolvedLog, setRiddleSolvedLog] = useState<
    Array<{ nickname: string; cluesRevealed: number; points: number }>
  >([]);

  // Who Said It / Emoji Pictionary state
  const [promptQ, setPromptQ] = useState<PromptQuestionPayload | null>(null);
  const [promptReveal, setPromptReveal] = useState<PromptRevealPayload | null>(null);
  const [promptSolvedLog, setPromptSolvedLog] = useState<
    Array<{ nickname: string; points: number }>
  >([]);

  // Skribbl (Scripture Sketch) state
  const [skribblState, setSkribblState] = useState<SkribblStatePayload | null>(null);
  const [skribblChoices, setSkribblChoices] = useState<SkribblWordChoice[]>([]);
  const [skribblSecretWord, setSkribblSecretWord] = useState<{
    word: string;
    reference: string;
  } | null>(null);
  const [skribblStrokes, setSkribblStrokes] = useState<SkribblStrokeSegment[]>([]);
  const [skribblChat, setSkribblChat] = useState<SkribblChatMessage[]>([]);
  const [skribblReveal, setSkribblReveal] = useState<SkribblRevealPayload | null>(null);

  // Finished state
  const [finalPlayers, setFinalPlayers] = useState<RoomPlayer[]>([]);
  const [updatedStreak, setUpdatedStreak] = useState<
    { currentStreak: number; longestStreak: number; totalPoints: number } | undefined
  >(undefined);
  const preGameStatsRef = useRef<{ streak: number; points: number } | null>(null);
  const [dashboardCelebration, setDashboardCelebration] = useState<{
    fromStreak: number;
    toStreak: number;
    fromPoints: number;
    toPoints: number;
  } | null>(null);

  useEffect(() => {
    void wakeBackend();
    return initGlobalClickSound();
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setBooting(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setRoom(null);
        disconnectSocket();
        setBooting(false);
        return;
      }

      try {
        const { user: profile } = await api.createOrLoadSession();
        setUser(profile);
        if (profile.nickname) {
          await connectAuthenticatedSocket();
        }
      } catch {
        setUser(null);
      } finally {
        setBooting(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const onRoomState = (state: RoomState) => {
      setRoom(state);
      setLaunchingLabel(null);
      if (state.phase === 'lobby') {
        setTriviaQ(null);
        setTriviaReveal(null);
        setRiddleQ(null);
        setRiddleReveal(null);
        setRiddleSolvedLog([]);
        setPromptQ(null);
        setPromptReveal(null);
        setPromptSolvedLog([]);
        setSkribblState(null);
        setSkribblChoices([]);
        setSkribblSecretWord(null);
        setSkribblStrokes([]);
        setSkribblChat([]);
        setSkribblReveal(null);
      }
    };

    const onReaction = (bubble: { id: string; nickname: string; emoji: string }) => {
      playReaction();
      setReactions((prev) => [...prev.slice(-6), bubble]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((b) => b.id !== bubble.id));
      }, 2800);
    };

    const onTriviaQ = (payload: TriviaQuestionPayload) => {
      setTriviaQ(payload);
      setTriviaReveal(null);
    };

    const onTriviaReveal = (payload: TriviaRevealPayload) => {
      setTriviaReveal(payload);
    };

    const onRiddleQ = (payload: RiddleQuestionPayload) => {
      setRiddleQ(payload);
      setRiddleReveal(null);
      setRiddleSolvedLog([]);
    };

    const onRiddleClue = (payload: { clues: string[]; cluesRevealed: number }) => {
      playClue();
      setRiddleQ((prev) =>
        prev ? { ...prev, clues: payload.clues, cluesRevealed: payload.cluesRevealed } : prev
      );
    };

    const onRiddleSolvedBy = (entry: {
      nickname: string;
      cluesRevealed: number;
      points: number;
    }) => {
      setRiddleSolvedLog((prev) => [...prev, entry]);
    };

    const onRiddleReveal = (payload: RiddleRevealPayload) => {
      setRiddleReveal(payload);
    };

    const onPromptQ = (payload: PromptQuestionPayload) => {
      setPromptQ(payload);
      setPromptReveal(null);
      setPromptSolvedLog([]);
    };

    const onPromptSolvedBy = (entry: { nickname: string; points: number }) => {
      setPromptSolvedLog((prev) => [...prev, entry]);
    };

    const onPromptReveal = (payload: PromptRevealPayload) => {
      setPromptReveal(payload);
    };

    const onSkribblState = (payload: SkribblStatePayload) => {
      setSkribblState(payload);
      if (payload.phase === 'choosing') {
        setSkribblChoices([]);
        setSkribblSecretWord(null);
        setSkribblStrokes([]);
        setSkribblChat([]);
        setSkribblReveal(null);
      }
    };

    const onSkribblChoices = (payload: { choices: SkribblWordChoice[] }) => {
      setSkribblChoices(payload.choices);
    };

    const onSkribblWord = (payload: { word: string; reference: string }) => {
      setSkribblSecretWord(payload);
    };

    const onSkribblHint = (payload: { maskedWord: string }) => {
      playClue();
      setSkribblState((prev) => (prev ? { ...prev, maskedWord: payload.maskedWord } : prev));
    };

    const onSkribblDraw = (stroke: SkribblStrokeSegment) => {
      setSkribblStrokes((prev) => [...prev, stroke]);
    };

    const onSkribblClear = () => {
      setSkribblStrokes([]);
    };

    const onSkribblStrokes = (strokes: SkribblStrokeSegment[]) => {
      setSkribblStrokes(strokes);
    };

    const onSkribblChat = (msg: SkribblChatMessage) => {
      setSkribblChat((prev) => [...prev.slice(-60), msg]);
    };

    const onSkribblReveal = (payload: SkribblRevealPayload) => {
      setSkribblReveal(payload);
    };

    const onFinished = (payload: {
      players: RoomPlayer[];
      updatedProfiles: Record<
        string,
        { currentStreak: number; longestStreak: number; totalPoints: number }
      >;
    }) => {
      setFinalPlayers(payload.players);
      if (user && payload.updatedProfiles[user.id]) {
        const stats = payload.updatedProfiles[user.id];
        setUpdatedStreak(stats);
        setUser((prev) => (prev ? { ...prev, ...stats, gamesPlayed: prev.gamesPlayed + 1 } : prev));
      }
    };

    socket.on('room:state', onRoomState);
    socket.on('room:reaction', onReaction);
    socket.on('game:trivia_question', onTriviaQ);
    socket.on('game:trivia_reveal', onTriviaReveal);
    socket.on('game:riddle_question', onRiddleQ);
    socket.on('game:riddle_clue', onRiddleClue);
    socket.on('game:riddle_solved_by', onRiddleSolvedBy);
    socket.on('game:riddle_reveal', onRiddleReveal);
    socket.on('game:prompt_question', onPromptQ);
    socket.on('game:prompt_solved_by', onPromptSolvedBy);
    socket.on('game:prompt_reveal', onPromptReveal);
    socket.on('game:skribbl_state', onSkribblState);
    socket.on('game:skribbl_choices', onSkribblChoices);
    socket.on('game:skribbl_word', onSkribblWord);
    socket.on('game:skribbl_hint', onSkribblHint);
    socket.on('game:skribbl_draw', onSkribblDraw);
    socket.on('game:skribbl_clear', onSkribblClear);
    socket.on('game:skribbl_strokes', onSkribblStrokes);
    socket.on('game:skribbl_chat', onSkribblChat);
    socket.on('game:skribbl_reveal', onSkribblReveal);
    socket.on('game:finished', onFinished);

    return () => {
      socket.off('room:state', onRoomState);
      socket.off('room:reaction', onReaction);
      socket.off('game:trivia_question', onTriviaQ);
      socket.off('game:trivia_reveal', onTriviaReveal);
      socket.off('game:riddle_question', onRiddleQ);
      socket.off('game:riddle_clue', onRiddleClue);
      socket.off('game:riddle_solved_by', onRiddleSolvedBy);
      socket.off('game:riddle_reveal', onRiddleReveal);
      socket.off('game:prompt_question', onPromptQ);
      socket.off('game:prompt_solved_by', onPromptSolvedBy);
      socket.off('game:prompt_reveal', onPromptReveal);
      socket.off('game:skribbl_state', onSkribblState);
      socket.off('game:skribbl_choices', onSkribblChoices);
      socket.off('game:skribbl_word', onSkribblWord);
      socket.off('game:skribbl_hint', onSkribblHint);
      socket.off('game:skribbl_draw', onSkribblDraw);
      socket.off('game:skribbl_clear', onSkribblClear);
      socket.off('game:skribbl_strokes', onSkribblStrokes);
      socket.off('game:skribbl_chat', onSkribblChat);
      socket.off('game:skribbl_reveal', onSkribblReveal);
      socket.off('game:finished', onFinished);
    };
  }, [user]);

  const handleAuthComplete = async (signedIn: UserProfile) => {
    setUser(signedIn);
    await connectAuthenticatedSocket();
  };

  const handleSignOut = async () => {
    disconnectSocket();
    if (auth) await signOut(auth);
    setUser(null);
    setRoom(null);
  };

  const handleCreateRoom = async (gameType: GameType, solo = false) => {
    if (!user) return;
    setRoomError(null);
    setLaunchingLabel(solo ? 'Starting solo match...' : 'Creating room...');
    preGameStatsRef.current = { streak: user.currentStreak, points: user.totalPoints };
    try {
      await connectAuthenticatedSocket();
      socket.emit(
        'room:create',
        { gameType, roundCount: 5, solo },
        (res: { ok: boolean; error?: string }) => {
          if (!res.ok) {
            setLaunchingLabel(null);
            if (res.error) setRoomError(res.error);
          }
        }
      );
    } catch {
      setLaunchingLabel(null);
      setRoomError('Could not connect to game server. Please try again.');
    }
  };

  const handleJoinRoom = async (code: string) => {
    if (!user) return;
    setRoomError(null);
    setLaunchingLabel('Joining room...');
    preGameStatsRef.current = { streak: user.currentStreak, points: user.totalPoints };
    try {
      await connectAuthenticatedSocket();
      socket.emit('room:join', { code }, (res: { ok: boolean; error?: string }) => {
        if (!res.ok) {
          setLaunchingLabel(null);
          if (res.error) setRoomError(res.error);
        }
      });
    } catch {
      setLaunchingLabel(null);
      setRoomError('Could not connect to game server. Please try again.');
    }
  };

  const handleLeaveRoom = () => {
    const pre = preGameStatsRef.current;
    preGameStatsRef.current = null;

    if (pre && user && (user.currentStreak > pre.streak || user.totalPoints > pre.points)) {
      setDashboardCelebration({
        fromStreak: pre.streak,
        toStreak: user.currentStreak,
        fromPoints: pre.points,
        toPoints: user.totalPoints,
      });
    }

    socket.emit(
      'room:leave',
      (res?: {
        saved?: { currentStreak: number; longestStreak: number; totalPoints: number };
      }) => {
        if (res?.saved) {
          if (pre && (res.saved.currentStreak > pre.streak || res.saved.totalPoints > pre.points)) {
            setDashboardCelebration({
              fromStreak: pre.streak,
              toStreak: res.saved.currentStreak,
              fromPoints: pre.points,
              toPoints: res.saved.totalPoints,
            });
          }
          setUser((prev) =>
            prev ? { ...prev, ...res.saved, gamesPlayed: prev.gamesPlayed + 1 } : prev
          );
        }
      }
    );
    setRoom(null);
  };

  if (booting) {
    return <LoadingSpinner fullScreen label="Loading Games..." />;
  }

  const renderView = () => {
    if (!user || !user.nickname) {
      return <AuthOnboarding initialUser={user} onComplete={handleAuthComplete} />;
    }

    if (launchingLabel) {
      return <LoadingSpinner fullScreen label={launchingLabel} sublabel="Get ready!" />;
    }

    if (!room) {
      return (
        <Dashboard
          user={user}
          onUserUpdate={setUser}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onSignOut={handleSignOut}
          roomError={roomError}
          celebration={dashboardCelebration}
          onCelebrationDone={() => setDashboardCelebration(null)}
        />
      );
    }

    if (room.phase === 'lobby') {
      return (
        <Lobby
          room={room}
          currentUserId={user.id}
          reactions={reactions}
          onConfigure={(gameType, roundCount, difficulty) =>
            socket.emit('room:configure', { code: room.code, gameType, roundCount, difficulty })
          }
          onStart={() => {
            setLaunchingLabel('Starting round...');
            socket.emit('game:start', { code: room.code });
          }}
          onLeave={handleLeaveRoom}
          onSendReaction={(emoji) => socket.emit('room:reaction', { code: room.code, emoji })}
        />
      );
    }

    if (room.phase === 'finished') {
      return (
        <Podium
          players={finalPlayers.length ? finalPlayers : room.players}
          isHost={room.hostUserId === user.id}
          currentUserId={user.id}
          updatedStreak={updatedStreak}
          onPlayAgain={() => socket.emit('game:return_lobby', { code: room.code })}
          onExit={handleLeaveRoom}
        />
      );
    }

    if (room.gameType === 'trivia' && triviaQ) {
      return (
        <TriviaGame
          question={triviaQ}
          reveal={triviaReveal}
          players={room.players}
          currentUserId={user.id}
          onAnswer={(optionIndex) =>
            socket.emit('game:trivia_answer', { code: room.code, optionIndex })
          }
          onUsePowerUp={(powerUp: PowerUpType, cb) =>
            socket.emit('game:use_powerup', { code: room.code, powerUp }, cb)
          }
          onLeave={handleLeaveRoom}
        />
      );
    }

    if (room.gameType === 'riddles' && riddleQ) {
      return (
        <RiddleGame
          riddle={riddleQ}
          reveal={riddleReveal}
          players={room.players}
          currentUserId={user.id}
          solvedLog={riddleSolvedLog}
          onGuess={(guess, cb) =>
            socket.emit('game:riddle_guess', { code: room.code, guess }, cb)
          }
          onNextClue={() => socket.emit('game:riddle_next_clue', { code: room.code })}
          onSkip={() => socket.emit('game:riddle_skip', { code: room.code })}
          onLeave={handleLeaveRoom}
        />
      );
    }

    if ((room.gameType === 'who_said_it' || room.gameType === 'emoji_pictionary') && promptQ) {
      return (
        <TextPromptGame
          prompt={promptQ}
          reveal={promptReveal}
          players={room.players}
          currentUserId={user.id}
          solvedLog={promptSolvedLog}
          onGuess={(guess, cb) =>
            socket.emit('game:prompt_guess', { code: room.code, guess }, cb)
          }
          onLeave={handleLeaveRoom}
        />
      );
    }

    if (room.gameType === 'skribbl' && skribblState) {
      return (
        <SkribblGame
          state={skribblState}
          wordChoices={skribblChoices}
          secretWord={skribblSecretWord}
          strokes={skribblStrokes}
          chat={skribblChat}
          reveal={skribblReveal}
          players={room.players}
          currentUserId={user.id}
          onPickWord={(wordIndex) =>
            socket.emit('game:skribbl_pick', { code: room.code, wordIndex })
          }
          onDrawStroke={(stroke) => {
            setSkribblStrokes((prev) => [...prev, stroke]);
            socket.emit('game:skribbl_draw', { code: room.code, stroke });
          }}
          onClearCanvas={() => {
            setSkribblStrokes([]);
            socket.emit('game:skribbl_clear', { code: room.code });
          }}
          onUndoStroke={(strokeId) => {
            setSkribblStrokes((prev) => prev.filter((s) => s.strokeId !== strokeId));
            socket.emit('game:skribbl_undo', { code: room.code, strokeId });
          }}
          onSendGuess={(guess) =>
            socket.emit('game:skribbl_guess', { code: room.code, guess })
          }
          onLeave={handleLeaveRoom}
        />
      );
    }

    return <LoadingSpinner fullScreen label="Starting round..." sublabel="Get ready!" />;
  };

  return (
    <>
      {renderView()}
      <InstallPromptModal />
    </>
  );
}

export default App;
