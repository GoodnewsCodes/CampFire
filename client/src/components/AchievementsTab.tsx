import React from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Flame,
  Gamepad2,
  Trophy,
  Users,
  Sparkles,
  Shield,
  Crown,
  BookOpen,
  Zap,
  Check,
  Lock,
} from 'lucide-react';
import { UserProfile } from '../types';

interface Props {
  user: UserProfile;
  friendCount: number;
}

interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  current: number;
  target: number;
  formatProgress?: (cur: number, target: number) => string;
}

export const AchievementsTab: React.FC<Props> = ({ user, friendCount }) => {
  const achievements: AchievementDef[] = [
    {
      id: 'first_game',
      title: 'First Step of Faith',
      description: 'Complete your first Truth Tribe game.',
      icon: Gamepad2,
      colorClass: 'from-purple-500/25 to-zinc-900/90 border-purple-400/50 text-purple-300',
      current: Math.min(user.gamesPlayed, 1),
      target: 1,
    },
    {
      id: 'ten_games',
      title: 'Faithful Regular',
      description: 'Play 10 games across any mode.',
      icon: BookOpen,
      colorClass: 'from-sky-500/25 to-zinc-900/90 border-sky-400/50 text-sky-300',
      current: Math.min(user.gamesPlayed, 10),
      target: 10,
    },
    {
      id: 'twenty_five_games',
      title: 'Tribe Veteran',
      description: 'Play 25 games in Arena.',
      icon: Shield,
      colorClass: 'from-indigo-500/25 to-zinc-900/90 border-indigo-400/50 text-indigo-300',
      current: Math.min(user.gamesPlayed, 25),
      target: 25,
    },
    {
      id: 'streak_3',
      title: 'Daily Flame',
      description: 'Reach a 3-day playing streak.',
      icon: Flame,
      colorClass: 'from-orange-500/25 to-zinc-900/90 border-orange-400/50 text-orange-300',
      current: Math.min(Math.max(user.currentStreak, user.longestStreak), 3),
      target: 3,
      formatProgress: (c, t) => `${c}/${t}d`,
    },
    {
      id: 'streak_7',
      title: 'Week of Devotion',
      description: 'Maintain a 7-day streak.',
      icon: Flame,
      colorClass: 'from-amber-500/25 to-zinc-900/90 border-amber-400/50 text-amber-300',
      current: Math.min(Math.max(user.currentStreak, user.longestStreak), 7),
      target: 7,
      formatProgress: (c, t) => `${c}/${t}d`,
    },
    {
      id: 'streak_14',
      title: 'Unquenchable Fire',
      description: 'Hit a 14-day best streak.',
      icon: Crown,
      colorClass: 'from-rose-500/25 to-zinc-900/90 border-rose-400/50 text-rose-300',
      current: Math.min(Math.max(user.currentStreak, user.longestStreak), 14),
      target: 14,
      formatProgress: (c, t) => `${c}/${t}d`,
    },
    {
      id: 'pts_1k',
      title: 'Point Collector',
      description: 'Earn 1,000 total points.',
      icon: Trophy,
      colorClass: 'from-emerald-500/25 to-zinc-900/90 border-emerald-400/50 text-emerald-300',
      current: Math.min(user.totalPoints, 1000),
      target: 1000,
      formatProgress: (c, t) => `${c.toLocaleString()}/${t.toLocaleString()}`,
    },
    {
      id: 'pts_10k',
      title: 'Scripture Scholar',
      description: 'Earn 10,000 total points.',
      icon: Sparkles,
      colorClass: 'from-yellow-500/25 to-zinc-900/90 border-yellow-400/50 text-yellow-300',
      current: Math.min(user.totalPoints, 10000),
      target: 10000,
      formatProgress: (c, t) => `${c.toLocaleString()}/${t.toLocaleString()}`,
    },
    {
      id: 'pts_50k',
      title: 'Hall of Faith',
      description: 'Reach 50,000 total points.',
      icon: Award,
      colorClass: 'from-fuchsia-500/25 to-zinc-900/90 border-fuchsia-400/50 text-fuchsia-300',
      current: Math.min(user.totalPoints, 50000),
      target: 50000,
      formatProgress: (c, t) => `${c.toLocaleString()}/${t.toLocaleString()}`,
    },
    {
      id: 'tribe_member',
      title: 'Tribe Builder',
      description: 'Join or create a Tribe group.',
      icon: Users,
      colorClass: 'from-teal-500/25 to-zinc-900/90 border-teal-400/50 text-teal-300',
      current: user.groupId ? 1 : 0,
      target: 1,
    },
    {
      id: 'iron_sharpens',
      title: 'Iron Sharpens Iron',
      description: 'Connect with a friend in the Friends tab.',
      icon: Users,
      colorClass: 'from-cyan-500/25 to-zinc-900/90 border-cyan-400/50 text-cyan-300',
      current: Math.min(friendCount, 1),
      target: 1,
    },
    {
      id: 'hard_mode',
      title: 'Tested in Fire',
      description: 'Enable Hard difficulty (1.5× pts) in Profile.',
      icon: Zap,
      colorClass: 'from-red-500/25 to-zinc-900/90 border-red-400/50 text-red-300',
      current: user.difficulty === 'hard' ? 1 : 0,
      target: 1,
    },
  ];

  const unlockedCount = achievements.filter((a) => a.current >= a.target).length;
  const overallPct = Math.round((unlockedCount / achievements.length) * 100);

  return (
    <motion.div
      key="tab-achievements"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      {/* Header & Overall Progress */}
      <div className="pt-1 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-orange-300 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 shrink-0" />
              Hall of Milestones
            </div>
            <h1 className="font-display text-2xl font-bold text-white">Achievements</h1>
          </div>
          <div className="px-3.5 py-1.5 rounded-2xl bg-orange-400/20 border-2 border-orange-400/40 text-orange-200 font-display font-bold text-sm shrink-0 whitespace-nowrap">
            {unlockedCount} / {achievements.length}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-zinc-900/90 border-2 border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
            <span>Overall Completion</span>
            <span className="text-orange-300">{overallPct}%</span>
          </div>
          <div className="w-full h-3 rounded-full bg-zinc-950 border border-white/10 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: overallPct / 100 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="w-full h-full origin-left bg-gradient-to-r from-orange-400 to-amber-300 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* Achievement Cards */}
      <div className="space-y-2.5">
        {achievements.map((item) => {
          const Icon = item.icon;
          const unlocked = item.current >= item.target;
          const pct = Math.min(100, Math.round((item.current / item.target) * 100));
          const progressText = item.formatProgress
            ? item.formatProgress(item.current, item.target)
            : `${item.current}/${item.target}`;

          return (
            <div
              key={item.id}
              className={`p-3.5 rounded-2xl border-2 transition-colors ${unlocked
                ? `bg-gradient-to-r ${item.colorClass} shadow-lg`
                : 'bg-zinc-900/75 border-white/10 opacity-80'
                }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${unlocked
                    ? ''
                    : ' text-zinc-400'
                    }`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-white truncate">
                      {item.title}
                    </h3>
                    {unlocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px] font-extrabold uppercase shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                        Unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-800 border border-white/10 text-zinc-400 text-[10px] font-bold shrink-0">
                        <Lock className="w-2.5 h-2.5" />
                        {progressText}
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-zinc-300">{item.description}</p>

                  {!unlocked && (
                    <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                      <div
                        className="h-full bg-orange-400/80 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
