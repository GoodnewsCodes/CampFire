import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { signInWithPopup } from 'firebase/auth';
import { Sparkles, Shuffle, Users, ArrowRight, Flame, CheckCircle2, ShieldAlert } from 'lucide-react';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';
import { api } from '../api';
import { GAME_AVATARS } from '../avatars';
import { UserProfile } from '../types';
import { AvatarPicker } from './PlayerAvatar';

interface Props {
  initialUser?: UserProfile | null;
  onComplete: (user: UserProfile) => void;
}

export const AuthOnboarding: React.FC<Props> = ({ initialUser = null, onComplete }) => {
  const [step, setStep] = useState<'google' | 'nickname' | 'group'>(
    initialUser && !initialUser.nickname ? 'nickname' : 'google'
  );
  const [user, setUser] = useState<UserProfile | null>(initialUser);

  // Nickname & Avatar step
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [nickname, setNickname] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState<string>(GAME_AVATARS[0].url);

  // Group step
  const [groupMode, setGroupMode] = useState<'join' | 'create'>('join');
  const [groupCode, setGroupCode] = useState('');
  const [groupName, setGroupName] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialUser && !initialUser.nickname) {
      setUser(initialUser);
      setStep('nickname');
      loadSuggestions();
    }
  }, [initialUser]);

  const loadSuggestions = async () => {
    try {
      const { suggestions: list } = await api.suggestNicknames();
      setSuggestions(list);
      if (!nickname && list.length > 0) setNickname(list[0]);
    } catch {
      // ignore until authenticated
    }
  };

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      const { user: signedIn } = await api.createOrLoadSession();
      setUser(signedIn);
      if (signedIn.nickname) {
        onComplete(signedIn);
      } else {
        await loadSuggestions();
        setStep('nickname');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNickname = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !nickname.trim()) return;
    setError(null);
    setLoading(true);
    try {
      let { user: updated } = await api.setNickname(nickname.trim());
      if (selectedAvatar) {
        ({ user: updated } = await api.setAvatar(selectedAvatar));
      }
      setUser(updated);
      setStep('group');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setLoading(true);
    try {
      if (groupMode === 'join') {
        const { user: updated } = await api.joinGroup(groupCode);
        onComplete(updated);
      } else {
        const { user: updated } = await api.createGroup(groupName);
        onComplete(updated);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md clay-card p-7"
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-400/15 border border-orange-400/40 text-orange-300 text-xs font-bold uppercase tracking-wider mb-3">
            <Flame className="w-4 h-4 text-orange-400" />
            Truth Tribe Games
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            {step === 'google' && ''}
            {step === 'nickname' && 'Pick Your Faith Name'}
            {step === 'group' && 'Join Your Tribe (Optional)'}
          </h1>
          <p className="text-zinc-200/80 text-sm mt-1">
            {step === 'google' &&
              'Sign in with Google to track your daily streaks & compete with friends.'}
            {step === 'nickname' && 'Choose a suggested faith-based nickname or make your own.'}
            {step === 'group' &&
              'Compete on your group chat’s live streak leaderboard—or skip for now.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-sm text-center">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === 'google' && (
            <motion.div
              key="google"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              {!isFirebaseConfigured ? (
                <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-sm space-y-2">
                  <div className="flex items-center gap-2 font-bold text-rose-100">
                    <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0" />
                    Firebase Config Required
                  </div>
                  <p className="text-xs leading-relaxed">
                    Add your Firebase Web App credentials to{' '}
                    <code className="bg-black/30 px-1.5 py-0.5 rounded">client/.env</code> (see{' '}
                    <code className="bg-black/30 px-1.5 py-0.5 rounded">client/.env.example</code>)
                    and restart the dev server.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full py-3.5 clay-btn bg-gradient-to-r from-orange-400 to-orange-500 text-zinc-950 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-5 h-5" />
                  {loading ? 'Connecting to Google...' : 'Continue with Google'}
                </button>
              )}
            </motion.div>
          )}

          {step === 'nickname' && (
            <motion.form
              key="nickname"
              onSubmit={handleSaveNickname}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Suggested Names
                </span>
                <button
                  type="button"
                  onClick={loadSuggestions}
                  className="inline-flex items-center gap-1 text-xs font-bold text-orange-300 hover:text-orange-200 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Shuffle
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setNickname(s)}
                    className={`px-3 py-2.5 rounded-xl text-sm font-bold border transition cursor-pointer ${nickname === s
                        ? 'bg-orange-400 text-zinc-950 border-orange-300 shadow-md'
                        : 'bg-zinc-900/50 text-zinc-100 border-zinc-500/30 hover:border-orange-400/50'
                      }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Or customize yours
                </label>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full px-4 py-3 clay-input text-white font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
                  Pick your faith avatar
                </label>
                <AvatarPicker
                  selectedUrl={selectedAvatar}
                  onSelect={setSelectedAvatar}
                  disabled={loading}
                />
              </div>

              <button
                type="submit"
                disabled={loading || !nickname.trim()}
                className="w-full py-3.5 clay-btn bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                Lock In Nickname
                <ArrowRight className="w-5 h-5" />
              </button>
            </motion.form>
          )}

          {step === 'group' && (
            <motion.div
              key="group"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-zinc-900/60 border border-zinc-500/30">
                <button
                  type="button"
                  onClick={() => setGroupMode('join')}
                  className={`py-2 rounded-lg text-sm font-bold transition cursor-pointer ${groupMode === 'join' ? 'bg-orange-400 text-zinc-950' : 'text-zinc-200'
                    }`}
                >
                  Join a Group
                </button>
                <button
                  type="button"
                  onClick={() => setGroupMode('create')}
                  className={`py-2 rounded-lg text-sm font-bold transition cursor-pointer ${groupMode === 'create' ? 'bg-orange-400 text-zinc-950' : 'text-zinc-200'
                    }`}
                >
                  Create Group
                </button>
              </div>

              <form onSubmit={handleGroupSubmit} className="space-y-3">
                {groupMode === 'join' ? (
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="Enter 6-letter Group Code"
                    value={groupCode}
                    onChange={(e) => setGroupCode(e.target.value.toUpperCase())}
                    className="w-full px-4 py-3 clay-input text-white text-center font-mono text-lg tracking-widest uppercase"
                  />
                ) : (
                  <input
                    type="text"
                    required
                    maxLength={32}
                    placeholder="Group Name (e.g. Friday Fellowship)"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full px-4 py-3 clay-input text-white"
                  />
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 clay-btn bg-gradient-to-r from-orange-400 to-orange-500 text-zinc-950 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Users className="w-5 h-5" />
                  {groupMode === 'join' ? 'Join Group & Start' : 'Create Group & Start'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => user && onComplete(user)}
                className="w-full py-2.5 rounded-xl border border-zinc-400/30 text-zinc-200 hover:bg-zinc-900/40 text-sm font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Skip for now
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
