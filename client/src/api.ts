import { auth } from './firebase';
import {
  ChallengeGameType,
  DifficultyLevel,
  FriendChallenge,
  FriendSummary,
  GroupLeaderboardMember,
  TribeGroup,
  UserProfile,
} from './types';

async function getIdToken(): Promise<string> {
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Not authenticated with Firebase');
  }
  return currentUser.getIdToken();
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const WAKE_CACHE_MS = 5 * 60 * 1000;
let wakePromise: Promise<void> | null = null;
let lastAwakeAt = 0;

async function pingHealth(): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`${API_BASE}/api/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Wakes a sleeping backend (e.g. Render free tier) and deduplicates concurrent pings. */
export async function wakeBackend(force = false): Promise<void> {
  if (!force && Date.now() - lastAwakeAt < WAKE_CACHE_MS) {
    return;
  }
  if (wakePromise) {
    return wakePromise;
  }

  wakePromise = (async () => {
    try {
      const ok = await pingHealth();
      if (ok) {
        lastAwakeAt = Date.now();
        return;
      }
      // Retry once with slight jitter if Render was mid-boot
      const jitterMs = 1500 + Math.floor(Math.random() * 1500);
      await new Promise((r) => setTimeout(r, jitterMs));
      if (await pingHealth()) {
        lastAwakeAt = Date.now();
      }
    } finally {
      wakePromise = null;
    }
  })();

  return wakePromise;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = await getIdToken();
  const init: RequestInit = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options?.headers ?? {}),
    },
  };

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${url}`, init);
  } catch (err) {
    await wakeBackend(true);
    res = await fetch(`${API_BASE}${url}`, init).catch(() => {
      throw err;
    });
  }

  if (res.status === 502 || res.status === 503 || res.status === 504) {
    await wakeBackend(true);
    res = await fetch(`${API_BASE}${url}`, init);
  }

  lastAwakeAt = Date.now();
  const contentType = res.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : { error: await res.text() };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  createOrLoadSession: () =>
    request<{ user: UserProfile; isNew: boolean }>('/api/auth/session', {
      method: 'POST',
    }),

  suggestNicknames: () => request<{ suggestions: string[] }>('/api/nicknames/suggest'),

  getMe: () => request<{ user: UserProfile }>('/api/users/me'),

  ensureUserCode: () =>
    request<{ user: UserProfile }>('/api/users/me/user-code', {
      method: 'POST',
    }),

  setNickname: (nickname: string) =>
    request<{ user: UserProfile }>('/api/users/me/nickname', {
      method: 'POST',
      body: JSON.stringify({ nickname }),
    }),

  setAvatar: (avatarUrl: string) =>
    request<{ user: UserProfile }>('/api/users/me/avatar', {
      method: 'POST',
      body: JSON.stringify({ avatarUrl }),
    }),

  setDifficulty: (difficulty: DifficultyLevel) =>
    request<{ user: UserProfile }>('/api/users/me/difficulty', {
      method: 'POST',
      body: JSON.stringify({ difficulty }),
    }),

  getFriends: () =>
    request<{ friends: FriendSummary[]; challenges: FriendChallenge[] }>('/api/friends'),

  addFriend: (userCode: string) =>
    request<{ friends: FriendSummary[] }>('/api/friends/add', {
      method: 'POST',
      body: JSON.stringify({ userCode }),
    }),

  createChallenge: (payload: {
    toUserId: string;
    gameType: ChallengeGameType;
    state: Record<string, unknown>;
    turnUserId?: string;
    status?: 'active' | 'completed';
    winnerUserId?: string | null;
  }) =>
    request<{ challenge: FriendChallenge }>('/api/challenges', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitChallengeMove: (
    challengeId: string,
    payload: {
      state: Record<string, unknown>;
      turnUserId: string;
      status: 'active' | 'completed';
      winnerUserId: string | null;
    }
  ) =>
    request<{ challenge: FriendChallenge }>(`/api/challenges/${challengeId}/move`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createGroup: (name: string) =>
    request<{ group: TribeGroup; user: UserProfile }>('/api/groups', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  joinGroup: (code: string) =>
    request<{ group: TribeGroup; user: UserProfile }>('/api/groups/join', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  leaveGroup: () =>
    request<{ user: UserProfile }>('/api/groups/leave', {
      method: 'POST',
    }),

  getGroupLeaderboard: (groupId: string) =>
    request<{ group: TribeGroup; members: GroupLeaderboardMember[] }>(
      `/api/groups/${groupId}/leaderboard`
    ),
};
