import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Crown, Flame, RotateCcw, Home } from 'lucide-react';
import { RoomPlayer } from '../types';
import { PlayerAvatar } from './PlayerAvatar';
import { playVictory } from '../sound';
import { SoundToggleButton } from './SoundToggleButton';

interface Props {
  players: RoomPlayer[];
  isHost: boolean;
  currentUserId: string;
  updatedStreak?: { currentStreak: number; longestStreak: number; totalPoints: number };
  onPlayAgain: () => void;
  onExit: () => void;
}

export const Podium: React.FC<Props> = ({
  players,
  isHost,
  currentUserId,
  updatedStreak,
  onPlayAgain,
  onExit,
}) => {
  useEffect(() => {
    playVictory();
    confetti({
      particleCount: 110,
      spread: 80,
      origin: { y: 0.6 },
    });
  }, []);

  const topThree = players.slice(0, 3);

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="clay-card p-7 md:p-9 text-center space-y-6"
      >
        <div>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-400/20 border border-orange-400/40 text-orange-300 text-xs uppercase tracking-wider mb-1">
            <Crown className="w-4 h-4" />
            Final Standings
          </div>
        </div>

        {updatedStreak && (
          <div className="inline-flex items-center gap-1 px-5 py-3 rounded-2xl bg-orange-500/20 text-orange-200">
            <Flame className="w-10 h-10 text-orange-400" />
            <div className="text-left">
              <div className="text-xs uppercase tracking-wider">Daily Streak Updated!</div>
              <div className="text-base font-bold text-white">
                {updatedStreak.currentStreak} Day Streak · Best: {updatedStreak.longestStreak}d
              </div>
            </div>
          </div>
        )}

        {/* Top 3 Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {topThree.map((p, idx) => (
            <motion.div
              key={p.userId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.15 }}
              className={`p-5 rounded-2xl border-2 ${idx === 0
                ? 'bg-gradient-to-b from-orange-400/25 to-orange-600/10 border-orange-400'
                : 'bg-zinc-900/50 border-zinc-400/30'
                }`}
            >
              <div className="text-3xl mb-1">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</div>
              <PlayerAvatar
                nickname={p.nickname}
                avatarUrl={p.avatarUrl}
                className="w-14 h-14 rounded-2xl border-2 border-orange-300/70 mx-auto my-2"
                textClassName="text-xl"
              />
              <div className="font-bold text-lg text-white truncate">
                {p.nickname}
                {p.userId === currentUserId ? ' (You)' : ''}
              </div>
              <div className="text-2xl font-display font-bold text-orange-300 mt-1">
                {p.score.toLocaleString()} pts
              </div>
              <div className="text-xs text-zinc-200/80 mt-1">
                Best Combo: {p.bestInGameStreak}x
              </div>
            </motion.div>
          ))}
        </div>

        {/* Full List if > 3 */}
        {players.length > 3 && (
          <div className="space-y-2 text-left">
            {players.slice(3).map((p, i) => (
              <div
                key={p.userId}
                className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-zinc-900/40 border border-zinc-500/20 text-sm"
              >
                <span className="font-bold text-zinc-100">
                  #{i + 4} {p.nickname}
                </span>
                <span className="font-bold text-orange-300">{p.score.toLocaleString()} pts</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          {isHost && (
            <button
              onClick={onPlayAgain}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-extrabold shadow-lg hover:brightness-110 transition flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              Back to Lobby
            </button>
          )}
          <button
            onClick={onExit}
            className="px-6 py-3 rounded-2xl bg-zinc-900/70 border border-zinc-400/30 text-white font-bold hover:bg-zinc-800 transition flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-5 h-5" />
            Return Home
          </button>
          <SoundToggleButton className="p-3 rounded-2xl" />
        </div>
      </motion.div>
    </div>
  );
};
