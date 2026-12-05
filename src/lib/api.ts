import type {
  AccountStatus,
  ActivityRecord,
  BaccaratDealResult,
  BlackjackSession,
  CasinoSettings,
  CasinoTable,
  DiceRollResult,
  GameSlug,
  InterviewAnswerOption,
  InterviewDifficulty,
  InterviewQuestion,
  InterviewRecord,
  LeaderboardEntry,
  PlayerProfile,
  RawFeedbackRecord,
  RouletteSpinResult,
  SystemStatus,
  TableStatus,
  TimeEra,
} from '../types/casino.ts';

const TOKEN_STORAGE_KEY = 'bsh_session_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage failures
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const casinoApi = {
  getSystemStatus() {
    return request<SystemStatus>('/api/system/status');
  },
  register(name: string, email: string, password: string) {
    return request<{ token: string; player: PlayerProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },
  login(email: string, password: string) {
    return request<{ token: string; player: PlayerProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  demoLogin(mode: 'player' | 'admin') {
    return request<{ token: string; player: PlayerProfile }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    });
  },
  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },
  me() {
    return request<{ player: PlayerProfile; activity: ActivityRecord[] }>('/api/auth/me');
  },
  updateProfile(name: string, houseTitle: string) {
    return request<{ player: PlayerProfile }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name, houseTitle }),
    });
  },
  getTables() {
    return request<{ tables: CasinoTable[]; settings: CasinoSettings }>('/api/tables');
  },
  joinTable(tableId: string) {
    return request<{ table: CasinoTable; tables: CasinoTable[] }>(`/api/tables/${tableId}/join`, {
      method: 'POST',
    });
  },
  leaveTable(tableId: string) {
    return request<{ table: CasinoTable; tables: CasinoTable[] }>(`/api/tables/${tableId}/leave`, {
      method: 'POST',
    });
  },
  getLeaderboard() {
    return request<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard');
  },
  getActivity() {
    return request<{ activity: ActivityRecord[] }>('/api/activity');
  },
  claimBonus() {
    return request<{ player: PlayerProfile }>('/api/chips/claim-bonus', {
      method: 'POST',
    });
  },
  getInterviewQuestions() {
    return request<{ questions: InterviewQuestion[] }>('/api/interview/questions');
  },
  getInterviewRecords() {
    return request<{ records: InterviewRecord[] }>('/api/interview/records');
  },
  saveInterviewRecord(payload: {
    outcome: 'hired' | 'fired';
    difficulty: InterviewDifficulty;
    finalConfidence: number;
    finalPatience: number;
    era: TimeEra;
    usedCounterMove: boolean;
    maxWittyStreak: number;
  }) {
    return request<{ record: InterviewRecord }>('/api/interview/records', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getFeedback() {
    return request<{ records: RawFeedbackRecord[] }>('/api/feedback');
  },
  submitFeedback(authorName: string, raw: string) {
    return request<{ record: RawFeedbackRecord; records: RawFeedbackRecord[] }>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ authorName, raw }),
    });
  },
  resetFeedback() {
    return request<{ records: RawFeedbackRecord[] }>('/api/feedback/reset', {
      method: 'POST',
    });
  },
  submitVipReservation(payload: {
    guestAlias: string;
    email: string;
    phone: string;
    startingChips: string;
    visitDate: string;
  }) {
    return request<{
      passCode: string;
      reservation: {
        guestAlias: string;
        email: string;
        phone: string;
        startingChips: number;
        visitDate: string;
      };
      compliment: string;
    }>('/api/vip-reservation', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  startBlackjack(tableId: string, bet: number) {
    return request<{ session: BlackjackSession }>('/api/games/blackjack/start', {
      method: 'POST',
      body: JSON.stringify({ tableId, bet }),
    });
  },
  actBlackjack(sessionId: string, action: 'hit' | 'stand' | 'double') {
    return request<{ session: BlackjackSession }>('/api/games/blackjack/action', {
      method: 'POST',
      body: JSON.stringify({ sessionId, action }),
    });
  },
  spinRoulette(betType: string, betAmount: number, betTarget?: number) {
    return request<{ result: RouletteSpinResult }>('/api/games/roulette/spin', {
      method: 'POST',
      body: JSON.stringify({ betType, betAmount, betTarget }),
    });
  },
  dealBaccarat(betSide: 'player' | 'banker' | 'tie', betAmount: number) {
    return request<{ result: BaccaratDealResult }>('/api/games/baccarat/deal', {
      method: 'POST',
      body: JSON.stringify({ betSide, betAmount }),
    });
  },
  rollDice(prediction: 'under7' | 'over7' | 'lucky7' | 'doubles', betAmount: number) {
    return request<{ result: DiceRollResult }>('/api/games/dice/roll', {
      method: 'POST',
      body: JSON.stringify({ prediction, betAmount }),
    });
  },
  adminOverview() {
    return request<{
      players: PlayerProfile[];
      tables: CasinoTable[];
      activities: ActivityRecord[];
      settings: CasinoSettings;
      interviewQuestions: InterviewQuestion[];
      interviewRecords: InterviewRecord[];
      totalChips: number;
    }>('/api/admin/overview');
  },
  adminUpdateSettings(startingChips: number) {
    return request<{ settings: CasinoSettings }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify({ startingChips }),
    });
  },
  adminAdjustChips(playerId: string, amount: number, reason: string) {
    return request<{ player: PlayerProfile }>(`/api/admin/players/${playerId}/chips`, {
      method: 'POST',
      body: JSON.stringify({ amount, reason }),
    });
  },
  adminSetPlayerStatus(playerId: string, status: AccountStatus) {
    return request<{ player: PlayerProfile }>(`/api/admin/players/${playerId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  adminCreateTable(payload: {
    code: string;
    name: string;
    game: GameSlug;
    minBet: number;
    maxBet: number;
    maxPlayers: number;
    dealerName: string;
  }) {
    return request<{ table: CasinoTable }>('/api/admin/tables', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  adminUpdateTable(
    tableId: string,
    updates: { status?: TableStatus; maxPlayers?: number; resetSeats?: boolean },
  ) {
    return request<{ table: CasinoTable }>(`/api/admin/tables/${tableId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },
  adminCreateInterviewQuestion(payload: {
    prompt: string;
    difficulty: InterviewDifficulty;
    answers: Omit<InterviewAnswerOption, 'id'>[];
  }) {
    return request<{ question: InterviewQuestion }>('/api/admin/interview/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  adminDeleteInterviewQuestion(questionId: string) {
    return request<{ ok: boolean }>(`/api/admin/interview/questions/${questionId}`, {
      method: 'DELETE',
    });
  },
};
