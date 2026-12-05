export type GameSlug = 'blackjack' | 'roulette' | 'baccarat' | 'dice';

export type AccountRole = 'player' | 'admin';
export type AccountStatus = 'active' | 'vip' | 'suspended';

export type TimeEra = 'now' | '1999' | '2010' | '2077';

export interface PlayerProfile {
  id: string;
  playerCode: string;
  name: string;
  email: string;
  role: AccountRole;
  status: AccountStatus;
  chips: number;
  wins: number;
  gamesPlayed: number;
  biggestWin: number;
  houseTitle: string;
  joinedAt: string;
}

export type TableStatus = 'open' | 'occupied' | 'maintenance';

export interface CasinoTable {
  id: string;
  code: string;
  name: string;
  game: GameSlug;
  minBet: number;
  maxBet: number;
  currentPlayers: number;
  maxPlayers: number;
  status: TableStatus;
  dealerName: string;
  occupantIds: string[];
}

export interface ActivityRecord {
  id: string;
  playerId: string;
  playerName: string;
  game: GameSlug | 'treasury';
  tableName: string;
  wager: number;
  delta: number;
  balanceAfter: number;
  outcome: 'win' | 'loss' | 'push' | 'credit';
  summary: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  playerCode: string;
  name: string;
  houseTitle: string;
  chips: number;
  wins: number;
  gamesPlayed: number;
  winRate: number;
  status: AccountStatus;
}

export interface PlayingCard {
  suit: 'spades' | 'hearts' | 'diamonds' | 'clubs';
  rank: string;
  value: number;
  hidden?: boolean;
}

export interface BlackjackSession {
  sessionId: string;
  tableId: string;
  bet: number;
  playerHand: PlayingCard[];
  dealerHand: PlayingCard[];
  playerTotal: number;
  dealerTotal: number;
  status: 'playing' | 'won' | 'lost' | 'push' | 'blackjack';
  payout: number;
  message: string;
  chips: number;
}

export interface RouletteSpinResult {
  number: number;
  color: 'red' | 'black' | 'green';
  betType: string;
  betTarget?: number;
  betAmount: number;
  won: boolean;
  payout: number;
  netDelta: number;
  chips: number;
  message: string;
}

export interface BaccaratDealResult {
  betSide: 'player' | 'banker' | 'tie';
  betAmount: number;
  playerHand: PlayingCard[];
  bankerHand: PlayingCard[];
  playerScore: number;
  bankerScore: number;
  winner: 'player' | 'banker' | 'tie';
  won: boolean;
  payout: number;
  netDelta: number;
  chips: number;
  message: string;
}

export interface DiceRollResult {
  dieOne: number;
  dieTwo: number;
  total: number;
  prediction: 'under7' | 'over7' | 'lucky7' | 'doubles';
  betAmount: number;
  won: boolean;
  multiplier: number;
  payout: number;
  netDelta: number;
  chips: number;
  message: string;
}

export type AnswerTier = 'witty' | 'safe' | 'cringe';
export type InterviewDifficulty = 'easy' | 'normal' | 'hard';

export interface InterviewAnswerOption {
  id: string;
  text: string;
  tier: AnswerTier;
  reaction: string;
}

export interface InterviewQuestion {
  id: string;
  prompt: string;
  difficulty: InterviewDifficulty;
  answers: InterviewAnswerOption[];
}

export interface InterviewRecord {
  id: string;
  playerId: string;
  playerName: string;
  outcome: 'hired' | 'fired';
  difficulty: InterviewDifficulty;
  finalConfidence: number;
  finalPatience: number;
  era: TimeEra;
  usedCounterMove: boolean;
  maxWittyStreak: number;
  createdAt: string;
}

export interface CasinoSettings {
  startingChips: number;
}

export interface SystemStatus {
  backendMode: 'supabase' | 'express-local';
  supabaseConfigured: boolean;
  realtimeTransport: 'supabase-realtime' | 'server-sent-events';
}

export type FeedbackMood = 'happy' | 'neutral' | 'sad';

export interface RawFeedbackRecord {
  id: string;
  authorName: string;
  raw: string; // "rating;timestamp;photo;comment"
}

export interface DecodedFeedbackRecord {
  id: string;
  authorName: string;
  romanRating: 'I' | 'II' | 'III' | 'IV' | 'V';
  rating: number;
  timestamp: number;
  istDate: string;
  photoUrl: string | null;
  comment: string;
  wasReversed: boolean;
  mascotReaction: string;
}

export interface FeedbackSummary {
  averageRating: number;
  totalReviews: number;
  mood: FeedbackMood;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

