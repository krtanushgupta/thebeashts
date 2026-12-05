import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { actBlackjack, dealBaccarat, rollDiceVault, spinRoulette, startBlackjack } from './server/games.ts';
import { casinoStore, createAuthToken, verifyAuthToken, verifyPassword } from './server/store.ts';
import { isServerSupabaseConfigured, supabaseAdmin } from './server/supabaseAdmin.ts';
import { validateVipReservationForm } from './src/lib/formValidation.ts';
import type {
  AccountStatus,
  GameSlug,
  InterviewAnswerOption,
  InterviewDifficulty,
  TableStatus,
  TimeEra,
} from './src/types/casino.ts';

interface AuthedRequest extends express.Request {
  playerId?: string;
  playerRole?: 'player' | 'admin';
  playerName?: string;
}

function extractToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

async function resolveAuth(
  req: AuthedRequest,
  res: express.Response,
  next: express.NextFunction,
) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  // Verify local signed session token
  const verified = verifyAuthToken(token);
  if (verified) {
    const player = casinoStore.findPlayerById(verified.sub);
    if (!player) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    if (player.status === 'suspended') {
      res.status(403).json({ error: 'Account suspended by Pit Director.' });
      return;
    }
    req.playerId = player.id;
    req.playerRole = player.role;
    req.playerName = player.name;
    next();
    return;
  }

  // If Supabase is configured, also validate Supabase JWT server-side
  if (isServerSupabaseConfigured && supabaseAdmin) {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (!error && data.user) {
      const { data: adminRow } = await supabaseAdmin
        .from('admin_roles')
        .select('role')
        .eq('user_id', data.user.id)
        .maybeSingle();
      req.playerId = data.user.id;
      req.playerRole = adminRow ? 'admin' : 'player';
      req.playerName =
        (data.user.user_metadata?.display_name as string | undefined) ||
        data.user.email ||
        'Player';
      next();
      return;
    }
  }

  res.status(401).json({ error: 'Session expired or invalid.' });
}

function requireAdmin(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
  resolveAuth(req, res, () => {
    if (req.playerRole !== 'admin') {
      res.status(403).json({ error: 'Pit Director privileges required.' });
      return;
    }
    next();
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'the-beashts-fest-casino' });
  });

  app.get('/api/system/status', (_req, res) => {
    const clientConfigured = Boolean(
      process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY,
    );
    const active = isServerSupabaseConfigured && clientConfigured;
    res.json({
      backendMode: active ? 'supabase' : 'express-local',
      supabaseConfigured: active,
      realtimeTransport: active ? 'supabase-realtime' : 'server-sent-events',
    });
  });

  // Real-time Server-Sent Events stream for simultaneous multi-user floor updates
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (eventName: string) => {
      res.write(`event: ${eventName}\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);
    };

    sendEvent('connected');
    const unsubscribe = casinoStore.subscribe((evt) => sendEvent(evt));
    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
    });
  });

  // Authentication
  app.post('/api/auth/register', (req, res) => {
    try {
      const { name, email, password } = req.body as {
        name?: string;
        email?: string;
        password?: string;
      };
      if (!name || name.trim().length < 2) {
        res.status(400).json({ error: 'Display name must be at least 2 characters.' });
        return;
      }
      if (!email || !email.includes('@')) {
        res.status(400).json({ error: 'Valid email address is required.' });
        return;
      }
      if (!password || password.length < 4) {
        res.status(400).json({ error: 'Password must be at least 4 characters.' });
        return;
      }
      const created = casinoStore.registerPlayer(name, email, password);
      const token = createAuthToken(created.id, created.role);
      res.status(201).json({ token, player: casinoStore.toPublicProfile(created) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const player = casinoStore.findPlayerByEmail(email);
    if (!player || !verifyPassword(password, player.passwordHash, player.passwordSalt)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }
    if (player.status === 'suspended') {
      res.status(403).json({ error: 'This account is currently suspended.' });
      return;
    }
    const token = createAuthToken(player.id, player.role);
    res.json({ token, player: casinoStore.toPublicProfile(player) });
  });

  app.post('/api/auth/demo', (req, res) => {
    const { mode } = (req.body || {}) as { mode?: 'player' | 'admin' };
    const targetEmail =
      mode === 'admin' ? 'admin@thebeashts.club' : 'guest@thebeashts.club';
    const player = casinoStore.findPlayerByEmail(targetEmail);
    if (!player) {
      res.status(404).json({ error: 'Demo account unavailable.' });
      return;
    }
    const token = createAuthToken(player.id, player.role);
    res.json({ token, player: casinoStore.toPublicProfile(player) });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', resolveAuth, (req: AuthedRequest, res) => {
    const player = casinoStore.findPlayerById(req.playerId!);
    if (!player) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }
    res.json({
      player: casinoStore.toPublicProfile(player),
      activity: casinoStore.getPlayerActivity(player.id, 15),
    });
  });

  app.patch('/api/profile', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const { name, houseTitle } = req.body as { name?: string; houseTitle?: string };
      const updated = casinoStore.updateProfile(req.playerId!, name || '', houseTitle || '');
      res.json({ player: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update profile.' });
    }
  });

  // Tables & Lobby
  app.get('/api/tables', (_req, res) => {
    res.json({ tables: casinoStore.getTables(), settings: casinoStore.getSettings() });
  });

  app.post('/api/tables/:id/join', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const table = casinoStore.joinTable(String(req.params.id), req.playerId!);
      res.json({ table, tables: casinoStore.getTables() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Cannot join table.' });
    }
  });

  app.post('/api/tables/:id/leave', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const table = casinoStore.leaveTable(String(req.params.id), req.playerId!);
      res.json({ table, tables: casinoStore.getTables() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Cannot leave table.' });
    }
  });

  // Leaderboard, Activity & Bonus
  app.get('/api/leaderboard', (_req, res) => {
    res.json({ leaderboard: casinoStore.getLeaderboard() });
  });

  app.get('/api/activity', resolveAuth, (req: AuthedRequest, res) => {
    res.json({ activity: casinoStore.getPlayerActivity(req.playerId!, 25) });
  });

  app.post('/api/chips/claim-bonus', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const updated = casinoStore.claimFestBonus(req.playerId!);
      res.json({ player: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to claim bonus.' });
    }
  });

  // Drop 3: Interview Showdown Endpoints
  app.get('/api/interview/questions', (_req, res) => {
    res.json({ questions: casinoStore.getInterviewQuestions() });
  });

  app.get('/api/interview/records', resolveAuth, (req: AuthedRequest, res) => {
    res.json({ records: casinoStore.getInterviewRecords(req.playerId!) });
  });

  app.post('/api/interview/records', (req: AuthedRequest, res) => {
    try {
      const token = extractToken(req);
      let playerId = 'guest';
      let playerName = 'Walk-In Candidate';
      if (token) {
        const verified = verifyAuthToken(token);
        if (verified) {
          const p = casinoStore.findPlayerById(verified.sub);
          if (p) {
            playerId = p.id;
            playerName = p.name;
          }
        }
      }
      const body = req.body as {
        outcome: 'hired' | 'fired';
        difficulty: InterviewDifficulty;
        finalConfidence: number;
        finalPatience: number;
        era: TimeEra;
        usedCounterMove: boolean;
        maxWittyStreak: number;
      };
      const record = casinoStore.recordInterviewResult(playerId, playerName, body);
      res.status(201).json({ record });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save record.' });
    }
  });

  // Casino Game Endpoints
  app.post('/api/games/blackjack/start', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const { tableId, bet } = req.body as { tableId?: string; bet?: number };
      const session = startBlackjack(req.playerId!, tableId || 'tbl_bj_01', Number(bet));
      res.json({ session });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to start Blackjack hand.' });
    }
  });

  app.post('/api/games/blackjack/action', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const { sessionId, action } = req.body as {
        sessionId?: string;
        action?: 'hit' | 'stand' | 'double';
      };
      if (!sessionId || !action) {
        res.status(400).json({ error: 'Missing sessionId or action.' });
        return;
      }
      const session = actBlackjack(req.playerId!, sessionId, action);
      res.json({ session });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to execute Blackjack action.' });
    }
  });

  app.post('/api/games/roulette/spin', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const { betType, betAmount, betTarget } = req.body as {
        betType?: string;
        betAmount?: number;
        betTarget?: number;
      };
      const result = spinRoulette(
        req.playerId!,
        betType || 'red',
        Number(betAmount),
        betTarget !== undefined ? Number(betTarget) : undefined,
      );
      res.json({ result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Roulette spin failed.' });
    }
  });

  app.post('/api/games/baccarat/deal', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const { betSide, betAmount } = req.body as {
        betSide?: 'player' | 'banker' | 'tie';
        betAmount?: number;
      };
      const result = dealBaccarat(req.playerId!, betSide || 'player', Number(betAmount));
      res.json({ result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Baccarat deal failed.' });
    }
  });

  app.post('/api/games/dice/roll', resolveAuth, (req: AuthedRequest, res) => {
    try {
      const { prediction, betAmount } = req.body as {
        prediction?: 'under7' | 'over7' | 'lucky7' | 'doubles';
        betAmount?: number;
      };
      const result = rollDiceVault(req.playerId!, prediction || 'over7', Number(betAmount));
      res.json({ result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Dice roll failed.' });
    }
  });

  // Protected Admin Portal Endpoints
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const players = casinoStore.getAllPlayers();
    const tables = casinoStore.getTables();
    const activities = casinoStore.getGlobalActivity(30);
    const settings = casinoStore.getSettings();
    const interviewQuestions = casinoStore.getInterviewQuestions();
    const interviewRecords = casinoStore.getInterviewRecords();
    const totalChips = players.reduce((sum, p) => sum + p.chips, 0);
    res.json({
      players,
      tables,
      activities,
      settings,
      interviewQuestions,
      interviewRecords,
      totalChips,
    });
  });

  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    try {
      const { startingChips } = req.body as { startingChips?: number };
      const settings = casinoStore.updateSettings(Number(startingChips || 2500));
      res.json({ settings });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update settings.' });
    }
  });

  app.post('/api/admin/players/:id/chips', requireAdmin, (req, res) => {
    try {
      const { amount, reason } = req.body as { amount?: number; reason?: string };
      const updated = casinoStore.adminAdjustChips(
        String(req.params.id),
        Number(amount || 0),
        reason || 'Fest Grant',
      );
      res.json({ player: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to adjust chips.' });
    }
  });

  app.patch('/api/admin/players/:id/status', requireAdmin, (req, res) => {
    try {
      const { status } = req.body as { status?: AccountStatus };
      if (!status || !['active', 'vip', 'suspended'].includes(status)) {
        res.status(400).json({ error: 'Invalid player status.' });
        return;
      }
      const updated = casinoStore.adminSetPlayerStatus(String(req.params.id), status);
      res.json({ player: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update status.' });
    }
  });

  app.post('/api/admin/tables', requireAdmin, (req, res) => {
    try {
      const body = req.body as {
        code?: string;
        name?: string;
        game?: GameSlug;
        minBet?: number;
        maxBet?: number;
        maxPlayers?: number;
        dealerName?: string;
      };
      if (!body.code || !body.name || !body.game) {
        res.status(400).json({ error: 'Table code, name, and game are required.' });
        return;
      }
      const table = casinoStore.adminCreateTable({
        code: body.code,
        name: body.name,
        game: body.game,
        minBet: Number(body.minBet || 50),
        maxBet: Number(body.maxBet || 2500),
        maxPlayers: Number(body.maxPlayers || 6),
        dealerName: body.dealerName || 'Croupier Aria',
      });
      res.status(201).json({ table });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create table.' });
    }
  });

  app.patch('/api/admin/tables/:id', requireAdmin, (req, res) => {
    try {
      const { status, maxPlayers, resetSeats } = req.body as {
        status?: TableStatus;
        maxPlayers?: number;
        resetSeats?: boolean;
      };
      const updated = casinoStore.adminUpdateTable(String(req.params.id), {
        status,
        maxPlayers,
        resetSeats,
      });
      res.json({ table: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update table.' });
    }
  });

  app.post('/api/admin/interview/questions', requireAdmin, (req, res) => {
    try {
      const { prompt, difficulty, answers } = req.body as {
        prompt?: string;
        difficulty?: InterviewDifficulty;
        answers?: Omit<InterviewAnswerOption, 'id'>[];
      };
      const question = casinoStore.addInterviewQuestion(
        prompt || '',
        difficulty || 'normal',
        answers || [],
      );
      res.status(201).json({ question });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to add question.' });
    }
  });

  app.delete('/api/admin/interview/questions/:id', requireAdmin, (req, res) => {
    try {
      casinoStore.deleteInterviewQuestion(String(req.params.id));
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to remove question.' });
    }
  });

  // Feedback Ledger (Drop 5/8)
  app.get('/api/feedback', (_req, res) => {
    res.json({ records: casinoStore.getFeedbackRecords() });
  });

  app.post('/api/feedback', (req, res) => {
    try {
      const { authorName, raw } = req.body as { authorName?: string; raw?: string };
      const record = casinoStore.addFeedbackRecord(authorName || 'Fest Guest', raw || '');
      res.status(201).json({ record, records: casinoStore.getFeedbackRecords() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid feedback payload.' });
    }
  });

  app.post('/api/feedback/reset', (_req, res) => {
    const records = casinoStore.resetFeedbackRecords();
    res.json({ records });
  });

  // VIP Reservation / Roast My Form server-side validation (Drop 8/8)
  app.post('/api/vip-reservation', (req, res) => {
    const body = (req.body || {}) as {
      guestAlias?: unknown;
      email?: unknown;
      phone?: unknown;
      startingChips?: unknown;
      visitDate?: unknown;
    };

    const result = validateVipReservationForm({
      guestAlias: typeof body.guestAlias === 'string' ? body.guestAlias : '',
      email: typeof body.email === 'string' ? body.email : '',
      phone: typeof body.phone === 'string' ? body.phone : '',
      startingChips:
        typeof body.startingChips === 'number' || typeof body.startingChips === 'string'
          ? String(body.startingChips)
          : '',
      visitDate: typeof body.visitDate === 'string' ? body.visitDate : '',
    });

    if (!result.valid) {
      const first = result.orderedErrors[0];
      res.status(400).json({
        error: `${first.roast} ${first.correction}`,
        errors: result.errors,
      });
      return;
    }

    const passCode = `VIP-${Math.floor(1000 + Math.random() * 9000)}`;
    res.status(201).json({
      passCode,
      reservation: {
        guestAlias: String(body.guestAlias).trim(),
        email: String(body.email).trim(),
        phone: String(body.phone).trim(),
        startingChips: Number(body.startingChips),
        visitDate: String(body.visitDate).trim(),
      },
      compliment: "LOOK AT YOU! A perfectly completed form. I'm genuinely impressed!",
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THE BEASHTS — FEST CASINO NIGHT listening on http://localhost:${PORT}`);
  });
}

startServer();
