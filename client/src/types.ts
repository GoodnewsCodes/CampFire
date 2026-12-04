export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface UserProfile {
  id: string;
  userCode?: string;
  email: string;
  name: string;
  avatarUrl?: string;
  nickname: string;
  groupId: string | null;
  difficulty?: DifficultyLevel;
  currentStreak: number;
  longestStreak: number;
  lastPlayedDate: string | null;
  totalPoints: number;
  gamesPlayed: number;
}

export interface FriendSummary {
  id: string;
  nickname: string;
  avatarUrl?: string;
  currentStreak: number;
  totalPoints: number;
  online: boolean;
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
  winnerUserId: string | null;
  state: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface DirectMessage {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromNickname: string;
  text: string;
  createdAt: string;
}

export interface TribeGroup {
  id: string;
  name: string;
  code: string;
  createdBy: string;
}

export interface GroupLeaderboardMember {
  id: string;
  nickname: string;
  avatarUrl?: string;
  currentStreak: number;
  longestStreak: number;
  totalPoints: number;
  gamesPlayed: number;
  playedToday: boolean;
}

export type GameType = 'trivia' | 'riddles' | 'who_said_it' | 'emoji_pictionary' | 'skribbl';
export type PowerUpType = 'fifty_fifty' | 'double_points' | 'time_freeze';

export interface RoomPlayer {
  userId: string;
  nickname: string;
  avatarUrl?: string;
  score: number;
  inGameStreak: number;
  bestInGameStreak: number;
  powerUps: Record<PowerUpType, boolean>;
  answeredThisRound: boolean;
  lastRoundPoints: number;
  lastRoundCorrect: boolean;
}

export interface RoomState {
  code: string;
  hostUserId: string;
  gameType: GameType;
  roundCount: number;
  difficulty: DifficultyLevel;
  phase: 'lobby' | 'playing' | 'reveal' | 'finished';
  currentRound: number;
  players: RoomPlayer[];
}

export interface TriviaQuestionPayload {
  round: number;
  totalRounds: number;
  category: string;
  question: string;
  options: [string, string, string, string];
  durationMs: number;
}

export interface TriviaRevealPayload {
  correctIndex: number;
  reference: string;
  funFact: string;
  players: RoomPlayer[];
}

export interface RiddleQuestionPayload {
  round: number;
  totalRounds: number;
  category: string;
  clues: string[];
  cluesRevealed: number;
  totalClues?: number;
  durationMs: number;
}

export interface RiddleRevealPayload {
  answer: string;
  reference: string;
  revealNote: string;
  players: RoomPlayer[];
}

export interface PromptQuestionPayload {
  round: number;
  totalRounds: number;
  gameType: 'who_said_it' | 'emoji_pictionary';
  promptTitle: string;
  content: string;
  subPrompt: string;
  durationMs: number;
}

export interface PromptRevealPayload {
  answer: string;
  reference: string;
  revealNote?: string;
  players: RoomPlayer[];
}

export interface SkribblStatePayload {
  round: number;
  totalRounds: number;
  phase: 'choosing' | 'drawing';
  drawerId: string;
  drawerNickname: string;
  maskedWord: string;
  category: string;
  durationMs: number;
}

export interface SkribblWordChoice {
  word: string;
  category: string;
  reference: string;
}

export interface SkribblStrokeSegment {
  strokeId: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  size: number;
}

export interface SkribblChatMessage {
  id: string;
  nickname: string;
  text: string;
  type: 'guess' | 'correct' | 'close';
}

export interface SkribblRevealPayload {
  word: string;
  reference: string;
  players: RoomPlayer[];
}
