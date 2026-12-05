import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_RAW_FEEDBACK_RECORDS } from '../src/lib/feedback.ts';
import type {
  AccountRole,
  AccountStatus,
  ActivityRecord,
  CasinoSettings,
  CasinoTable,
  GameSlug,
  InterviewAnswerOption,
  InterviewDifficulty,
  InterviewQuestion,
  InterviewRecord,
  LeaderboardEntry,
  PlayerProfile,
  RawFeedbackRecord,
  TableStatus,
} from '../src/types/casino.ts';

export interface StoredPlayer extends PlayerProfile {
  passwordHash: string;
  passwordSalt: string;
}

interface CasinoDatabase {
  players: StoredPlayer[];
  tables: CasinoTable[];
  activities: ActivityRecord[];
  settings: CasinoSettings;
  interviewQuestions: InterviewQuestion[];
  interviewRecords: InterviewRecord[];
  feedbackRecords: RawFeedbackRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'casino-db.json');
const TOKEN_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update('the-beashts-fest-casino-vault-key').digest('hex');

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(hash, 'hex'));
}

export function createAuthToken(playerId: string, role: AccountRole): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7;
  const payload = Buffer.from(JSON.stringify({ sub: playerId, role, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAuthToken(token: string): { sub: string; role: AccountRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) return null;
    return { sub: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

export function createDefaultInterviewQuestions(): InterviewQuestion[] {
  return [
    {
      id: 'iq_01',
      prompt: 'Why should Apex Syndicate hire you over a chrome-plated toaster?',
      difficulty: 'normal',
      answers: [
        {
          id: 'iq_01_w',
          text: 'Because a toaster only pops under pressure—I count cards while burning yours.',
          tier: 'witty',
          reaction: 'Tch. Sharp tongue. Watch it doesn’t slice your own confidence.',
        },
        {
          id: 'iq_01_s',
          text: 'I am a fast learner with strong teamwork and communication skills.',
          tier: 'safe',
          reaction: 'Did you copy that from a 2012 résumé template? Boring.',
        },
        {
          id: 'iq_01_c',
          text: 'Actually, I brought my own sourdough if the toaster gets the job.',
          tier: 'cringe',
          reaction: 'Security, escort this bakery enthusiast near the exit.',
        },
      ],
    },
    {
      id: 'iq_02',
      prompt: 'A VIP guest accuses our roulette wheel of favouring crimson. Your move?',
      difficulty: 'normal',
      answers: [
        {
          id: 'iq_02_w',
          text: 'Invite them to bet black—then charge them admission for the statistics lesson.',
          tier: 'witty',
          reaction: 'Ruthless. Almost ruthless enough for Apex Syndicate.',
        },
        {
          id: 'iq_02_s',
          text: 'Apologise politely and escalate the complaint to my shift supervisor.',
          tier: 'safe',
          reaction: 'Passing the buck already? My patience is thinning.',
        },
        {
          id: 'iq_02_c',
          text: 'Whisper that the wheel is haunted by my ex and offer a tarot reading.',
          tier: 'cringe',
          reaction: 'I am physically regretting scheduling this interview.',
        },
      ],
    },
    {
      id: 'iq_03',
      prompt: 'Explain a time you turned a disaster into pure profit.',
      difficulty: 'easy',
      answers: [
        {
          id: 'iq_03_w',
          text: 'Our server crashed mid-fest, so I charged guests 50 chips to bet on when it’d reboot.',
          tier: 'witty',
          reaction: 'Monetising downtime? Alright, you have my undivided annoyance.',
        },
        {
          id: 'iq_03_s',
          text: 'I stayed calm, documented the bug, and followed the standard checklist.',
          tier: 'safe',
          reaction: 'Competent. Sleep-inducingly competent.',
        },
        {
          id: 'iq_03_c',
          text: 'I unplugged the Wi-Fi so nobody could see my losing streak.',
          tier: 'cringe',
          reaction: 'That isn’t crisis management, that’s sabotage with extra steps.',
        },
      ],
    },
    {
      id: 'iq_04',
      prompt: 'How do you handle a player trying to bribe you with virtual chips?',
      difficulty: 'normal',
      answers: [
        {
          id: 'iq_04_w',
          text: 'Take the chips as a "table audit fee," then deal them a 16 against my Ace.',
          tier: 'witty',
          reaction: 'Cold-blooded compliance. You’re making me sweat.',
        },
        {
          id: 'iq_04_s',
          text: 'Firmly decline and remind them of the Fest Casino Night code of conduct.',
          tier: 'safe',
          reaction: 'Textbook. Let’s see if textbooks survive Friday night.',
        },
        {
          id: 'iq_04_c',
          text: 'Ask if they accept Dogecoin or expired cafeteria coupons instead.',
          tier: 'cringe',
          reaction: 'Please stop talking. My clipboard is losing respect for both of us.',
        },
      ],
    },
    {
      id: 'iq_05',
      prompt: 'The Beashts calls you "adequate." What does Apex Syndicate get instead?',
      difficulty: 'hard',
      answers: [
        {
          id: 'iq_05_w',
          text: 'Someone who treats "adequate" as an insult and turns every salon into a spotlight.',
          tier: 'witty',
          reaction: 'Bold claim. Let’s see if your composure backs it up.',
        },
        {
          id: 'iq_05_s',
          text: 'I show up on time, wear the badge, and never miss a shift.',
          tier: 'safe',
          reaction: 'Attendance is a baseline, not a personality.',
        },
        {
          id: 'iq_05_c',
          text: 'I can juggle three plastic chips while humming elevator jazz.',
          tier: 'cringe',
          reaction: 'Wrong kind of circus, candidate.',
        },
      ],
    },
    {
      id: 'iq_06',
      prompt: 'Final audit: if two players tie in Punto Banco, who owns the tension?',
      difficulty: 'normal',
      answers: [
        {
          id: 'iq_06_w',
          text: 'The house—because both players now think the next hand owes them double.',
          tier: 'witty',
          reaction: 'Psychologically accurate. Dangerous answer.',
        },
        {
          id: 'iq_06_s',
          text: 'Nobody wins or loses; Player and Banker stakes are pushed cleanly.',
          tier: 'safe',
          reaction: 'Correct rulebook answer. Zero charisma.',
        },
        {
          id: 'iq_06_c',
          text: 'Whoever screams "TIE!" loudest gets the dealer’s chair.',
          tier: 'cringe',
          reaction: 'No. Just no. Next question before I combust.',
        },
      ],
    },
    {
      id: 'iq_07',
      prompt: 'You catch someone inspecting the liquid glass shaders for hidden card tells.',
      difficulty: 'hard',
      answers: [
        {
          id: 'iq_07_w',
          text: 'Increase the displacement ripple—let them read optical caustics until sunrise.',
          tier: 'witty',
          reaction: 'Weaponising WebGL against card counters? Diabolical.',
        },
        {
          id: 'iq_07_s',
          text: 'Politely ask them to keep their hands away from the display.',
          tier: 'safe',
          reaction: 'Polite. The Syndicate rarely hires polite.',
        },
        {
          id: 'iq_07_c',
          text: 'Lick the glass to prove it isn’t real water.',
          tier: 'cringe',
          reaction: 'I am deducting points from humanity itself.',
        },
      ],
    },
    {
      id: 'iq_08',
      prompt: 'What is your biggest weakness under a ten-second shot clock?',
      difficulty: 'easy',
      answers: [
        {
          id: 'iq_08_w',
          text: 'I answer so fast interviewers usually run out of patience before I run out of nerve.',
          tier: 'witty',
          reaction: 'Was that a threat? Because it sounded suspiciously effective.',
        },
        {
          id: 'iq_08_s',
          text: 'Sometimes I double-check my work too carefully before submitting.',
          tier: 'safe',
          reaction: 'The oldest cliché in corporate history.',
        },
        {
          id: 'iq_08_c',
          text: 'Counting past seven without taking my shoes off.',
          tier: 'cringe',
          reaction: 'Keep your shoes on and lower your expectations.',
        },
      ],
    },
  ];
}

function createSeedDatabase(): CasinoDatabase {
  const now = Date.now();
  const makePlayer = (
    id: string,
    playerCode: string,
    name: string,
    email: string,
    password: string,
    role: AccountRole,
    status: AccountStatus,
    chips: number,
    wins: number,
    gamesPlayed: number,
    biggestWin: number,
    houseTitle: string,
    hoursAgo: number,
  ): StoredPlayer => {
    const { hash, salt } = hashPassword(password);
    return {
      id,
      playerCode,
      name,
      email,
      passwordHash: hash,
      passwordSalt: salt,
      role,
      status,
      chips,
      wins,
      gamesPlayed,
      biggestWin,
      houseTitle,
      joinedAt: new Date(now - hoursAgo * 3600_000).toISOString(),
    };
  };

  const players: StoredPlayer[] = [
    makePlayer('usr_elena', 'BSH-1001', 'Elena Vance', 'elena@thebeashts.club', 'fest2026', 'player', 'vip', 18450, 42, 68, 4200, 'Obsidian Patron', 14),
    makePlayer('usr_julian', 'BSH-1004', 'Julian Mercer', 'julian@thebeashts.club', 'fest2026', 'player', 'vip', 14920, 36, 61, 3500, 'Chrome Sovereign', 12),
    makePlayer('usr_sora', 'BSH-1009', 'Sora Takahashi', 'sora@thebeashts.club', 'fest2026', 'player', 'active', 11280, 29, 54, 2400, 'Velvet Tactician', 10),
    makePlayer('usr_marcus', 'BSH-1012', 'Marcus Sterling', 'marcus@thebeashts.club', 'fest2026', 'player', 'active', 8740, 21, 44, 1850, 'Midnight Guild', 9),
    makePlayer('usr_nadia', 'BSH-1018', 'Nadia Al-Mansoor', 'nadia@thebeashts.club', 'fest2026', 'player', 'active', 6410, 17, 38, 1200, 'Champagne Circle', 7),
    makePlayer('usr_guest', 'BSH-2048', 'Aria Chen', 'guest@thebeashts.club', 'fest2026', 'player', 'active', 3850, 9, 18, 900, 'Fest Challenger', 4),
    makePlayer('usr_admin', 'BSH-0001', 'Director Moreau', 'admin@thebeashts.club', 'admin2026', 'admin', 'vip', 25000, 14, 20, 5000, 'Pit Director', 24),
  ];

  const tables: CasinoTable[] = [
    {
      id: 'tbl_bj_01',
      code: 'BJ-01',
      name: 'Obsidian Blackjack Salon',
      game: 'blackjack',
      minBet: 50,
      maxBet: 2500,
      currentPlayers: 3,
      maxPlayers: 6,
      status: 'open',
      dealerName: 'Croupier Rhea',
      occupantIds: ['usr_elena', 'usr_julian', 'usr_sora'],
    },
    {
      id: 'tbl_bj_02',
      code: 'BJ-02',
      name: 'High-Limit Velvet 21',
      game: 'blackjack',
      minBet: 250,
      maxBet: 5000,
      currentPlayers: 5,
      maxPlayers: 5,
      status: 'occupied',
      dealerName: 'Croupier Mateo',
      occupantIds: ['usr_marcus', 'usr_nadia'],
    },
    {
      id: 'tbl_rl_01',
      code: 'RL-01',
      name: 'Liquid Chrome Roulette',
      game: 'roulette',
      minBet: 25,
      maxBet: 3000,
      currentPlayers: 4,
      maxPlayers: 8,
      status: 'open',
      dealerName: 'Croupier Astrid',
      occupantIds: ['usr_elena', 'usr_guest'],
    },
    {
      id: 'tbl_bc_01',
      code: 'BC-01',
      name: 'Champagne Punto Banco',
      game: 'baccarat',
      minBet: 100,
      maxBet: 4000,
      currentPlayers: 2,
      maxPlayers: 7,
      status: 'open',
      dealerName: 'Croupier Laurent',
      occupantIds: ['usr_julian'],
    },
    {
      id: 'tbl_dc_01',
      code: 'DC-01',
      name: 'Smoked Glass Dice Vault',
      game: 'dice',
      minBet: 25,
      maxBet: 2000,
      currentPlayers: 3,
      maxPlayers: 8,
      status: 'open',
      dealerName: 'Croupier Kai',
      occupantIds: ['usr_sora', 'usr_nadia'],
    },
  ];

  const activities: ActivityRecord[] = [
    {
      id: 'act_01',
      playerId: 'usr_guest',
      playerName: 'Aria Chen',
      game: 'blackjack',
      tableName: 'Obsidian Blackjack Salon',
      wager: 200,
      delta: 300,
      balanceAfter: 3850,
      outcome: 'win',
      summary: 'Natural Blackjack (21) against Dealer 19',
      createdAt: new Date(now - 25 * 60_000).toISOString(),
    },
    {
      id: 'act_02',
      playerId: 'usr_guest',
      playerName: 'Aria Chen',
      game: 'roulette',
      tableName: 'Liquid Chrome Roulette',
      wager: 150,
      delta: 150,
      balanceAfter: 3550,
      outcome: 'win',
      summary: 'Red 18 hit on Even-Money Red wager',
      createdAt: new Date(now - 52 * 60_000).toISOString(),
    },
    {
      id: 'act_03',
      playerId: 'usr_guest',
      playerName: 'Aria Chen',
      game: 'baccarat',
      tableName: 'Champagne Punto Banco',
      wager: 250,
      delta: -250,
      balanceAfter: 3400,
      outcome: 'loss',
      summary: 'Banker 8 edged Player 6',
      createdAt: new Date(now - 95 * 60_000).toISOString(),
    },
    {
      id: 'act_04',
      playerId: 'usr_elena',
      playerName: 'Elena Vance',
      game: 'roulette',
      tableName: 'Liquid Chrome Roulette',
      wager: 120,
      delta: 4200,
      balanceAfter: 18450,
      outcome: 'win',
      summary: 'Straight Up 17 landed at 35:1',
      createdAt: new Date(now - 18 * 60_000).toISOString(),
    },
    {
      id: 'act_05',
      playerId: 'usr_julian',
      playerName: 'Julian Mercer',
      game: 'baccarat',
      tableName: 'Champagne Punto Banco',
      wager: 1000,
      delta: 1000,
      balanceAfter: 14920,
      outcome: 'win',
      summary: 'Player Natural 9 cleared table',
      createdAt: new Date(now - 42 * 60_000).toISOString(),
    },
  ];

  return {
    players,
    tables,
    activities,
    settings: { startingChips: 2500 },
    interviewQuestions: createDefaultInterviewQuestions(),
    interviewRecords: [],
    feedbackRecords: [...INITIAL_RAW_FEEDBACK_RECORDS],
  };
}

class CasinoStore {
  private db: CasinoDatabase;
  private listeners = new Set<(event: string) => void>();

  constructor() {
    this.db = this.load();
  }

  public subscribe(fn: (event: string) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(event: string) {
    for (const fn of this.listeners) {
      fn(event);
    }
  }

  private load(): CasinoDatabase {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, 'utf8');
        const parsed = JSON.parse(raw) as Partial<CasinoDatabase>;
        if (parsed.players && parsed.tables && parsed.activities) {
          return {
            players: parsed.players,
            tables: parsed.tables,
            activities: parsed.activities,
            settings: parsed.settings || { startingChips: 2500 },
            interviewQuestions:
              parsed.interviewQuestions && parsed.interviewQuestions.length > 0
                ? parsed.interviewQuestions
                : createDefaultInterviewQuestions(),
            interviewRecords: parsed.interviewRecords || [],
            feedbackRecords:
              parsed.feedbackRecords && parsed.feedbackRecords.length > 0
                ? parsed.feedbackRecords
                : [...INITIAL_RAW_FEEDBACK_RECORDS],
          };
        }
      }
    } catch (err) {
      console.error('Failed to read casino database, re-seeding:', err);
    }
    const seed = createSeedDatabase();
    this.save(seed);
    return seed;
  }

  private save(data: CasinoDatabase = this.db, eventName = 'floor_update') {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
      this.emit(eventName);
    } catch (err) {
      console.error('Failed to persist casino database:', err);
    }
  }

  public toPublicProfile(p: StoredPlayer): PlayerProfile {
    return {
      id: p.id,
      playerCode: p.playerCode,
      name: p.name,
      email: p.email,
      role: p.role,
      status: p.status,
      chips: p.chips,
      wins: p.wins,
      gamesPlayed: p.gamesPlayed,
      biggestWin: p.biggestWin,
      houseTitle: p.houseTitle,
      joinedAt: p.joinedAt,
    };
  }

  public getSettings(): CasinoSettings {
    return this.db.settings;
  }

  public updateSettings(startingChips: number): CasinoSettings {
    const clamped = Math.max(100, Math.min(100000, Math.round(startingChips)));
    this.db.settings.startingChips = clamped;
    this.save(this.db, 'settings_update');
    return this.db.settings;
  }

  public findPlayerById(id: string): StoredPlayer | undefined {
    return this.db.players.find((p) => p.id === id);
  }

  public findPlayerByEmail(email: string): StoredPlayer | undefined {
    return this.db.players.find((p) => p.email.toLowerCase() === email.trim().toLowerCase());
  }

  public registerPlayer(name: string, email: string, password: string): StoredPlayer {
    const cleanEmail = email.trim().toLowerCase();
    const existing = this.findPlayerByEmail(cleanEmail);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }
    const { hash, salt } = hashPassword(password);
    const codeNum = 2100 + this.db.players.length * 13 + crypto.randomInt(10, 99);
    const initialChips = this.db.settings.startingChips || 2500;
    const created: StoredPlayer = {
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      playerCode: `BSH-${codeNum}`,
      name: name.trim(),
      email: cleanEmail,
      passwordHash: hash,
      passwordSalt: salt,
      role: 'player',
      status: 'active',
      chips: initialChips,
      wins: 0,
      gamesPlayed: 0,
      biggestWin: 0,
      houseTitle: 'Fest Entrant',
      joinedAt: new Date().toISOString(),
    };
    this.db.players.push(created);
    this.db.activities.unshift({
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      playerId: created.id,
      playerName: created.name,
      game: 'treasury',
      tableName: 'The Beashts Treasury',
      wager: 0,
      delta: initialChips,
      balanceAfter: initialChips,
      outcome: 'credit',
      summary: 'Initial Fest Casino Night bankroll allocation',
      createdAt: new Date().toISOString(),
    });
    this.save(this.db, 'leaderboard_update');
    return created;
  }

  public updateProfile(playerId: string, name: string, houseTitle: string): PlayerProfile {
    const player = this.findPlayerById(playerId);
    if (!player) throw new Error('Player not found.');
    if (name.trim().length >= 2) {
      player.name = name.trim().slice(0, 40);
    }
    if (houseTitle.trim().length >= 2) {
      player.houseTitle = houseTitle.trim().slice(0, 32);
    }
    this.save(this.db, 'leaderboard_update');
    return this.toPublicProfile(player);
  }

  public getTables(): CasinoTable[] {
    return this.db.tables;
  }

  public getTableById(tableId: string): CasinoTable | undefined {
    return this.db.tables.find((t) => t.id === tableId);
  }

  public joinTable(tableId: string, playerId: string): CasinoTable {
    const table = this.getTableById(tableId);
    if (!table) throw new Error('Table not found.');
    if (table.status === 'maintenance') throw new Error('Table is currently under maintenance.');

    for (const other of this.db.tables) {
      if (other.id !== tableId && other.occupantIds.includes(playerId)) {
        other.occupantIds = other.occupantIds.filter((id) => id !== playerId);
        other.currentPlayers = Math.max(0, other.currentPlayers - 1);
        if (other.status === 'occupied' && other.currentPlayers < other.maxPlayers) {
          other.status = 'open';
        }
      }
    }

    if (!table.occupantIds.includes(playerId)) {
      if (table.currentPlayers >= table.maxPlayers) {
        throw new Error('This table is currently full.');
      }
      table.occupantIds.push(playerId);
      table.currentPlayers += 1;
      if (table.currentPlayers >= table.maxPlayers) {
        table.status = 'occupied';
      }
      this.save(this.db, 'tables_update');
    }
    return table;
  }

  public leaveTable(tableId: string, playerId: string): CasinoTable {
    const table = this.getTableById(tableId);
    if (!table) throw new Error('Table not found.');
    if (table.occupantIds.includes(playerId)) {
      table.occupantIds = table.occupantIds.filter((id) => id !== playerId);
      table.currentPlayers = Math.max(0, table.currentPlayers - 1);
      if (table.status === 'occupied' && table.currentPlayers < table.maxPlayers) {
        table.status = 'open';
      }
      this.save(this.db, 'tables_update');
    }
    return table;
  }

  public deductWager(playerId: string, wager: number): PlayerProfile {
    const player = this.findPlayerById(playerId);
    if (!player) throw new Error('Player not found.');
    if (player.status === 'suspended') throw new Error('Account is suspended.');
    if (wager <= 0 || !Number.isFinite(wager)) throw new Error('Invalid wager amount.');
    if (player.chips < wager) throw new Error('Insufficient virtual chips for this wager.');
    player.chips -= wager;
    this.save(this.db, 'leaderboard_update');
    return this.toPublicProfile(player);
  }

  public settleGamePayout(
    playerId: string,
    game: GameSlug,
    tableName: string,
    wager: number,
    payoutReturned: number,
    outcome: 'win' | 'loss' | 'push',
    summary: string,
  ): PlayerProfile {
    const player = this.findPlayerById(playerId);
    if (!player) throw new Error('Player not found.');
    player.chips += payoutReturned;
    player.gamesPlayed += 1;
    const netDelta = payoutReturned - wager;
    if (outcome === 'win') {
      player.wins += 1;
      if (netDelta > player.biggestWin) {
        player.biggestWin = netDelta;
      }
    }
    this.db.activities.unshift({
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      playerId: player.id,
      playerName: player.name,
      game,
      tableName,
      wager,
      delta: netDelta,
      balanceAfter: player.chips,
      outcome,
      summary,
      createdAt: new Date().toISOString(),
    });
    if (this.db.activities.length > 250) {
      this.db.activities = this.db.activities.slice(0, 250);
    }
    this.save(this.db, 'leaderboard_update');
    return this.toPublicProfile(player);
  }

  public getLeaderboard(): LeaderboardEntry[] {
    const sorted = [...this.db.players]
      .filter((p) => p.status !== 'suspended')
      .sort((a, b) => b.chips - a.chips);
    return sorted.map((p, idx) => ({
      rank: idx + 1,
      id: p.id,
      playerCode: p.playerCode,
      name: p.name,
      houseTitle: p.houseTitle,
      chips: p.chips,
      wins: p.wins,
      gamesPlayed: p.gamesPlayed,
      winRate: p.gamesPlayed > 0 ? Math.round((p.wins / p.gamesPlayed) * 100) : 0,
      status: p.status,
    }));
  }

  public getPlayerActivity(playerId: string, limit = 20): ActivityRecord[] {
    return this.db.activities.filter((a) => a.playerId === playerId).slice(0, limit);
  }

  public claimFestBonus(playerId: string): PlayerProfile {
    const player = this.findPlayerById(playerId);
    if (!player) throw new Error('Player not found.');
    const bonus = 250;
    player.chips += bonus;
    this.db.activities.unshift({
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      playerId: player.id,
      playerName: player.name,
      game: 'treasury',
      tableName: 'The Beashts Treasury',
      wager: 0,
      delta: bonus,
      balanceAfter: player.chips,
      outcome: 'credit',
      summary: 'Claimed Fest Night Bonus after catching the Runaway Button',
      createdAt: new Date().toISOString(),
    });
    if (this.db.activities.length > 250) {
      this.db.activities = this.db.activities.slice(0, 250);
    }
    this.save(this.db, 'leaderboard_update');
    return this.toPublicProfile(player);
  }

  // Interview Showdown (Drop 3)
  public getInterviewQuestions(): InterviewQuestion[] {
    return this.db.interviewQuestions;
  }

  public addInterviewQuestion(
    prompt: string,
    difficulty: InterviewDifficulty,
    answers: Omit<InterviewAnswerOption, 'id'>[],
  ): InterviewQuestion {
    if (!prompt.trim() || answers.length !== 3) {
      throw new Error('Question prompt and exactly 3 answer options are required.');
    }
    const qId = `iq_${crypto.randomUUID().slice(0, 8)}`;
    const created: InterviewQuestion = {
      id: qId,
      prompt: prompt.trim(),
      difficulty,
      answers: answers.map((a, idx) => ({
        id: `${qId}_a${idx}`,
        text: a.text.trim(),
        tier: a.tier,
        reaction: a.reaction.trim(),
      })),
    };
    this.db.interviewQuestions.unshift(created);
    this.save(this.db, 'interview_update');
    return created;
  }

  public deleteInterviewQuestion(questionId: string): void {
    if (this.db.interviewQuestions.length <= 6) {
      throw new Error('At least 6 interview questions must remain in the active deck.');
    }
    this.db.interviewQuestions = this.db.interviewQuestions.filter((q) => q.id !== questionId);
    this.save(this.db, 'interview_update');
  }

  public recordInterviewResult(
    playerId: string,
    playerName: string,
    payload: Omit<InterviewRecord, 'id' | 'playerId' | 'playerName' | 'createdAt'>,
  ): InterviewRecord {
    const rec: InterviewRecord = {
      id: `ir_${crypto.randomUUID().slice(0, 8)}`,
      playerId,
      playerName,
      outcome: payload.outcome,
      difficulty: payload.difficulty,
      finalConfidence: payload.finalConfidence,
      finalPatience: payload.finalPatience,
      era: payload.era,
      usedCounterMove: payload.usedCounterMove,
      maxWittyStreak: payload.maxWittyStreak,
      createdAt: new Date().toISOString(),
    };
    this.db.interviewRecords.unshift(rec);
    if (this.db.interviewRecords.length > 100) {
      this.db.interviewRecords = this.db.interviewRecords.slice(0, 100);
    }
    this.save(this.db, 'interview_update');
    return rec;
  }

  public getInterviewRecords(playerId?: string): InterviewRecord[] {
    if (playerId) {
      return this.db.interviewRecords.filter((r) => r.playerId === playerId).slice(0, 20);
    }
    return this.db.interviewRecords.slice(0, 30);
  }

  // Admin Operations
  public getAllPlayers(): PlayerProfile[] {
    return this.db.players.map((p) => this.toPublicProfile(p));
  }

  public getGlobalActivity(limit = 30): ActivityRecord[] {
    return this.db.activities.slice(0, limit);
  }

  public adminAdjustChips(playerId: string, amount: number, reason: string): PlayerProfile {
    const player = this.findPlayerById(playerId);
    if (!player) throw new Error('Player not found.');
    const nextChips = Math.max(0, player.chips + amount);
    const actualDelta = nextChips - player.chips;
    player.chips = nextChips;
    this.db.activities.unshift({
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      playerId: player.id,
      playerName: player.name,
      game: 'treasury',
      tableName: 'Pit Director Treasury',
      wager: 0,
      delta: actualDelta,
      balanceAfter: player.chips,
      outcome: 'credit',
      summary: reason || 'Admin treasury adjustment',
      createdAt: new Date().toISOString(),
    });
    this.save(this.db, 'leaderboard_update');
    return this.toPublicProfile(player);
  }

  public adminSetPlayerStatus(playerId: string, status: AccountStatus): PlayerProfile {
    const player = this.findPlayerById(playerId);
    if (!player) throw new Error('Player not found.');
    player.status = status;
    this.save(this.db, 'leaderboard_update');
    return this.toPublicProfile(player);
  }

  public adminCreateTable(input: {
    code: string;
    name: string;
    game: GameSlug;
    minBet: number;
    maxBet: number;
    maxPlayers: number;
    dealerName: string;
  }): CasinoTable {
    const created: CasinoTable = {
      id: `tbl_${crypto.randomUUID().slice(0, 8)}`,
      code: input.code.trim().toUpperCase().slice(0, 10),
      name: input.name.trim().slice(0, 48),
      game: input.game,
      minBet: Math.max(10, Math.round(input.minBet)),
      maxBet: Math.max(50, Math.round(input.maxBet)),
      currentPlayers: 0,
      maxPlayers: Math.max(2, Math.min(12, Math.round(input.maxPlayers))),
      status: 'open',
      dealerName: input.dealerName.trim() || 'Croupier Aria',
      occupantIds: [],
    };
    this.db.tables.push(created);
    this.save(this.db, 'tables_update');
    return created;
  }

  public adminUpdateTable(
    tableId: string,
    updates: { status?: TableStatus; maxPlayers?: number; resetSeats?: boolean },
  ): CasinoTable {
    const table = this.getTableById(tableId);
    if (!table) throw new Error('Table not found.');
    if (updates.status) table.status = updates.status;
    if (typeof updates.maxPlayers === 'number') {
      table.maxPlayers = Math.max(2, Math.min(12, Math.round(updates.maxPlayers)));
      if (table.currentPlayers >= table.maxPlayers && table.status === 'open') {
        table.status = 'occupied';
      } else if (table.currentPlayers < table.maxPlayers && table.status === 'occupied') {
        table.status = 'open';
      }
    }
    if (updates.resetSeats) {
      table.occupantIds = [];
      table.currentPlayers = 0;
      if (table.status === 'occupied') table.status = 'open';
    }
    this.save(this.db, 'tables_update');
    return table;
  }

  // Feedback Ledger Operations (Drop 5/8)
  public getFeedbackRecords(): RawFeedbackRecord[] {
    return this.db.feedbackRecords;
  }

  public addFeedbackRecord(authorName: string, raw: string): RawFeedbackRecord {
    const cleanAuthor = authorName.trim().slice(0, 40) || 'Fest Guest';
    const cleanRaw = raw.trim();
    if (!cleanRaw || cleanRaw.split(';').length < 4) {
      throw new Error('Feedback record must follow rating;timestamp;photo;comment format.');
    }
    const created: RawFeedbackRecord = {
      id: `fb_${crypto.randomUUID().slice(0, 8)}`,
      authorName: cleanAuthor,
      raw: cleanRaw,
    };
    this.db.feedbackRecords.unshift(created);
    this.save(this.db, 'floor_update');
    return created;
  }

  public resetFeedbackRecords(): RawFeedbackRecord[] {
    this.db.feedbackRecords = [...INITIAL_RAW_FEEDBACK_RECORDS];
    this.save(this.db, 'floor_update');
    return this.db.feedbackRecords;
  }
}

export const casinoStore = new CasinoStore();
