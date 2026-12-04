import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Flame,
  Trophy,
  Users,
  Copy,
  Check,
  Play,
  LogOut,
  Crown,
  Gamepad2,
  DoorOpen,
  Pencil,
  X,
  Award,
  Settings,
  ArrowLeft,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../api';
import { socket } from '../socket';
import {
  DifficultyLevel,
  FriendChallenge,
  FriendSummary,
  GameType,
  GroupLeaderboardMember,
  TribeGroup,
  UserProfile,
} from '../types';
import { AvatarPicker, PlayerAvatar } from './PlayerAvatar';
import { FriendsTab } from './FriendsTab';
import { AchievementsTab } from './AchievementsTab';
import {
  EmojiPictionaryIllustration,
  GameBackgroundParticles,
  RiddleIllustration,
  SkribblIllustration,
  TribeCampfireIllustration,
  TriviaIllustration,
  WhoSaidItIllustration,
} from './GameIllustrations';
import { fireTinyConfetti } from '../confetti';
import { playWin, toggleSoundMuted, useSoundMuted } from '../sound';

export interface DashboardCelebration {
  fromStreak: number;
  toStreak: number;
  fromPoints: number;
  toPoints: number;
}

interface Props {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onCreateRoom: (gameType: GameType, solo?: boolean) => void;
  onJoinRoom: (code: string) => void;
  onSignOut: () => void;
  roomError: string | null;
  celebration?: DashboardCelebration | null;
  onCelebrationDone?: () => void;
}

type NavTab = 'arena' | 'ranks' | 'friends' | 'achievements' | 'profile';
type RankMetric = 'currentStreak' | 'totalPoints' | 'longestStreak' | 'gamesPlayed';

const METRIC_META: Record<
  RankMetric,
  { label: string; shortLabel: string; format: (v: number) => string }
> = {
  currentStreak: {
    label: 'Current Streak',
    shortLabel: 'Streak',
    format: (v) => `${v}d`,
  },
  totalPoints: {
    label: 'Total Points',
    shortLabel: 'Points',
    format: (v) => v.toLocaleString(),
  },
  longestStreak: {
    label: 'Best Streak',
    shortLabel: 'Best',
    format: (v) => `${v}d`,
  },
  gamesPlayed: {
    label: 'Games Played',
    shortLabel: 'Games',
    format: (v) => `${v}`,
  },
};

export const Dashboard: React.FC<Props> = ({
  user,
  onUserUpdate,
  onCreateRoom,
  onJoinRoom,
  onSignOut,
  roomError,
  celebration,
  onCelebrationDone,
}) => {
  const [activeTab, setActiveTab] = useState<NavTab>('arena');
  const soundMuted = useSoundMuted();
  const [previousTab, setPreviousTab] = useState<Exclude<NavTab, 'profile'>>('arena');
  const [playMode, setPlayMode] = useState<'solo' | 'host'>('solo');
  const [joinCode, setJoinCode] = useState('');
  const [groupData, setGroupData] = useState<{
    group: TribeGroup;
    members: GroupLeaderboardMember[];
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUserCode, setCopiedUserCode] = useState(false);

  // Leaderboard state
  const [rankMetric, setRankMetric] = useState<RankMetric>('currentStreak');

  // Quick group join/create
  const [groupInput, setGroupInput] = useState('');
  const [groupMode, setGroupMode] = useState<'join' | 'create'>('join');
  const [groupError, setGroupError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [savingDifficulty, setSavingDifficulty] = useState(false);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [challenges, setChallenges] = useState<FriendChallenge[]>([]);

  // Post-game count-up animation for streak then points
  const [displayStreak, setDisplayStreak] = useState(user.currentStreak);
  const [displayPoints, setDisplayPoints] = useState(user.totalPoints);
  const [animatingStat, setAnimatingStat] = useState<'streak' | 'points' | null>(null);

  // Temporary: auto-generate alphanumeric user ID for existing users who don't have one yet
  useEffect(() => {
    if (!user.userCode) {
      api
        .ensureUserCode()
        .then(({ user: updated }) => onUserUpdate(updated))
        .catch(() => { });
    }
  }, [user.id, user.userCode, onUserUpdate]);

  useEffect(() => {
    if (!celebration) {
      setDisplayStreak(user.currentStreak);
      setDisplayPoints(user.totalPoints);
      setAnimatingStat(null);
    }
  }, [user.currentStreak, user.totalPoints, celebration]);

  useEffect(() => {
    if (!celebration) return;

    let cancelled = false;
    let rafId = 0;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const { fromStreak, toStreak, fromPoints, toPoints } = celebration;
    setDisplayStreak(fromStreak);
    setDisplayPoints(fromPoints);

    const animateValue = (
      from: number,
      to: number,
      durationMs: number,
      onUpdate: (val: number) => void,
      onComplete: () => void
    ) => {
      const start = performance.now();
      const step = (now: number) => {
        if (cancelled) return;
        const t = Math.min(1, (now - start) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        onUpdate(Math.round(from + (to - from) * eased));
        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          onComplete();
        }
      };
      rafId = requestAnimationFrame(step);
    };

    const runPointsPhase = () => {
      if (cancelled) return;
      if (toPoints > fromPoints) {
        setAnimatingStat('points');
        fireTinyConfetti(0.75);
        animateValue(fromPoints, toPoints, 900, setDisplayPoints, () => {
          if (cancelled) return;
          fireTinyConfetti(0.75);
          timeoutId = setTimeout(() => {
            if (cancelled) return;
            setAnimatingStat(null);
            onCelebrationDone?.();
          }, 250);
        });
      } else {
        setAnimatingStat(null);
        onCelebrationDone?.();
      }
    };

    timeoutId = setTimeout(() => {
      if (cancelled) return;
      if (toStreak > fromStreak) {
        setAnimatingStat('streak');
        fireTinyConfetti(0.58);
        playWin();
        animateValue(fromStreak, toStreak, 550, setDisplayStreak, () => {
          if (cancelled) return;
          timeoutId = setTimeout(runPointsPhase, 200);
        });
      } else {
        runPointsPhase();
      }
    }, 180);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [celebration, onCelebrationDone]);

  useEffect(() => {
    if (user.groupId) {
      api
        .getGroupLeaderboard(user.groupId)
        .then((data) => {
          setGroupData(data);
        })
        .catch(() => setGroupData(null));
    } else {
      setGroupData(null);
    }
  }, [user.groupId, user.gamesPlayed, user.currentStreak]);

  useEffect(() => {
    let active = true;
    api
      .getFriends()
      .then((res) => {
        if (!active) return;
        setFriends(res.friends);
        setChallenges(res.challenges);
      })
      .catch(() => { });

    const onPresence = (payload: { userId: string; online: boolean }) => {
      setFriends((prev) =>
        prev.map((f) => (f.id === payload.userId ? { ...f, online: payload.online } : f))
      );
    };
    const onChallengeUpdate = (challenge: FriendChallenge) => {
      setChallenges((prev) => [challenge, ...prev.filter((c) => c.id !== challenge.id)]);
    };

    socket.on('presence:update', onPresence);
    socket.on('challenge:update', onChallengeUpdate);
    return () => {
      active = false;
      socket.off('presence:update', onPresence);
      socket.off('challenge:update', onChallengeUpdate);
    };
  }, [user.id, user.groupId]);

  const sortedMembers = useMemo(() => {
    if (!groupData) return [];
    return [...groupData.members].sort((a, b) => {
      const diff = b[rankMetric] - a[rankMetric];
      if (diff !== 0) return diff;
      return b.totalPoints - a.totalPoints;
    });
  }, [groupData, rankMetric]);

  const handleCopyGroupCode = () => {
    if (!groupData) return;
    navigator.clipboard.writeText(groupData.group.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyUserCode = () => {
    if (!user.userCode) return;
    navigator.clipboard.writeText(user.userCode);
    setCopiedUserCode(true);
    setTimeout(() => setCopiedUserCode(false), 2000);
  };

  const handleGroupAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupInput.trim()) return;
    setGroupError(null);
    try {
      if (groupMode === 'join') {
        const { user: updated } = await api.joinGroup(groupInput.trim());
        onUserUpdate(updated);
      } else {
        const { user: updated } = await api.createGroup(groupInput.trim());
        onUserUpdate(updated);
      }
      setGroupInput('');
    } catch (err) {
      setGroupError((err as Error).message);
    }
  };

  const handleLeaveGroup = async () => {
    try {
      const { user: updated } = await api.leaveGroup();
      onUserUpdate(updated);
      setConfirmLeave(false);
    } catch (err) {
      setGroupError((err as Error).message);
    }
  };

  const handleSelectAvatar = async (url: string) => {
    const previousAvatar = user.avatarUrl;
    onUserUpdate({ ...user, avatarUrl: url });
    setGroupData((prev) =>
      prev
        ? {
          ...prev,
          members: prev.members.map((m) => (m.id === user.id ? { ...m, avatarUrl: url } : m)),
        }
        : prev
    );
    setShowAvatarPicker(false);
    setSavingAvatar(true);
    try {
      const { user: updated } = await api.setAvatar(url);
      onUserUpdate(updated);
    } catch (err) {
      onUserUpdate({ ...user, avatarUrl: previousAvatar });
      setGroupData((prev) =>
        prev
          ? {
            ...prev,
            members: prev.members.map((m) =>
              m.id === user.id ? { ...m, avatarUrl: previousAvatar } : m
            ),
          }
          : prev
      );
      setGroupError((err as Error).message);
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleSelectDifficulty = async (difficulty: DifficultyLevel) => {
    if (savingDifficulty || (user.difficulty ?? 'medium') === difficulty) return;
    const prevDifficulty = user.difficulty ?? 'medium';
    onUserUpdate({ ...user, difficulty });
    setSavingDifficulty(true);
    try {
      const { user: updated } = await api.setDifficulty(difficulty);
      onUserUpdate(updated);
    } catch {
      onUserUpdate({ ...user, difficulty: prevDifficulty });
    } finally {
      setSavingDifficulty(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full max-w-md mx-auto flex flex-col pb-32 text-white select-none">
      <GameBackgroundParticles />

      {/* FLOATING TOP GAME HUD (No giant card wrapper!) */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-4 pb-2 gap-2">
        {activeTab === 'profile' ? (
          <button
            type="button"
            onClick={() => setActiveTab(previousTab)}
            aria-label="Back"
            className="p-2.5 rounded-2xl bg-zinc-800/80 border-2 border-white/10 text-zinc-200 hover:text-white active:translate-y-0.5 transition cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={() => {
              setPreviousTab(activeTab);
              setActiveTab('profile');
            }}
            className="flex items-center gap-2.5 group cursor-pointer text-left"
          >
            <div className="relative">
              <PlayerAvatar
                nickname={user.nickname}
                avatarUrl={user.avatarUrl}
                className="w-11 h-11 rounded-2xl border-2 border-yellow-200/80 shadow-[0_4px_0_#9a3412] group-active:translate-y-0.5 transition"
                textClassName="text-lg"
              />
              <span
                aria-label="Profile & Settings"
                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-zinc-900 border-2 border-orange-300/80 text-orange-300 flex items-center justify-center shadow"
              >
                <Settings className="w-3 h-3" />
              </span>
            </div>
            <div className="leading-tight">
              <div className="font-display text-base text-white truncate max-w-[145px]">
                {user.nickname}
              </div>
              <div className="text-[11px] font-bold text-orange-300/90 truncate max-w-[115px]">
                {groupData ? groupData.group.name : 'Solo Adventurer'}
              </div>
            </div>
          </button>
        )}

        {/* Glossy Resource Pills */}
        <div className="flex items-center gap-2">
          <motion.div
            whileTap={{ scale: 0.94 }}
            animate={animatingStat === 'streak' ? { scale: [1, 1.14, 1.06] } : { scale: 1 }}
            transition={{ duration: 0.25 }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-b from-orange-500/30 to-orange-950/60 border-2 shadow-[0_3px_0_rgba(0,0,0,0.45)] transition ${animatingStat === 'streak'
              ? 'border-orange-300 ring-2 ring-orange-400/50'
              : 'border-orange-400/50'
              }`}
          >
            <Flame className="w-4 h-4 text-orange-400 fill-orange-400 animate-pulse" />
            <span className="font-display font-bold text-sm text-white">
              {displayStreak}d
            </span>
          </motion.div>

          <motion.div
            whileTap={{ scale: 0.94 }}
            animate={animatingStat === 'points' ? { scale: [1, 1.14, 1.06] } : { scale: 1 }}
            transition={{ duration: 0.25 }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-b from-amber-400/25 to-amber-950/60 border-2 shadow-[0_3px_0_rgba(0,0,0,0.45)] transition ${animatingStat === 'points'
              ? 'border-amber-200 ring-2 ring-amber-300/50'
              : 'border-amber-300/50'
              }`}
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            <span className="font-display font-bold text-sm text-white">
              {displayPoints.toLocaleString()}
            </span>
          </motion.div>
        </div>
      </header>

      {/* MAIN GAME STAGE */}
      <main className="relative z-10 flex-1 px-4 pt-2">
        <AnimatePresence mode="wait">
          {/* ================= PLAY TAB ================= */}
          {activeTab === 'arena' && (
            <motion.div
              key="tab-play"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Open-Canvas Illustrated Hero Banner
              <div className="relative flex items-center justify-between pt-2 pb-1">
                <div className="space-y-1.5 max-w-[65%]">
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold uppercase tracking-wider">
                    <span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping" />
                    {playedToday ? 'Daily Flame Lit' : 'Daily Flame Ready'}
                  </div>
                  <h1 className="font-display text-3xl font-bold leading-none tracking-tight text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.5)]">
                    CampFire
                    <span className="block text-orange-400">Arena</span>
                  </h1>
                  <p className="text-xs text-zinc-300 font-medium leading-snug">
                    {groupData
                      ? `Play solo with zero waiting or compete live with ${groupData.group.name}!`
                      : 'Jump straight into solo Bible games or host a live room for friends!'}
                  </p>
                </div>
                <div className="-mr-2 -my-3">
                  <TribeCampfireIllustration className="w-32 h-32 drop-shadow-[0_10px_20px_rgba(249,115,22,0.25)]" />
                </div>
              </div>
 */}
              {/* Primary Mode Toggle: Solo (No Waiting) vs Host Room */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-zinc-900/90 border border-white/10">
                <button
                  type="button"
                  onClick={() => setPlayMode('solo')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-display text-sm transition cursor-pointer ${playMode === 'solo'
                    ? 'bg-gradient-to-b from-orange-400 to-orange-500 text-zinc-950 shadow'
                    : 'text-zinc-300 hover:text-white'
                    }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Solo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlayMode('host')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-display text-sm transition cursor-pointer ${playMode === 'host'
                    ? 'bg-gradient-to-b from-purple-400 to-purple-500 text-zinc-950 shadow'
                    : 'text-zinc-300 hover:text-white'
                    }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Host Friends</span>
                </button>
              </div>

              {/* Sleek Arcade Join Room Strip (Host Friends mode only) */}
              {playMode === 'host' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (joinCode.trim()) onJoinRoom(joinCode.trim());
                  }}
                  className="relative"
                >
                  <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-zinc-900/90 border-2 border-white/15 shadow-[0_6px_0_rgba(0,0,0,0.4)]">
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="ROOM CODE (ABCD)"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      className="flex-1 min-w-0 bg-transparent py-1 px-4 text-white font-display font-bold text-lg tracking-[0.2em] uppercase placeholder:text-xs placeholder:tracking-wider placeholder:font-sans placeholder:text-zinc-400 focus:outline-none"
                    />
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      type="submit"
                      disabled={joinCode.trim().length < 4}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-b-4 border-emerald-800 text-zinc-950 font-display font-extrabold text-sm tracking-wide uppercase disabled:opacity-40 cursor-pointer shadow-md"
                    >
                      JOIN
                    </motion.button>
                  </div>
                  {roomError && (
                    <p className="mt-2 text-xs text-rose-300 font-bold px-2">{roomError}</p>
                  )}
                </form>
              )}
              {playMode === 'solo' && roomError && (
                <p className="text-xs text-rose-300 font-bold px-2">{roomError}</p>
              )}

              {/* Game Mode Tiles (Chunky Play Store 3D Game Banners) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-display text-lg tracking-wide text-zinc-100/80 flex items-center gap-2">
                    Choose Game
                  </h2>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    {playMode === 'solo' ? 'Endless · No Waiting' : '5 Rounds · Live Lobby'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Mode 1: Live Bible Trivia */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96, y: 3 }}
                    onClick={() => onCreateRoom('trivia', playMode === 'solo')}
                    className="w-full h-full flex flex-col justify-between text-left rounded-3xl bg-zinc-900/90 p-4 border-2 border-purple-500/75 border-b-[6px] border-b-purple-600 shadow-[0_14px_28px_rgba(126,34,206,0.22)] cursor-pointer group"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-center py-1 group-hover:scale-110 transition-transform duration-200">
                        <TriviaIllustration className="w-16 h-16 drop-shadow-[0_8px_12px_rgba(0,0,0,0.4)]" />
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 text-[10px] font-extrabold uppercase tracking-wider shadow">
                        Speed Quiz
                      </span>
                      <h3 className="font-display text-lg leading-tight font-bold text-white drop-shadow-sm">
                        Bible Trivia
                      </h3>
                      <p className="text-[11px] text-zinc-300 leading-snug">
                        Timed rounds, power-ups & fiery streak multipliers!
                      </p>
                    </div>
                    <div className="pt-3 inline-flex items-center gap-1 text-[11px] font-extrabold text-purple-300 uppercase tracking-wider">
                      {playMode === 'solo' ? 'Play Solo →' : 'Host Match →'}
                    </div>
                  </motion.button>

                  {/* Mode 2: Scripture Riddles */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96, y: 3 }}
                    onClick={() => onCreateRoom('riddles', playMode === 'solo')}
                    className="w-full h-full flex flex-col justify-between text-left rounded-3xl bg-zinc-900/90 p-4 border-2 border-orange-500/75 border-b-[6px] border-b-orange-600 shadow-[0_14px_28px_rgba(234,88,12,0.22)] cursor-pointer group"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-center py-1 group-hover:scale-110 transition-transform duration-200">
                        <RiddleIllustration className="w-16 h-16 drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)]" />
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/20 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider shadow">
                        4-Clue Race
                      </span>
                      <h3 className="font-display text-lg leading-tight font-bold text-white drop-shadow-sm">
                        Scripture Riddles
                      </h3>
                      <p className="text-[11px] text-zinc-300 leading-snug">
                        Clues unlock one by one. Fewer hints = bigger points!
                      </p>
                    </div>
                    <div className="pt-3 inline-flex items-center gap-1 text-[11px] font-extrabold text-orange-300 uppercase tracking-wider">
                      {playMode === 'solo' ? 'Play Solo →' : 'Host Match →'}
                    </div>
                  </motion.button>

                  {/* Mode 3: Who Said It? */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96, y: 3 }}
                    onClick={() => onCreateRoom('who_said_it', playMode === 'solo')}
                    className="w-full h-full flex flex-col justify-between text-left rounded-3xl bg-zinc-900/90 p-4 border-2 border-sky-500/75 border-b-[6px] border-b-sky-600 shadow-[0_14px_28px_rgba(2,132,199,0.22)] cursor-pointer group"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-center py-1 group-hover:scale-110 transition-transform duration-200">
                        <WhoSaidItIllustration className="w-16 h-16 drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)]" />
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 text-[10px] font-extrabold uppercase tracking-wider shadow">
                        Bible Quotes
                      </span>
                      <h3 className="font-display text-lg leading-tight font-bold text-white drop-shadow-sm">
                        Who Said It?
                      </h3>
                      <p className="text-[11px] text-zinc-300 leading-snug">
                        Name the speaker behind famous biblical sayings!
                      </p>
                    </div>
                    <div className="pt-3 inline-flex items-center gap-1 text-[11px] font-extrabold text-sky-300 uppercase tracking-wider">
                      {playMode === 'solo' ? 'Play Solo →' : 'Host Match →'}
                    </div>
                  </motion.button>

                  {/* Mode 4: Bible Emoji Pictionary */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96, y: 3 }}
                    onClick={() => onCreateRoom('emoji_pictionary', playMode === 'solo')}
                    className="w-full h-full flex flex-col justify-between text-left rounded-3xl bg-zinc-900/90 p-4 border-2 border-emerald-500/75 border-b-[6px] border-b-emerald-600 shadow-[0_14px_28px_rgba(5,150,105,0.22)] cursor-pointer group"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-center py-1 group-hover:scale-110 transition-transform duration-200">
                        <EmojiPictionaryIllustration className="w-16 h-16 drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)]" />
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[10px] font-extrabold uppercase tracking-wider shadow">
                        Emoji Puzzle
                      </span>
                      <h3 className="font-display text-lg leading-tight font-bold text-white drop-shadow-sm">
                        Emoji Pictionary
                      </h3>
                      <p className="text-[11px] text-zinc-300 leading-snug">
                        Decode Bible characters & stories from emoji clues!
                      </p>
                    </div>
                    <div className="pt-3 inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-300 uppercase tracking-wider">
                      {playMode === 'solo' ? 'Play Solo →' : 'Host Match →'}
                    </div>
                  </motion.button>

                  {/* Mode 5: Scripture Sketch (Christian Skribbl.io — Host Friends only) */}
                  {playMode === 'host' && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96, y: 3 }}
                      onClick={() => onCreateRoom('skribbl', false)}
                      className="col-span-2 w-full flex items-center justify-between gap-4 text-left rounded-3xl bg-zinc-900/90 p-4 border-2 border-rose-500/75 border-b-[6px] border-b-rose-600 shadow-[0_14px_28px_rgba(225,29,72,0.22)] cursor-pointer group"
                    >
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 text-[10px] font-extrabold uppercase tracking-wider shadow">
                          Draw &amp; Guess
                        </span>
                        <h3 className="font-display text-lg leading-tight font-bold text-white drop-shadow-sm">
                          Scripture Sketch
                        </h3>
                        <p className="text-[11px] text-zinc-300 leading-snug">
                          Draw Bible stories &amp; symbols live while friends race to guess!
                        </p>
                        <div className="pt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-300 uppercase tracking-wider">
                          Host Match →
                        </div>
                      </div>
                      <div className="shrink-0 group-hover:scale-110 transition-transform duration-200">
                        <SkribblIllustration className="w-20 h-20 drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)]" />
                      </div>
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= RANKS (LEADERBOARD) TAB ================= */}
          {activeTab === 'ranks' && (
            <motion.div
              key="tab-ranks"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              {groupData ? (
                <>
                  {/* Open-Canvas Group Header */}
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-orange-300 flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" />
                        Group Leaderboard
                      </div>
                      <h1 className="font-display text-2xl font-bold text-white">
                        {groupData.group.name}
                      </h1>
                    </div>
                    <button
                      onClick={handleCopyGroupCode}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900/85 border-2 border-orange-400/40 text-xs font-mono font-bold text-orange-300 active:scale-95 transition cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {groupData.group.code}
                    </button>
                  </div>

                  {/* Metric Switcher Pills */}
                  <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-900/80 border border-white/10">
                    {(Object.keys(METRIC_META) as RankMetric[]).map((metric) => {
                      const active = rankMetric === metric;
                      return (
                        <button
                          key={metric}
                          onClick={() => setRankMetric(metric)}
                          className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${active
                            ? 'bg-gradient-to-b from-orange-400 to-orange-500 text-zinc-950 shadow'
                            : 'text-zinc-300 hover:text-white'
                            }`}
                        >
                          {METRIC_META[metric].shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  {/* Animated Top 3 Podium Stage (Open Canvas, no outer card!) */}
                  {sortedMembers.length > 0 && (
                    <div className="grid grid-cols-3 items-end gap-2 pt-4 pb-2 px-1">
                      {/* 2nd Place */}
                      {sortedMembers[1] ? (
                        <PodiumPedestal
                          member={sortedMembers[1]}
                          rank={2}
                          metric={rankMetric}
                          isMe={sortedMembers[1].id === user.id}
                          heightClass="h-24"
                          gradient="from-slate-300 to-slate-500"
                          borderClass="border-slate-200/70"
                        />
                      ) : (
                        <div />
                      )}

                      {/* 1st Place */}
                      <PodiumPedestal
                        member={sortedMembers[0]}
                        rank={1}
                        metric={rankMetric}
                        isMe={sortedMembers[0].id === user.id}
                        heightClass="h-32"
                        gradient="from-yellow-300 via-amber-400 to-orange-500"
                        borderClass="border-yellow-200"
                      />

                      {/* 3rd Place */}
                      {sortedMembers[2] ? (
                        <PodiumPedestal
                          member={sortedMembers[2]}
                          rank={3}
                          metric={rankMetric}
                          isMe={sortedMembers[2].id === user.id}
                          heightClass="h-20"
                          gradient="from-amber-600 to-orange-800"
                          borderClass="border-orange-300/60"
                        />
                      ) : (
                        <div />
                      )}
                    </div>
                  )}

                  {/* Full Ranked List */}
                  <div className="space-y-2">
                    {sortedMembers.map((m, idx) => {
                      const isMe = m.id === user.id;
                      return (
                        <motion.div
                          layout
                          key={m.id}
                          className={`flex items-center justify-between px-3.5 py-3 rounded-2xl border-2 transition ${isMe
                            ? 'bg-orange-500/20 border-orange-400/70 shadow-[0_4px_14px_rgba(249,115,22,0.2)]'
                            : 'bg-zinc-900/55 border-white/10'
                            }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center font-display font-bold text-sm shrink-0 ${idx === 0
                                ? 'bg-amber-400 text-zinc-950'
                                : idx === 1
                                  ? 'bg-slate-200 text-slate-900'
                                  : idx === 2
                                    ? 'bg-orange-500 text-zinc-950'
                                    : 'bg-zinc-800 text-zinc-300'
                                }`}
                            >
                              {idx === 0 ? <Crown className="w-4 h-4" /> : idx + 1}
                            </div>
                            <PlayerAvatar
                              nickname={m.nickname}
                              avatarUrl={m.avatarUrl}
                              className="w-9 h-9 rounded-xl border border-white/15"
                              textClassName="text-xs"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-white flex items-center gap-1.5 truncate">
                                <span className="truncate">{m.nickname}</span>
                                {isMe && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-orange-400 text-zinc-950 font-extrabold shrink-0">
                                    YOU
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-300/80 flex items-center gap-1.5">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${m.playedToday ? 'bg-emerald-400' : 'bg-zinc-500'
                                    }`}
                                />
                                {m.playedToday ? 'Played today' : 'Needs a game today'}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0 pl-2">
                            <div className="font-display font-bold text-base text-orange-300">
                              {METRIC_META[rankMetric].format(m[rankMetric])}
                            </div>
                            <div className="text-[10px] text-zinc-400 font-semibold">
                              {rankMetric === 'currentStreak'
                                ? `${m.totalPoints.toLocaleString()} pts`
                                : `${m.currentStreak}d streak`}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <NoGroupEmptyState
                  groupMode={groupMode}
                  setGroupMode={setGroupMode}
                  groupInput={groupInput}
                  setGroupInput={setGroupInput}
                  groupError={groupError}
                  onSubmit={handleGroupAction}
                />
              )}
            </motion.div>
          )}

          {/* ================= TRIBE & PROFILE TAB ================= */}
          {activeTab === 'profile' && (
            <motion.div
              key="tab-tribe"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Open-Canvas Player Identity */}
              <div className="flex flex-col items-center text-center pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker((v) => !v)}
                  className="relative group cursor-pointer"
                  title="Change Game Avatar"
                >
                  <PlayerAvatar
                    nickname={user.nickname}
                    avatarUrl={user.avatarUrl}
                    className="w-20 h-20 rounded-3xl border-[3px] border-yellow-200 shadow-[0_6px_0_#9a3412] group-hover:brightness-110 transition"
                    textClassName="text-3xl"
                  />
                  <span
                    aria-label={showAvatarPicker ? 'Close avatar picker' : 'Edit profile picture'}
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-zinc-900 border-2 border-orange-300/75 text-orange-300 flex items-center justify-center shadow-md group-hover:scale-105 transition"
                  >
                    {showAvatarPicker ? (
                      <X className="w-3.5 h-3.5 stroke-[2.5]" />
                    ) : (
                      <Pencil className="w-3.5 h-3.5 stroke-[2.5]" />
                    )}
                  </span>
                </button>
                <div className="pt-1 flex flex-col items-center gap-1.5">
                  <h1 className="font-display text-2xl font-bold text-white">{user.nickname}</h1>
                  {user.userCode && (
                    <button
                      type="button"
                      onClick={handleCopyUserCode}
                      title="Copy ID"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900/90 border border-orange-400/35 text-xs font-mono font-bold text-orange-300 hover:border-orange-400/70 active:scale-95 transition cursor-pointer"
                    >
                      <span className="text-zinc-400 font-sans font-semibold">ID:</span>
                      <span>{user.userCode}</span>
                      {copiedUserCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {showAvatarPicker && (
                <div className="p-4 rounded-2xl bg-zinc-900/75 border-2 border-orange-400/35 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-orange-300">
                      Choose Your Faith Avatar
                    </span>
                    {savingAvatar && (
                      <span className="text-[11px] font-bold text-zinc-400">Saving...</span>
                    )}
                  </div>
                  <AvatarPicker
                    selectedUrl={user.avatarUrl}
                    onSelect={handleSelectAvatar}
                    disabled={savingAvatar}
                  />
                </div>
              )}

              {/* 3-Mode Difficulty Adjustment (Determines Points Multiplier) */}
              <div className="p-4 rounded-2xl bg-zinc-900/80 border-2 border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-orange-300">
                    Game Difficulty
                  </span>
                  <span className="text-[11px] font-bold text-zinc-400">
                    Affects question difficulty & points
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'easy', label: 'Easy', mult: '0.75× pts' },
                      { id: 'medium', label: 'Medium', mult: '1× pts' },
                      { id: 'hard', label: 'Hard', mult: '1.5× pts' },
                    ] as const
                  ).map((opt) => {
                    const active = (user.difficulty ?? 'medium') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={savingDifficulty}
                        onClick={() => handleSelectDifficulty(opt.id)}
                        className={`py-2.5 px-2 rounded-xl border-2 text-center transition cursor-pointer ${active
                          ? 'bg-gradient-to-b from-orange-400 to-orange-500 border-orange-300 text-zinc-950 shadow-md'
                          : 'bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-white/25'
                          }`}
                      >
                        <div className="font-display text-xs font-bold">{opt.label}</div>
                        <div
                          className={`text-[10px] font-extrabold ${active ? 'text-zinc-900' : 'text-orange-300'
                            }`}
                        >
                          {opt.mult}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sound Effects Toggle */}
              <div className="p-4 rounded-2xl bg-zinc-900/80 border-2 border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${soundMuted
                        ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                        : 'bg-orange-500/15 border-orange-400/30 text-orange-300'
                      }`}
                  >
                    {soundMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-orange-300">
                      Sound Effects
                    </div>
                    <div className="text-[11px] font-bold text-zinc-400">
                      {soundMuted ? 'Muted across all games' : 'Game audio & clicks enabled'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!soundMuted}
                  aria-label={soundMuted ? 'Unmute Sound' : 'Mute Sound'}
                  data-no-click-sound="true"
                  onClick={() => toggleSoundMuted()}
                  className={`px-3.5 py-2 rounded-xl border-2 font-display text-xs font-bold transition active:scale-95 cursor-pointer shrink-0 ${soundMuted
                      ? 'bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-white/25'
                      : 'bg-gradient-to-b from-orange-400 to-orange-500 border-orange-300 text-zinc-950 shadow-md'
                    }`}
                >
                  {soundMuted ? 'Off' : 'On'}
                </button>
              </div>

              {/* 2x2 Career Stat Tiles */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-orange-500/20 to-zinc-900/80 border-2 border-orange-400/35">
                  <div className="text-[11px] font-bold uppercase text-orange-300">
                    Current Streak
                  </div>
                  <div className="font-display text-2xl font-bold text-white mt-0.5">
                    {user.currentStreak} {user.currentStreak === 1 ? 'Day' : 'Days'}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-amber-500/20 to-zinc-900/80 border-2 border-amber-400/35">
                  <div className="text-[11px] font-bold uppercase text-amber-300">Best Streak</div>
                  <div className="font-display text-2xl font-bold text-white mt-0.5">
                    {user.longestStreak} {user.longestStreak === 1 ? 'Day' : 'Days'}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-purple-500/20 to-zinc-900/80 border-2 border-purple-400/35">
                  <div className="text-[11px] font-bold uppercase text-purple-300">
                    Total Points
                  </div>
                  <div className="font-display text-2xl font-bold text-white mt-0.5">
                    {user.totalPoints.toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-emerald-500/20 to-zinc-900/80 border-2 border-emerald-400/35">
                  <div className="text-[11px] font-bold uppercase text-emerald-300">
                    Games Played
                  </div>
                  <div className="font-display text-2xl font-bold text-white mt-0.5">
                    {user.gamesPlayed}
                  </div>
                </div>
              </div>

              {/* Tribe Group Section */}
              {groupData ? (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-orange-300">
                        Your Tribe Group
                      </div>
                      <div className="font-display text-xl font-bold text-white">
                        {groupData.group.name}
                      </div>
                    </div>
                    <button
                      onClick={handleCopyGroupCode}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 border-2 border-orange-400/40 text-xs font-mono font-bold text-orange-300 cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {groupData.group.code}
                    </button>
                  </div>

                  {!confirmLeave ? (
                    <button
                      onClick={() => setConfirmLeave(true)}
                      className="w-full py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-xs font-bold text-zinc-300 hover:text-rose-300 transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <DoorOpen className="w-4 h-4" />
                      Leave Tribe Group
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={handleLeaveGroup}
                        className="flex-1 py-2.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                      >
                        Confirm Leave
                      </button>
                      <button
                        onClick={() => setConfirmLeave(false)}
                        className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <NoGroupEmptyState
                  groupMode={groupMode}
                  setGroupMode={setGroupMode}
                  groupInput={groupInput}
                  setGroupInput={setGroupInput}
                  groupError={groupError}
                  onSubmit={handleGroupAction}
                />
              )}

              {/* Account Logout */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full py-3 rounded-2xl bg-rose-500/15 border-2 border-rose-400/40 text-rose-300 hover:bg-rose-500/25 active:translate-y-0.5 transition cursor-pointer flex items-center justify-center gap-2 font-display font-bold text-sm"
                >
                  <LogOut className="w-4 h-4" />
                  Log Out
                </button>
              </div>
            </motion.div>
          )}

          {/* ================= FRIENDS TAB ================= */}
          {activeTab === 'friends' && (
            <motion.div
              key="tab-friends"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <FriendsTab
                user={user}
                friends={friends}
                setFriends={setFriends}
                challenges={challenges}
                setChallenges={setChallenges}
              />
            </motion.div>
          )}

          {/* ================= ACHIEVEMENTS TAB ================= */}
          {activeTab === 'achievements' && (
            <motion.div
              key="tab-achievements"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <AchievementsTab user={user} friendCount={friends.length} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* CHUNKY PLAY STORE GAME BOTTOM NAVIGATION BAR */}
      <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-md">
        <div className="grid grid-cols-4 gap-1 p-1.5 rounded-3xl bg-zinc-900/95 backdrop-blur-xl border-2 border-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
          {(
            [
              { id: 'arena', label: 'Arena', icon: Gamepad2 },
              { id: 'ranks', label: 'Ranks', icon: Trophy },
              { id: 'friends', label: 'Friends', icon: Users },
              { id: 'achievements', label: 'Awards', icon: Award },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 rounded-2xl cursor-pointer transition-transform duration-200 ${active ? '-translate-y-2.5' : ''
                  }`}
              >
                {active && (
                  <>
                    <motion.div
                      layoutId="bottom-nav-casing"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute -inset-1.5 -bottom-2 rounded-[22px] bg-zinc-900 border-t-2 border-x-2 border-white/15 shadow-[0_-6px_16px_rgba(0,0,0,0.45)]"
                    />
                    <motion.div
                      layoutId="bottom-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 rounded-2xl bg-gradient-to-b from-orange-400 to-orange-500 border-b-[4px] border-orange-800 shadow-[0_4px_12px_rgba(251,146,60,0.35)]"
                    />
                  </>
                )}
                <Icon
                  className={`relative z-10 w-5 h-5 transition-transform ${active ? 'text-zinc-950 scale-110' : 'text-zinc-400'
                    }`}
                />
                <span
                  className={`relative z-10 text-[10px] font-extrabold tracking-wide mt-0.5 ${active ? 'text-zinc-950' : 'text-zinc-400'
                    }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

/**
 * Illustrated 3D Podium Pedestal for Top 3 Leaderboard Members.
 */
const PodiumPedestal: React.FC<{
  member: GroupLeaderboardMember;
  rank: 1 | 2 | 3;
  metric: RankMetric;
  isMe: boolean;
  heightClass: string;
  gradient: string;
  borderClass: string;
}> = ({ member, rank, metric, isMe, heightClass, gradient, borderClass }) => (
  <motion.div
    layout
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-col items-center text-center"
  >
    <div className="relative mb-2">
      {rank === 1 && (
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-5 left-1/2 -translate-x-1/2 text-yellow-300 drop-shadow"
        >
          <Crown className="w-6 h-6 fill-yellow-300" />
        </motion.div>
      )}
      <PlayerAvatar
        nickname={member.nickname}
        avatarUrl={member.avatarUrl}
        className={`w-12 h-12 rounded-2xl border-2 ${borderClass} shadow-lg`}
        textClassName="text-base"
      />
    </div>

    <div className="text-xs font-bold text-white truncate max-w-[96px]">
      {member.nickname}
      {isMe && <span className="text-orange-300"> ★</span>}
    </div>
    <div className="text-[11px] font-extrabold text-orange-300 mb-1.5">
      {METRIC_META[metric].format(member[metric])}
    </div>

    <div
      className={`w-full ${heightClass} rounded-t-2xl bg-gradient-to-b ${gradient} border-t-2 border-x-2 ${borderClass} flex items-start justify-center pt-2 shadow-inner`}
    >
      <span className="font-display font-black text-2xl text-zinc-950/80">{rank}</span>
    </div>
  </motion.div>
);

/**
 * Illustrated Empty State when user hasn't joined a Tribe Group yet.
 */
const NoGroupEmptyState: React.FC<{
  groupMode: 'join' | 'create';
  setGroupMode: (m: 'join' | 'create') => void;
  groupInput: string;
  setGroupInput: (v: string) => void;
  groupError: string | null;
  onSubmit: (e: React.FormEvent) => void;
}> = ({ groupMode, setGroupMode, groupInput, setGroupInput, groupError, onSubmit }) => (
  <div className="flex flex-col items-center text-center pt-4 space-y-4">
    <TribeCampfireIllustration className="w-28 h-28" />
    <div>
      <h2 className="font-display text-2xl font-bold text-white">Join a Tribe Group</h2>
      <p className="text-xs text-zinc-300 mt-1 max-w-xs">
        Keep daily streaks alive and climb the group leaderboard with your friends!
      </p>
    </div>

    <div className="w-full grid grid-cols-2 gap-2 p-1 rounded-2xl bg-zinc-900/80 border border-white/10">
      <button
        type="button"
        onClick={() => setGroupMode('join')}
        className={`py-2 rounded-xl text-xs font-extrabold cursor-pointer ${groupMode === 'join' ? 'bg-orange-400 text-zinc-950' : 'text-zinc-300'
          }`}
      >
        Join Code
      </button>
      <button
        type="button"
        onClick={() => setGroupMode('create')}
        className={`py-2 rounded-xl text-xs font-extrabold cursor-pointer ${groupMode === 'create' ? 'bg-orange-400 text-zinc-950' : 'text-zinc-300'
          }`}
      >
        Create Group
      </button>
    </div>

    <form onSubmit={onSubmit} className="w-full space-y-2.5">
      <input
        type="text"
        required
        placeholder={groupMode === 'join' ? '6-letter Group Code' : 'Group Name (e.g. Youth Chat)'}
        value={groupInput}
        onChange={(e) =>
          setGroupInput(groupMode === 'join' ? e.target.value.toUpperCase() : e.target.value)
        }
        className="w-full px-4 py-3 rounded-2xl bg-zinc-900/90 border-2 border-white/15 text-white text-sm focus:outline-none focus:border-orange-400"
      />
      {groupError && <p className="text-xs text-rose-300 font-semibold">{groupError}</p>}
      <motion.button
        whileTap={{ scale: 0.96 }}
        type="submit"
        className="w-full py-3 rounded-2xl bg-gradient-to-b from-orange-400 to-orange-500 border-b-4 border-orange-800 text-zinc-950 font-display font-extrabold text-sm uppercase tracking-wide cursor-pointer"
      >
        {groupMode === 'join' ? 'Join Group' : 'Create Group'}
      </motion.button>
    </form>
  </div>
);
