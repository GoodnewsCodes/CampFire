import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Send, Sparkles, BookOpen, CheckCircle2, ArrowLeft, Clock } from 'lucide-react';
import { RiddleQuestionPayload, RiddleRevealPayload, RoomPlayer } from '../types';
import { GameBackgroundParticles } from './GameIllustrations';
import { fireRoundWinConfetti } from '../confetti';
import { LeaveGameModal } from './LeaveGameModal';
import { InAppKeyboard } from './InAppKeyboard';
import { playWin, playWrong, useCountdownAudio } from '../sound';
import { SoundToggleButton } from './SoundToggleButton';

interface Props {
  riddle: RiddleQuestionPayload;
  reveal: RiddleRevealPayload | null;
  players: RoomPlayer[];
  currentUserId: string;
  solvedLog: Array<{ nickname: string; cluesRevealed: number; points: number }>;
  onGuess: (guess: string, cb: (res: { correct: boolean; points?: number }) => void) => void;
  onNextClue?: () => void;
  onSkip?: () => void;
  onLeave: () => void;
}

const CLUE_POINTS = [1000, 750, 500, 250];

export const RiddleGame: React.FC<Props> = ({
  riddle,
  reveal,
  players,
  currentUserId,
  solvedLog,
  onGuess,
  onNextClue,
  onSkip,
  onLeave,
}) => {
  const [guess, setGuess] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solvedPoints, setSolvedPoints] = useState<number | null>(null);
  const [timeLeftMs, setTimeLeftMs] = useState(riddle.durationMs);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [keyboardCollapsed, setKeyboardCollapsed] = useState(false);

  const me = players.find((p) => p.userId === currentUserId);

  useEffect(() => {
    setGuess('');
    setFeedback(null);
    setSolvedPoints(null);
    setTimeLeftMs(riddle.durationMs);

    if (riddle.durationMs <= 0) return;

    const start = Date.now();
    const interval = setInterval(() => {
      const rem = Math.max(0, riddle.durationMs - (Date.now() - start));
      setTimeLeftMs(rem);
      if (rem === 0) clearInterval(interval);
    }, 100);
    return () => clearInterval(interval);
  }, [riddle.round, riddle.durationMs]);

  const submitGuess = () => {
    if (!guess.trim() || solvedPoints !== null || reveal) return;
    onGuess(guess.trim(), (res) => {
      if (res.correct) {
        setSolvedPoints(res.points ?? 0);
        setFeedback(null);
        fireRoundWinConfetti();
        playWin();
      } else {
        setFeedback('Not quite — keep reading the clues!');
        setGuess('');
        playWrong();
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitGuess();
  };

  const canType = !reveal && solvedPoints === null;

  const currentPointValue = CLUE_POINTS[riddle.cluesRevealed - 1] ?? 250;
  const hasTimer = riddle.durationMs > 0;
  const progressPct = hasTimer
    ? Math.max(0, Math.min(100, (timeLeftMs / riddle.durationMs) * 100))
    : 100;
  const secondsLeft = Math.ceil(timeLeftMs / 1000);
  const isSolo = players.length <= 1;
  const isEndless = riddle.totalRounds === 0;
  const hasMoreClues = riddle.cluesRevealed < (riddle.totalClues ?? 4);

  useCountdownAudio(
    secondsLeft,
    hasTimer && !reveal && solvedPoints === null,
    riddle.round
  );

  return (
    <div
      className={`relative min-h-screen w-full max-w-xl mx-auto px-4 py-5 space-y-4 text-white select-none ${
        canType && !keyboardCollapsed ? 'pb-64' : ''
      }`}
    >
      <GameBackgroundParticles />
      <LeaveGameModal
        isOpen={showLeaveModal}
        isEndless={isEndless}
        onCancel={() => setShowLeaveModal(false)}
        onConfirm={onLeave}
      />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between gap-2 bg-zinc-900/90 border-2 border-white/15 border-b-4 border-b-zinc-950 rounded-2xl px-3.5 py-2.5 shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setShowLeaveModal(true)}
            title={isEndless ? 'Save & Exit' : 'Exit Game'}
            className="p-2 rounded-xl bg-zinc-800/90 border border-white/10 text-zinc-300 hover:text-white active:scale-95 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 py-1 rounded-xl bg-orange-400/20 border border-orange-400/40 text-orange-200 text-xs font-extrabold uppercase shrink-0">
            {isEndless ? `#${riddle.round} · ∞` : `${riddle.round}/${riddle.totalRounds}`}
          </span>
          <span className="text-xs font-bold text-zinc-300 truncate">{riddle.category}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!reveal && (
            <>
              <span className="px-2.5 py-1 rounded-xl bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold">
                {currentPointValue} pts
              </span>
              {hasTimer && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-extrabold ${secondsLeft <= 5
                    ? 'bg-rose-500/25 border-rose-400/50 text-rose-200 animate-pulse'
                    : 'bg-zinc-800/90 border-white/10 text-zinc-200'
                    }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {secondsLeft}s
                </span>
              )}
            </>
          )}
          {me && me.inGameStreak > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-500/25 border border-orange-400/50 text-orange-300 text-xs font-extrabold">
              <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
              {me.inGameStreak}x
            </span>
          )}
          <div className="font-display font-bold text-base text-orange-300">
            {me?.score.toLocaleString() ?? 0}
          </div>
          <SoundToggleButton />
        </div>
      </div>

      {/* Timer Bar */}
      {!reveal && hasTimer && (
        <div className="relative z-10 w-full h-3 rounded-full bg-zinc-900/90 border border-white/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-orange-400 to-orange-500 transition-all duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Progressive Clues */}
      <div className="relative z-10 space-y-2.5">
        <AnimatePresence>
          {riddle.clues.map((clue, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -20, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              className="p-4 rounded-2xl bg-zinc-900/90 border-2 border-orange-400/35 border-b-4 border-b-orange-700/60 flex items-start gap-3 shadow-md"
            >
              <div className="px-2.5 py-1 rounded-lg bg-orange-400 text-zinc-950 font-display font-bold text-xs shrink-0 mt-0.5">
                CLUE {idx + 1}
              </div>
              <p className="text-base sm:text-lg font-semibold text-white">{clue}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Live Solved Notifications */}
      {solvedLog.length > 0 && (
        <div className="relative z-10 flex flex-wrap gap-2">
          {solvedLog.map((s, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-100 text-xs font-bold"
            >
              Solved on Clue {s.cluesRevealed} (+{s.points})
            </span>
          ))}
        </div>
      )}

      {/* Guess Input or Solved State */}
      {!reveal && (
        <div className="relative z-10 bg-zinc-900/90 border-2 border-white/15 border-b-[5px] border-b-zinc-950 rounded-3xl p-4 shadow-xl">
          {solvedPoints !== null ? (
            <div className="flex items-center justify-center gap-3 py-2 text-emerald-300 font-display font-bold text-lg sm:text-xl text-center">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <span>
                Nailed it! +{solvedPoints} pts{isSolo ? '' : ' — waiting for friends...'}
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2">
              <div className="flex gap-2.5">
                <input
                  type="text"
                  readOnly
                  inputMode="none"
                  onClick={() => keyboardCollapsed && setKeyboardCollapsed(false)}
                  placeholder="Type your answer (e.g. David, Moses)..."
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  className="min-w-0 flex-1 px-4 py-3 rounded-2xl bg-zinc-950/80 border-2 border-white/15 text-white font-bold placeholder:text-zinc-400 focus:outline-none focus:border-orange-400 cursor-pointer"
                />
                <button
                  type="submit"
                  disabled={!guess.trim()}
                  className="shrink-0 px-5 py-3 rounded-2xl bg-gradient-to-b from-orange-400 to-orange-500 border-b-4 border-orange-700 text-zinc-950 font-extrabold shadow-lg hover:brightness-110 disabled:opacity-40 transition flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Guess
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                {feedback ? (
                  <p className="text-sm text-rose-300 font-semibold px-1">{feedback}</p>
                ) : (
                  <span />
                )}
                {!hasTimer && (
                  <div className="flex items-center gap-3 ml-auto">
                    {hasMoreClues && onNextClue && (
                      <button
                        type="button"
                        onClick={onNextClue}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-400/15 border border-orange-400/40 text-xs font-extrabold text-orange-300 hover:bg-orange-400/25 transition cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Next Clue
                      </button>
                    )}
                    {onSkip && (
                      <button
                        type="button"
                        onClick={onSkip}
                        className="text-xs font-bold text-zinc-400 hover:text-orange-300 transition cursor-pointer px-1"
                      >
                        Reveal Answer →
                      </button>
                    )}
                  </div>
                )}
              </div>
            </form>
          )}
        </div>
      )}

      {/* Reveal Banner */}
      {reveal && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 bg-gradient-to-r from-emerald-900/85 to-zinc-900/90 border-2 border-emerald-400/60 border-b-[5px] border-b-emerald-700 rounded-3xl p-6 text-center space-y-2 shadow-xl"
        >
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
            The Answer Is
          </div>
          <div className="text-4xl font-display font-bold text-white">{reveal.answer}</div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-300">
            <BookOpen className="w-4 h-4" />
            {reveal.reference}
          </div>
          <p className="text-sm text-zinc-100 max-w-xl mx-auto">{reveal.revealNote}</p>
        </motion.div>
      )}

      <InAppKeyboard
        value={guess}
        onChange={setGuess}
        onSubmit={submitGuess}
        visible={canType}
        collapsed={keyboardCollapsed}
        onToggleCollapse={() => setKeyboardCollapsed((c) => !c)}
        submitLabel="Guess"
      />
    </div>
  );
};
