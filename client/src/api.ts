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

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = await getIdToken();
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options?.headers ?? {}),
    },
  });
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
