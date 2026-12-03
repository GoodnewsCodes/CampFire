import crypto from 'node:crypto';
import { firestore } from './firebaseAdmin.js';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type SeenQuestionGameKey =
  | 'trivia'
  | 'riddles'
  | 'who_said_it'
  | 'emoji_pictionary'
  | 'skribbl';

export interface UserProfile {
  id: string; // Firebase Auth UID
  userCode?: string;
  email: string;
  name: string;
  avatarUrl?: string;
  nickname: string;
  groupId: string | null;
  difficulty?: DifficultyLevel;
  friendIds?: string[];
  seenQuestions?: Partial<Record<SeenQuestionGameKey, string[]>>;
  currentStreak: number;
  longestStreak: number;
  lastPlayedDate: string | null; // YYYY-MM-DD (UTC)
  totalPoints: number;
  gamesPlayed: number;
  createdAt: string;
}

export interface TribeGroup {
  id: string;
  name: string;
  code: string; // 6-char unique invite code
  createdBy: string;
  createdAt: string;
}

export type ChallengeGameType = 'trivia_blitz' | 'tic_tac_toe' | 'word_duel';

export interface FriendChallenge {
  id: string;
  gameType: ChallengeGameType;
  fromUserId: string;
  fromNickname: string;
  toUserId: string;
  toNickname: string;
  turnUserId: string;
  status: 'active' | 'completed';
  winnerUserId: string | null; // null when draw or active
  state: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

const usersCol = () => firestore.collection('users');
const groupsCol = () => firestore.collection('groups');
const challengesCol = () => firestore.collection('challenges');

export function getUtcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function getYesterdayUtcString(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return getUtcDateString(d);
}

const VALID_GAME_AVATARS = new Set([
  '/avatars/lion-of-judah.webp',
  '/avatars/peace-dove.webp',
  '/avatars/shepherd-lamb.webp',
  '/avatars/soaring-eagle.webp',
  '/avatars/ichthys-fish.webp',
  '/avatars/living-flame.webp',
  '/avatars/shield-of-faith.webp',
  '/avatars/crown-of-glory.svg',
  '/avatars/scroll-of-truth.svg',
  '/avatars/lighthouse-hope.svg',
]);

const DEFAULT_GAME_AVATAR = '/avatars/lion-of-judah.webp';

function normalizeGameAvatarUrl(avatarUrl: string): string | null {
  const clean = avatarUrl.trim();
  if (VALID_GAME_AVATARS.has(clean)) return clean;
  const match = clean.match(/(\/avatars\/[^/?#]+)$/);
  if (match && VALID_GAME_AVATARS.has(match[1])) {
    return match[1];
  }
  return null;
}
const USER_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

async function generateUniqueUserCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += USER_CODE_CHARS[Math.floor(Math.random() * USER_CODE_CHARS.length)];
    }
    const existing = await usersCol().where('userCode', '==', code).limit(1).get();
    if (existing.empty) return code;
  }
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

export async function ensureUserCode(userId: string): Promise<UserProfile | null> {
  const ref = usersCol().doc(userId);
  const snap = await ref.get();
  if (!snap.exists) return null;

  const existing = snap.data() as UserProfile;
  if (existing.userCode) return existing;

  const userCode = await generateUniqueUserCode();
  await ref.update({ userCode });
  return { ...existing, userCode };
}

export async function findOrCreateFirebaseUser(params: {
  uid: string;
  email: string;
  name: string;
}): Promise<{ user: UserProfile; isNew: boolean }> {
  const ref = usersCol().doc(params.uid);
  const snap = await ref.get();

  if (snap.exists) {
    const existing = snap.data() as UserProfile;
    const updates: Partial<UserProfile> = {
      name: params.name,
      email: params.email,
    };
    if (!existing.avatarUrl || !VALID_GAME_AVATARS.has(existing.avatarUrl)) {
      updates.avatarUrl = DEFAULT_GAME_AVATAR;
    }
    await ref.update(updates);
    return { user: { ...existing, ...updates }, isNew: false };
  }

  const userCode = await generateUniqueUserCode();
  const user: UserProfile = {
    id: params.uid,
    userCode,
    email: params.email,
    name: params.name,
    avatarUrl: DEFAULT_GAME_AVATAR,
    nickname: '',
    groupId: null,
    difficulty: 'medium',
    friendIds: [],
    currentStreak: 0,
    longestStreak: 0,
    lastPlayedDate: null,
    totalPoints: 0,
    gamesPlayed: 0,
    createdAt: new Date().toISOString(),
  };

  await ref.set(user);
  return { user, isNew: true };
}

export async function getUserById(userId: string): Promise<UserProfile | null> {
  const snap = await usersCol().doc(userId).get();
  return snap.exists ? (snap.data() as UserProfile) : null;
}

export async function updateUserNickname(
  userId: string,
  nickname: string
): Promise<UserProfile | null> {
  const clean = nickname.trim().replace(/\s+/g, ' ').slice(0, 24);
  if (!clean) return null;

  const ref = usersCol().doc(userId);
  const snap = await ref.get();
  if (!snap.exists) return null;

  await ref.update({ nickname: clean });
  return { ...(snap.data() as UserProfile), nickname: clean };
}

export async function updateUserAvatar(
  userId: string,
  avatarUrl: string
): Promise<UserProfile | null> {
  const clean = normalizeGameAvatarUrl(avatarUrl);
  if (!clean) {
    return null;
  }

  const ref = usersCol().doc(userId);
  const snap = await ref.get();
  if (!snap.exists) return null;

  await ref.update({ avatarUrl: clean });
  return { ...(snap.data() as UserProfile), avatarUrl: clean };
}

export async function updateUserDifficulty(
  userId: string,
  difficulty: DifficultyLevel
): Promise<UserProfile | null> {
  if (difficulty !== 'easy' && difficulty !== 'medium' && difficulty !== 'hard') {
    return null;
  }
  const ref = usersCol().doc(userId);
  const snap = await ref.get();
  if (!snap.exists) return null;

  await ref.update({ difficulty });
  return { ...(snap.data() as UserProfile), difficulty };
}

async function generateUniqueGroupCode(): Promise<string> {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 10; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    const existing = await groupsCol().where('code', '==', code).limit(1).get();
    if (existing.empty) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

export async function createGroup(
  userId: string,
  groupName: string
): Promise<{ group: TribeGroup; user: UserProfile } | null> {
  const cleanName = groupName.trim().slice(0, 32);
  if (!cleanName) return null;

  const userRef = usersCol().doc(userId);
  const userSnap = await userRef.get();
  if (!userSnap.exists) return null;

  const code = await generateUniqueGroupCode();
  const groupRef = groupsCol().doc();
  const group: TribeGroup = {
    id: groupRef.id,
    name: cleanName,
    code,
    createdBy: userId,
    createdAt: new Date().toISOString(),
  };

  const batch = firestore.batch();
  batch.set(groupRef, group);
  batch.update(userRef, { groupId: group.id });
  await batch.commit();

  const updatedUser = { ...(userSnap.data() as UserProfile), groupId: group.id };
  return { group, user: updatedUser };
}

export async function joinGroupByCode(
  userId: string,
  code: string
): Promise<{ group: TribeGroup; user: UserProfile } | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const userRef = usersCol().doc(userId);
  const userSnap = await userRef.get();
  if (!userSnap.exists) return null;

  const groupQuery = await groupsCol().where('code', '==', normalized).limit(1).get();
  if (groupQuery.empty) return null;

  const group = groupQuery.docs[0].data() as TribeGroup;
  await userRef.update({ groupId: group.id });

  const updatedUser = { ...(userSnap.data() as UserProfile), groupId: group.id };
  return { group, user: updatedUser };
}

export async function leaveGroup(userId: string): Promise<UserProfile | null> {
  const userRef = usersCol().doc(userId);
  const snap = await userRef.get();
  if (!snap.exists) return null;

  await userRef.update({ groupId: null });
  return { ...(snap.data() as UserProfile), groupId: null };
}

export async function getGroupWithLeaderboard(groupId: string): Promise<{
  group: TribeGroup;
  members: Array<{
    id: string;
    nickname: string;
    avatarUrl?: string;
    currentStreak: number;
    longestStreak: number;
    totalPoints: number;
    gamesPlayed: number;
    playedToday: boolean;
  }>;
} | null> {
  const groupSnap = await groupsCol().doc(groupId).get();
  if (!groupSnap.exists) return null;
  const group = groupSnap.data() as TribeGroup;

  const membersSnap = await usersCol().where('groupId', '==', groupId).get();
  const today = getUtcDateString();
  const yesterday = getYesterdayUtcString();

  const members = membersSnap.docs
    .map((doc) => doc.data() as UserProfile)
    .map((u) => {
      const isStreakAlive = u.lastPlayedDate === today || u.lastPlayedDate === yesterday;
      const effectiveStreak = isStreakAlive ? u.currentStreak : 0;
      return {
        id: u.id,
        nickname: u.nickname || u.name,
        avatarUrl: u.avatarUrl,
        currentStreak: effectiveStreak,
        longestStreak: u.longestStreak,
        totalPoints: u.totalPoints,
        gamesPlayed: u.gamesPlayed,
        playedToday: u.lastPlayedDate === today,
      };
    })
    .sort((a, b) => {
      if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
      if (b.longestStreak !== a.longestStreak) return b.longestStreak - a.longestStreak;
      return b.totalPoints - a.totalPoints;
    });

  return { group, members };
}

export async function recordGameCompletion(
  userId: string,
  earnedPoints: number
): Promise<UserProfile | null> {
  const userRef = usersCol().doc(userId);
  const today = getUtcDateString();
  const yesterday = getYesterdayUtcString();

  return firestore.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) return null;

    const user = snap.data() as UserProfile;
    let currentStreak = user.currentStreak;

    if (user.lastPlayedDate === today) {
      // Already counted today
    } else if (user.lastPlayedDate === yesterday) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }

    const longestStreak = Math.max(user.longestStreak, currentStreak);
    const totalPoints = user.totalPoints + Math.max(0, Math.round(earnedPoints));
    const gamesPlayed = user.gamesPlayed + 1;

    tx.update(userRef, {
      currentStreak,
      longestStreak,
      lastPlayedDate: today,
      totalPoints,
      gamesPlayed,
    });

    return {
      ...user,
      currentStreak,
      longestStreak,
      lastPlayedDate: today,
      totalPoints,
      gamesPlayed,
    };
  });
}

export async function getSeenQuestionsForUsers(
  userIds: string[],
  gameType: SeenQuestionGameKey
): Promise<Map<string, Set<string>>> {
  const result = new Map<string, Set<string>>();
  if (userIds.length === 0) return result;

  const snaps = await Promise.all(userIds.map((uid) => usersCol().doc(uid).get()));
  snaps.forEach((snap, idx) => {
    const uid = userIds[idx];
    if (!snap.exists) {
      result.set(uid, new Set());
      return;
    }
    const data = snap.data() as UserProfile;
    const list = data.seenQuestions?.[gameType] ?? [];
    result.set(uid, new Set(list));
  });

  return result;
}

export async function markQuestionsSeen(
  userIds: string[],
  gameType: SeenQuestionGameKey,
  questionIds: string[],
  totalPoolSize?: number
): Promise<void> {
  if (userIds.length === 0 || questionIds.length === 0) return;

  await Promise.all(
    userIds.map(async (uid) => {
      const userRef = usersCol().doc(uid);
      try {
        await firestore.runTransaction(async (tx) => {
          const snap = await tx.get(userRef);
          if (!snap.exists) return;

          const user = snap.data() as UserProfile;
          const existing = user.seenQuestions?.[gameType] ?? [];
          const merged = new Set(existing);
          for (const id of questionIds) {
            merged.add(id);
          }

          // Only reset the cycle once the entire pool has been exhausted
          const nextList =
            totalPoolSize && merged.size >= totalPoolSize
              ? Array.from(new Set(questionIds))
              : Array.from(merged);

          tx.update(userRef, {
            [`seenQuestions.${gameType}`]: nextList,
          });
        });
      } catch (err) {
        console.error(`Failed to mark seen questions for user ${uid}:`, err);
      }
    })
  );
}

export async function addFriendByUserCode(
  userId: string,
  targetCode: string
): Promise<{ ok: true; friend: UserProfile } | { ok: false; error: string }> {
  const clean = targetCode.trim().toUpperCase();
  if (!clean) return { ok: false, error: 'Enter a User ID to add.' };

  const meSnap = await usersCol().doc(userId).get();
  if (!meSnap.exists) return { ok: false, error: 'User not found.' };
  const me = meSnap.data() as UserProfile;

  if (me.userCode && me.userCode.toUpperCase() === clean) {
    return { ok: false, error: 'You cannot add yourself as a friend.' };
  }

  const targetSnap = await usersCol().where('userCode', '==', clean).limit(1).get();
  const targetDoc = targetSnap.docs.find((d) => d.id !== userId);

  if (!targetDoc) {
    return { ok: false, error: `No player found with User ID "${targetCode.trim()}".` };
  }

  const target = targetDoc.data() as UserProfile;
  const myFriends = Array.from(new Set([...(me.friendIds ?? []), target.id]));
  const theirFriends = Array.from(new Set([...(target.friendIds ?? []), userId]));

  await Promise.all([
    usersCol().doc(userId).update({ friendIds: myFriends }),
    usersCol().doc(target.id).update({ friendIds: theirFriends }),
  ]);

  return { ok: true, friend: target };
}

export async function getFriendsWithStatus(
  userId: string,
  isOnline: (uid: string) => boolean
) {
  const meSnap = await usersCol().doc(userId).get();
  if (!meSnap.exists) return [];
  const me = meSnap.data() as UserProfile;

  // Combine explicit friends and same-tribe members so users can also challenge tribe mates
  const candidateIds = new Set<string>(me.friendIds ?? []);
  if (me.groupId) {
    const groupSnap = await usersCol().where('groupId', '==', me.groupId).get();
    for (const doc of groupSnap.docs) {
      if (doc.id !== userId) candidateIds.add(doc.id);
    }
  }

  if (candidateIds.size === 0) return [];

  const docs = await Promise.all(Array.from(candidateIds).map((id) => usersCol().doc(id).get()));
  return docs
    .filter((d) => d.exists)
    .map((d) => {
      const u = d.data() as UserProfile;
      return {
        id: u.id,
        nickname: u.nickname || 'Player',
        avatarUrl: u.avatarUrl,
        currentStreak: u.currentStreak ?? 0,
        totalPoints: u.totalPoints ?? 0,
        online: isOnline(u.id),
      };
    })
    .sort((a, b) => Number(b.online) - Number(a.online) || b.totalPoints - a.totalPoints);
}

export async function createChallenge(params: {
  gameType: ChallengeGameType;
  fromUserId: string;
  toUserId: string;
  state: Record<string, unknown>;
  turnUserId?: string;
  status?: 'active' | 'completed';
  winnerUserId?: string | null;
}): Promise<FriendChallenge | null> {
  const [fromSnap, toSnap] = await Promise.all([
    usersCol().doc(params.fromUserId).get(),
    usersCol().doc(params.toUserId).get(),
  ]);
  if (!fromSnap.exists || !toSnap.exists) return null;

  const fromUser = fromSnap.data() as UserProfile;
  const toUser = toSnap.data() as UserProfile;
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  const challenge: FriendChallenge = {
    id,
    gameType: params.gameType,
    fromUserId: fromUser.id,
    fromNickname: fromUser.nickname || 'Player',
    toUserId: toUser.id,
    toNickname: toUser.nickname || 'Player',
    turnUserId: params.turnUserId ?? toUser.id,
    status: params.status ?? 'active',
    winnerUserId: params.winnerUserId ?? null,
    state: params.state,
    createdAt: now,
    updatedAt: now,
  };

  await challengesCol().doc(id).set(challenge);
  return challenge;
}

export async function getChallengesForUser(userId: string): Promise<FriendChallenge[]> {
  const [sentSnap, receivedSnap] = await Promise.all([
    challengesCol().where('fromUserId', '==', userId).get(),
    challengesCol().where('toUserId', '==', userId).get(),
  ]);

  const map = new Map<string, FriendChallenge>();
  for (const doc of [...sentSnap.docs, ...receivedSnap.docs]) {
    map.set(doc.id, doc.data() as FriendChallenge);
  }

  return Array.from(map.values())
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 25);
}

export async function updateChallenge(
  challengeId: string,
  userId: string,
  patch: {
    state: Record<string, unknown>;
    turnUserId: string;
    status: 'active' | 'completed';
    winnerUserId: string | null;
  }
): Promise<FriendChallenge | null> {
  const ref = challengesCol().doc(challengeId);
  const snap = await ref.get();
  if (!snap.exists) return null;

  const existing = snap.data() as FriendChallenge;
  if (existing.fromUserId !== userId && existing.toUserId !== userId) {
    return null;
  }

  const updated: FriendChallenge = {
    ...existing,
    state: patch.state,
    turnUserId: patch.turnUserId,
    status: patch.status,
    winnerUserId: patch.winnerUserId,
    updatedAt: new Date().toISOString(),
  };

  await ref.set(updated);
  return updated;
}
