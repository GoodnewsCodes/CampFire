import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Send, Sparkles, BookOpen, CheckCircle2, ArrowLeft, Clock } from 'lucide-react';
import { PromptQuestionPayload, PromptRevealPayload, RoomPlayer } from '../types';
import { GameBackgroundParticles } from './GameIllustrations';
import { fireRoundWinConfetti } from '../confetti';
import { LeaveGameModal } from './LeaveGameModal';
import { InAppKeyboard } from './InAppKeyboard';
import { playWin, playWrong, useCountdownAudio } from '../sound';
import { SoundToggleButton } from './SoundToggleButton';

interface Props {
  prompt: PromptQuestionPayload;
  reveal: PromptRevealPayload | null;
  players: RoomPlayer[];
  currentUserId: string;
  solvedLog: Array<{ nickname: string; points: number }>;
  onGuess: (guess: string, cb: (res: { correct: boolean; points?: number }) => void) => void;
  onLeave: () => void;
}

export const TextPromptGame: React.FC<Props> = ({
  prompt,
  reveal,
  players,
  currentUserId,
  solvedLog,
  onGuess,
  onLeave,
}) => {
  const [guess, setGuess] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solvedPoints, setSolvedPoints] = useState<number | null>(null);
  const [timeLeftMs, setTimeLeftMs] = useState(prompt.durationMs);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [keyboardCollapsed, setKeyboardCollapsed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const me = players.find((p) => p.userId === currentUserId);
  const isEmoji = prompt.gameType === 'emoji_pictionary';

  useEffect(() => {
    setGuess('');
    setFeedback(null);
    setSolvedPoints(null);
    setSubmitting(false);
    setTimeLeftMs(prompt.durationMs);

    const start = Date.now();
    const interval = setInterval(() => {
      const rem = Math.max(0, prompt.durationMs - (Date.now() - start));
      setTimeLeftMs(rem);
      if (rem === 0) clearInterval(interval);
    }, 100);
    return () => clearInterval(interval);
  }, [prompt.round, prompt.durationMs]);

  const submitGuess = () => {
    if (!guess.trim() || solvedPoints !== null || reveal || submitting) return;
    setSubmitting(true);
    onGuess(guess.trim(), (res) => {
      setSubmitting(false);
      if (res.correct) {
        setSolvedPoints(res.points ?? 0);
        setFeedback(null);
        fireRoundWinConfetti();
        playWin();
      } else {
        setFeedback('Not quite — check your spelling or try again!');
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

  const progressPct = Math.max(0, Math.min(100, (timeLeftMs / prompt.durationMs) * 100));
  const secondsLeft = Math.ceil(timeLeftMs / 1000);
  const isSolo = players.length <= 1;

  useCountdownAudio(secondsLeft, !reveal && solvedPoints === null, prompt.round);

  return (
    <div
      className={`relative min-h-screen w-full max-w-xl mx-auto px-4 py-5 space-y-4 text-white select-none ${
        canType && !keyboardCollapsed ? 'pb-64' : ''
      }`}
    >
      <GameBackgroundParticles />
      <LeaveGameModal
        isOpen={showLeaveModal}
        isEndless={prompt.totalRounds === 0}
        onCancel={() => setShowLeaveModal(false)}
        onConfirm={onLeave}
      />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between gap-2 bg-zinc-900/90 border-2 border-white/15 border-b-4 border-b-zinc-950 rounded-2xl px-3.5 py-2.5 shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setShowLeaveModal(true)}
            title={prompt.totalRounds === 0 ? 'Save & Exit' : 'Exit Game'}
            className="p-2 rounded-xl bg-zinc-800/90 border border-white/10 text-zinc-300 hover:text-white active:scale-95 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span
            className={`px-2.5 py-1 rounded-xl border text-xs font-extrabold uppercase shrink-0 ${isEmoji
              ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
              : 'bg-sky-500/20 border-sky-400/40 text-sky-200'
              }`}
          >
            {prompt.totalRounds === 0
              ? `#${prompt.round} · ∞`
              : `${prompt.round}/${prompt.totalRounds}`}
          </span>
          <span className="text-xs font-bold text-zinc-300 truncate">{prompt.promptTitle}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!reveal && (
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
      {!reveal && (
        <div className="relative z-10 w-full h-3 rounded-full bg-zinc-900/90 border border-white/15 overflow-hidden">
          <div
            className={`h-full transition-all duration-100 ${isEmoji
              ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
              : 'bg-gradient-to-r from-sky-400 to-blue-500'
              }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Prompt Card */}
      <motion.div
        key={prompt.round}
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className={`relative z-10 rounded-3xl bg-zinc-900/90 border-2 border-b-[6px] p-6 md:p-7 text-center space-y-3 shadow-xl ${isEmoji
          ? 'border-emerald-400/45 border-b-emerald-700/70'
          : 'border-sky-400/45 border-b-sky-700/70'
          }`}
      >
        {isEmoji ? (
          <div className="text-4xl sm:text-5xl md:text-6xl tracking-widest leading-relaxed py-2 select-all">
            {prompt.content}
          </div>
        ) : (
          <blockquote className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
            “{prompt.content}”
          </blockquote>
        )}
        <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-orange-300">
          {prompt.subPrompt}
        </p>
      </motion.div>

      {/* Solved Toast */}
      {solvedLog.length > 0 && (
        <div className="relative z-10 flex flex-wrap gap-2">
          {solvedLog.map((s, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-100 text-xs font-bold"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Congrats! (+{s.points})
            </span>
          ))}
        </div>
      )}

      {/* Guess Input or Reveal */}
      {!reveal ? (
        solvedPoints !== null ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative z-10 rounded-3xl p-6 text-center bg-emerald-500/20 border-2 border-emerald-400/50 border-b-[5px] border-b-emerald-700 shadow-xl"
          >
            <div className="inline-flex items-center gap-2 text-emerald-300 font-display text-2xl font-bold">
              <Sparkles className="w-6 h-6" />
              Correct! +{solvedPoints} pts
            </div>
            {!isSolo && (
              <p className="text-xs text-zinc-200 mt-1">Waiting for other players...</p>
            )}
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="relative z-10 space-y-2">
            <div className="flex gap-2.5 p-2 rounded-2xl bg-zinc-900/90 border-2 border-white/15 border-b-4 border-b-zinc-950 shadow-lg">
              <input
                type="text"
                readOnly
                inputMode="none"
                onClick={() => keyboardCollapsed && setKeyboardCollapsed(false)}
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Type your answer..."
                className="min-w-0 flex-1 rounded-xl bg-zinc-950/80 border border-white/10 px-4 py-3 text-white text-base font-semibold placeholder:text-zinc-400 focus:outline-none focus:border-orange-400 cursor-pointer"
              />
              <button
                type="submit"
                disabled={!guess.trim() || submitting}
                className="shrink-0 px-5 py-3 rounded-xl bg-gradient-to-b from-orange-400 to-orange-500 border-b-4 border-orange-700 text-zinc-950 font-extrabold shadow-lg hover:brightness-110 disabled:opacity-40 transition flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Guess
              </button>
            </div>
            {feedback && <p className="text-xs text-rose-300 font-semibold px-2">{feedback}</p>}
          </form>
        )
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 rounded-3xl bg-gradient-to-r from-emerald-900/85 to-zinc-900/90 border-2 border-emerald-400/60 border-b-[5px] border-b-emerald-700 p-6 text-center space-y-2 shadow-xl"
        >
          <div className="text-xs font-extrabold uppercase tracking-wider text-orange-300">
            The Answer Is
          </div>
          <div className="font-display text-3xl font-bold text-white">{reveal.answer}</div>
          <div className="inline-flex items-center gap-1.5 text-sm font-bold text-fuchsia-200">
            <BookOpen className="w-4 h-4 text-orange-300" />
            {reveal.reference}
          </div>
          {reveal.revealNote && (
            <p className="text-xs text-zinc-200/80 max-w-lg mx-auto">{reveal.revealNote}</p>
          )}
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
        disabled={submitting}
      />
    </div>
  );
};
