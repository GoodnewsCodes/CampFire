import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Flame,
  Zap,
  Snowflake,
  Scissors,
  BookOpen,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Clock,
} from 'lucide-react';
import {
  PowerUpType,
  RoomPlayer,
  TriviaQuestionPayload,
  TriviaRevealPayload,
} from '../types';
import { GameBackgroundParticles } from './GameIllustrations';
import { fireRoundWinConfetti } from '../confetti';
import { LeaveGameModal } from './LeaveGameModal';
import { playPowerUp, playWin, playWrong, useCountdownAudio } from '../sound';
import { SoundToggleButton } from './SoundToggleButton';

interface Props {
  question: TriviaQuestionPayload;
  reveal: TriviaRevealPayload | null;
  players: RoomPlayer[];
  currentUserId: string;
  onAnswer: (optionIndex: number) => void;
  onUsePowerUp: (
    powerUp: PowerUpType,
    cb: (res: { ok: boolean; eliminatedIndices?: number[] }) => void
  ) => void;
  onLeave: () => void;
}

const TILE_STYLES = [
  'from-rose-500 to-pink-600 border-rose-300/60',
  'from-sky-500 to-blue-600 border-sky-300/60',
  'from-orange-400 to-orange-500 border-orange-200/70 text-zinc-950',
  'from-emerald-400 to-teal-600 border-emerald-200/70 text-zinc-950',
];

const TILE_SHAPES = ['▲', '◆', '●', '■'];

export const TriviaGame: React.FC<Props> = ({
  question,
  reveal,
  players,
  currentUserId,
  onAnswer,
  onUsePowerUp,
  onLeave,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [doubleActive, setDoubleActive] = useState(false);
  const [freezeActive, setFreezeActive] = useState(false);
  const [timeLeftMs, setTimeLeftMs] = useState(question.durationMs);
  const [showLeaveModal, setShowLeaveModal] = useState(false);

  const me = players.find((p) => p.userId === currentUserId);

  useEffect(() => {
    setSelectedIndex(null);
    setEliminated([]);
    setDoubleActive(false);
    setFreezeActive(false);
    setTimeLeftMs(question.durationMs);

    const start = Date.now();
    const interval = setInterval(() => {
      const remaining = Math.max(0, question.durationMs - (Date.now() - start));
      setTimeLeftMs(remaining);
      if (remaining === 0) clearInterval(interval);
    }, 80);

    return () => clearInterval(interval);
  }, [question.round, question.durationMs]);

  useEffect(() => {
    if (!reveal) return;
    if (me?.lastRoundCorrect) {
      fireRoundWinConfetti();
      playWin();
    } else {
      playWrong();
    }
  }, [reveal, me?.lastRoundCorrect]);

  const handleSelect = (idx: number) => {
    if (reveal || selectedIndex !== null || eliminated.includes(idx)) return;
    setSelectedIndex(idx);
    onAnswer(idx);
  };

  const triggerPowerUp = (type: PowerUpType) => {
    if (reveal || selectedIndex !== null || !me?.powerUps[type]) return;
    onUsePowerUp(type, (res) => {
      if (!res.ok) return;
      playPowerUp();
      if (type === 'fifty_fifty' && res.eliminatedIndices) {
        setEliminated(res.eliminatedIndices);
      } else if (type === 'double_points') {
        setDoubleActive(true);
      } else if (type === 'time_freeze') {
        setFreezeActive(true);
      }
    });
  };

  const progressPct = Math.max(0, Math.min(100, (timeLeftMs / question.durationMs) * 100));
  const secondsLeft = Math.ceil(timeLeftMs / 1000);
  const streakMultiplier = me ? 1 + Math.min(me.inGameStreak, 4) * 0.25 : 1;
  const isRoundCorrect = Boolean(reveal && me?.lastRoundCorrect);
  const isTimedOut = Boolean(
    reveal && !me?.lastRoundCorrect && selectedIndex === null && !me?.answeredThisRound
  );
  const isWrongAnswer = Boolean(reveal && !me?.lastRoundCorrect && !isTimedOut);

  useCountdownAudio(
    secondsLeft,
    !reveal && !freezeActive && selectedIndex === null,
    question.round
  );

  return (
    <div className="relative min-h-screen w-full max-w-xl mx-auto px-4 py-5 space-y-4 text-white select-none">
      <GameBackgroundParticles />
      <LeaveGameModal
        isOpen={showLeaveModal}
        isEndless={question.totalRounds === 0}
        onCancel={() => setShowLeaveModal(false)}
        onConfirm={onLeave}
      />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between gap-2 bg-zinc-900/90 border-2 border-white/15 border-b-4 border-b-zinc-950 rounded-2xl px-3.5 py-2.5 shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setShowLeaveModal(true)}
            title={question.totalRounds === 0 ? 'Save & Exit' : 'Exit Game'}
            className="p-2 rounded-xl bg-zinc-800/90 border border-white/10 text-zinc-300 hover:text-white active:scale-95 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 py-1 rounded-xl bg-purple-500/25 border border-purple-400/40 text-purple-200 text-xs font-extrabold uppercase shrink-0">
            {question.totalRounds === 0
              ? `#${question.round} · ∞`
              : `${question.round}/${question.totalRounds}`}
          </span>
          <span className="text-xs font-bold text-zinc-300 truncate">{question.category}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!reveal && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-extrabold ${
                freezeActive
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : secondsLeft <= 5
                    ? 'bg-rose-500/25 border-rose-400/50 text-rose-200 animate-pulse'
                    : 'bg-zinc-800/90 border-white/10 text-zinc-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {secondsLeft}s
            </span>
          )}
          {me && me.inGameStreak > 0 && (
            <motion.div
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-500/25 border border-orange-400/50 text-orange-300 text-xs font-extrabold"
            >
              <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
              {streakMultiplier}x
            </motion.div>
          )}
          <div className="font-display font-bold text-base text-orange-300">
            {me?.score.toLocaleString() ?? 0}
          </div>
          <SoundToggleButton />
        </div>
      </div>

      {/* Countdown Bar */}
      {!reveal && (
        <div className="relative z-10 w-full h-3 rounded-full bg-zinc-900/90 border border-white/15 overflow-hidden">
          <div
            className={`h-full transition-all duration-75 ${
              freezeActive
                ? 'bg-cyan-400'
                : progressPct > 40
                  ? 'bg-gradient-to-r from-emerald-400 to-orange-400'
                  : 'bg-gradient-to-r from-rose-500 to-orange-500'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Question Card */}
      <motion.div
        key={question.round}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative z-10 rounded-3xl bg-zinc-900/90 border-2 border-purple-400/40 border-b-[6px] border-b-purple-700/70 p-6 md:p-7 text-center shadow-xl"
      >
        <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
          {question.question}
        </h2>
      </motion.div>

      {/* Power-Ups */}
      {!reveal && (
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5">
          <button
            onClick={() => triggerPowerUp('fifty_fifty')}
            disabled={!me?.powerUps.fifty_fifty || selectedIndex !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900/80 border border-zinc-400/40 text-xs font-extrabold text-white hover:border-orange-400 disabled:opacity-35 transition cursor-pointer"
          >
            <Scissors className="w-4 h-4 text-orange-300" />
            50/50
          </button>
          <button
            onClick={() => triggerPowerUp('double_points')}
            disabled={!me?.powerUps.double_points || selectedIndex !== null}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
              doubleActive
                ? 'bg-orange-400 text-zinc-950 border-orange-300'
                : 'bg-zinc-900/80 border-zinc-400/40 text-white hover:border-orange-400 disabled:opacity-35'
            }`}
          >
            <Zap className="w-4 h-4 text-orange-300" />
            {doubleActive ? '2x Active!' : '2x Boost'}
          </button>
          <button
            onClick={() => triggerPowerUp('time_freeze')}
            disabled={!me?.powerUps.time_freeze || selectedIndex !== null}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
              freezeActive
                ? 'bg-cyan-400 text-zinc-950 border-cyan-300'
                : 'bg-zinc-900/80 border-zinc-400/40 text-white hover:border-cyan-400 disabled:opacity-35'
            }`}
          >
            <Snowflake className="w-4 h-4 text-cyan-300" />
            {freezeActive ? 'Speed Frozen!' : 'Time Freeze'}
          </button>
        </div>
      )}

      {/* Outcome Pill */}
      {reveal && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 flex justify-center"
        >
          {isRoundCorrect ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500/20 border-2 border-emerald-400/60 text-emerald-200 font-display font-bold text-base shadow-lg">
              <CheckCircle2 className="w-5 h-5 text-emerald-300" />
              Correct!
            </div>
          ) : isTimedOut ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-500/20 border-2 border-amber-400/60 text-amber-200 font-display font-bold text-base shadow-lg">
              <Clock className="w-5 h-5 text-amber-300" />
              Time&apos;s Up!
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-rose-500/20 border-2 border-rose-400/60 text-rose-200 font-display font-bold text-base shadow-lg">
              <XCircle className="w-5 h-5 text-rose-300" />
              Wrong Answer!
            </div>
          )}
        </motion.div>
      )}

      {/* Answer Grid */}
      <div
        className={`relative z-10 grid gap-3 ${
          reveal && selectedIndex === null ? 'grid-cols-1 max-w-md mx-auto' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {question.options.map((opt, idx) => {
          const isEliminated = eliminated.includes(idx);
          const isSelected = selectedIndex === idx;
          const isCorrect = reveal?.correctIndex === idx;

          const userFailed = Boolean(reveal && selectedIndex !== reveal.correctIndex);
          if (userFailed && !isCorrect && !isSelected) {
            return null;
          }

          let extraClass = '';
          if (reveal) {
            extraClass = isCorrect
              ? 'ring-4 ring-emerald-300 scale-[1.02] brightness-110'
              : isSelected
                ? 'ring-4 ring-rose-400/80 opacity-85'
                : 'opacity-40 grayscale-[40%]';
          } else if (isEliminated) {
            extraClass = 'opacity-15 pointer-events-none scale-95';
          } else if (isSelected) {
            extraClass = 'ring-4 ring-white scale-[1.02]';
          } else if (selectedIndex !== null) {
            extraClass = 'opacity-65';
          }

          return (
            <motion.button
              key={idx}
              whileHover={!reveal && selectedIndex === null && !isEliminated ? { scale: 1.02 } : {}}
              whileTap={!reveal && selectedIndex === null && !isEliminated ? { scale: 0.97 } : {}}
              onClick={() => handleSelect(idx)}
              className={`p-5 clay-btn bg-gradient-to-br ${TILE_STYLES[idx]} flex items-center gap-4 text-left font-bold text-lg cursor-pointer ${extraClass}`}
            >
              <span className="w-10 h-10 rounded-xl bg-black/20 flex items-center justify-center text-xl shrink-0">
                {TILE_SHAPES[idx]}
              </span>
              <span className="flex-1">{opt}</span>
              {reveal && isCorrect && <CheckCircle2 className="w-6 h-6 shrink-0" />}
              {reveal && isSelected && !isCorrect && <XCircle className="w-6 h-6 shrink-0" />}
            </motion.button>
          );
        })}
      </div>

      {/* Reveal Banner */}
      {reveal && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={`relative z-10 bg-zinc-900/95 border-2 border-b-[5px] rounded-3xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl ${
            isRoundCorrect
              ? 'border-emerald-400/60 border-b-emerald-700'
              : isTimedOut
                ? 'border-amber-400/60 border-b-amber-700'
                : 'border-rose-400/60 border-b-rose-700'
          }`}
        >
          <div className="space-y-1 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              <BookOpen className="w-4 h-4" />
              {reveal.reference}
            </div>
            <p className="text-sm text-zinc-100">{reveal.funFact}</p>
          </div>

          <div className="text-center md:text-right shrink-0 space-y-0.5">
            {isRoundCorrect ? (
              <div className="text-emerald-300 font-display font-bold text-2xl">
                +{me?.lastRoundPoints ?? 0} pts!
              </div>
            ) : isTimedOut ? (
              <>
                <div className="inline-flex items-center gap-1.5 text-amber-300 font-display font-bold text-xl">
                  <Clock className="w-5 h-5" />
                  Time&apos;s Up!
                </div>
                <div className="text-xs font-bold text-zinc-400">Next round coming up!</div>
              </>
            ) : (
              <>
                <div className="inline-flex items-center gap-1.5 text-rose-300 font-display font-bold text-xl">
                  <XCircle className="w-5 h-5" />
                  Wrong Answer!
                </div>
                <div className="text-xs font-bold text-zinc-400">Next round coming up!</div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};
