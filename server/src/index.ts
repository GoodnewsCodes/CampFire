import './env.js';
import express, { NextFunction, Request, Response } from 'express';
import http from 'node:http';
import cors from 'cors';
import { Server } from 'socket.io';
import { firebaseAuth } from './firebaseAdmin.js';
import {
  addFriendByUserCode,
  ChallengeGameType,
  createChallenge,
  createGroup,
  DifficultyLevel,
  ensureUserCode,
  findOrCreateFirebaseUser,
  getChallengesForUser,
  getFriendsWithStatus,
  getGroupWithLeaderboard,
  getUserById,
  joinGroupByCode,
  leaveGroup,
  updateChallenge,
  updateUserAvatar,
  updateUserDifficulty,
  updateUserNickname,
} from './db.js';
import { generateFaithNicknameBatch } from './nicknames.js';
import { isUserOnline, registerGameHandlers } from './gameManager.js';

const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email: string;
    name: string;
    picture?: string;
  };
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = await firebaseAuth.verifyIdToken(token, true);
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email ?? '',
      name: decoded.name ?? decoded.email?.split('@')[0] ?? 'Player',
      picture: decoded.picture,
    };
    next();
  } catch (err) {
    console.error('Token verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired Firebase ID token' });
  }
}

const app = express();
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());

// Lightweight unauthenticated health checks for Render and waking the server
app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'CampFire API', status: 'awake' });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'awake' });
});

// Exchange verified Firebase ID token for Firestore user profile
app.post('/api/auth/session', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { uid, email, name } = req.authUser!;
    const result = await findOrCreateFirebaseUser({
      uid,
      email,
      name,
    });
    res.json(result);
  } catch (err) {
    console.error('Session error:', err);
    res.status(500).json({ error: 'Failed to load user session' });
  }
});

app.get('/api/nicknames/suggest', requireAuth, (_req, res) => {
  res.json({ suggestions: generateFaithNicknameBatch(4) });
});

app.get('/api/users/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await getUserById(req.authUser!.uid);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});

app.post('/api/users/me/user-code', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await ensureUserCode(req.authUser!.uid);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});

app.post('/api/users/me/nickname', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { nickname } = req.body as { nickname?: string };
  if (!nickname || !nickname.trim()) {
    res.status(400).json({ error: 'Nickname is required' });
    return;
  }
  const user = await updateUserNickname(req.authUser!.uid, nickname);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});

app.post('/api/users/me/avatar', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { avatarUrl } = req.body as { avatarUrl?: string };
  if (!avatarUrl || !avatarUrl.trim()) {
    res.status(400).json({ error: 'Avatar URL is required' });
    return;
  }
  const user = await updateUserAvatar(req.authUser!.uid, avatarUrl);
  if (!user) {
    res.status(400).json({ error: 'Invalid avatar URL or user not found' });
    return;
  }
  res.json({ user });
});

app.post('/api/groups', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { name } = req.body as { name?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: 'Group name is required' });
    return;
  }
  const result = await createGroup(req.authUser!.uid, name);
  if (!result) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json(result);
});

app.post('/api/groups/join', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { code } = req.body as { code?: string };
  if (!code?.trim()) {
    res.status(400).json({ error: 'Group code is required' });
    return;
  }
  const result = await joinGroupByCode(req.authUser!.uid, code);
  if (!result) {
    res.status(404).json({ error: 'Group code not found' });
    return;
  }
  res.json(result);
});

app.post('/api/groups/leave', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await leaveGroup(req.authUser!.uid);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});

app.get('/api/groups/:groupId/leaderboard', requireAuth, async (req: AuthenticatedRequest, res) => {
  const groupId = String(req.params.groupId);
  const currentUser = await getUserById(req.authUser!.uid);
  if (!currentUser || currentUser.groupId !== groupId) {
    res.status(403).json({ error: 'You do not have access to this group leaderboard' });
    return;
  }

  const data = await getGroupWithLeaderboard(groupId);
  if (!data) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  res.json(data);
});

app.post('/api/users/me/difficulty', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { difficulty } = req.body as { difficulty?: DifficultyLevel };
  if (!difficulty) {
    res.status(400).json({ error: 'Difficulty is required' });
    return;
  }
  const user = await updateUserDifficulty(req.authUser!.uid, difficulty);
  if (!user) {
    res.status(400).json({ error: 'Invalid difficulty or user not found' });
    return;
  }
  res.json({ user });
});

app.get('/api/friends', requireAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser!.uid;
  const [friends, challenges] = await Promise.all([
    getFriendsWithStatus(uid, isUserOnline),
    getChallengesForUser(uid),
  ]);
  res.json({ friends, challenges });
});

app.post('/api/friends/add', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { userCode } = req.body as { userCode?: string };
  if (!userCode?.trim()) {
    res.status(400).json({ error: 'User ID is required' });
    return;
  }
  const result = await addFriendByUserCode(req.authUser!.uid, userCode);
  if (!result.ok) {
    res.status(404).json({ error: result.error });
    return;
  }
  const friends = await getFriendsWithStatus(req.authUser!.uid, isUserOnline);
  res.json({ friends });
});

app.post('/api/challenges', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { toUserId, gameType, state, turnUserId, status, winnerUserId } = req.body as {
    toUserId?: string;
    gameType?: ChallengeGameType;
    state?: Record<string, unknown>;
    turnUserId?: string;
    status?: 'active' | 'completed';
    winnerUserId?: string | null;
  };
  if (!toUserId || !gameType || !state) {
    res.status(400).json({ error: 'Missing challenge payload' });
    return;
  }
  const challenge = await createChallenge({
    gameType,
    fromUserId: req.authUser!.uid,
    toUserId,
    state,
    turnUserId,
    status,
    winnerUserId,
  });
  if (!challenge) {
    res.status(404).json({ error: 'Friend not found' });
    return;
  }
  io.to(`user:${challenge.toUserId}`).emit('challenge:update', challenge);
  io.to(`user:${challenge.fromUserId}`).emit('challenge:update', challenge);
  res.json({ challenge });
});

app.post('/api/challenges/:id/move', requireAuth, async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id);
  const { state, turnUserId, status, winnerUserId } = req.body as {
    state?: Record<string, unknown>;
    turnUserId?: string;
    status?: 'active' | 'completed';
    winnerUserId?: string | null;
  };
  if (!state || !turnUserId || !status) {
    res.status(400).json({ error: 'Missing move payload' });
    return;
  }
  const challenge = await updateChallenge(id, req.authUser!.uid, {
    state,
    turnUserId,
    status,
    winnerUserId: winnerUserId ?? null,
  });
  if (!challenge) {
    res.status(404).json({ error: 'Challenge not found' });
    return;
  }
  io.to(`user:${challenge.toUserId}`).emit('challenge:update', challenge);
  io.to(`user:${challenge.fromUserId}`).emit('challenge:update', challenge);
  res.json({ challenge });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    credentials: true,
  },
});

// Verify Firebase ID token on every Socket.IO connection
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token as string | undefined;
  if (!token) {
    next(new Error('Unauthorized: Missing Firebase ID token'));
    return;
  }
  try {
    const decoded = await firebaseAuth.verifyIdToken(token, true);
    socket.data.userId = decoded.uid;
    next();
  } catch {
    next(new Error('Unauthorized: Invalid Firebase ID token'));
  }
});

registerGameHandlers(io);

server.listen(PORT, () => {
  console.log(`Truth Tribe server listening on http://localhost:${PORT}`);
});
