import React, { useCallback, useEffect, useState } from 'react';
import { Database, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { casinoApi } from '../lib/api.ts';
import type {
  ActivityRecord,
  CasinoSettings,
  CasinoTable,
  GameSlug,
  InterviewDifficulty,
  InterviewQuestion,
  InterviewRecord,
  PlayerProfile,
  SystemStatus,
} from '../types/casino.ts';
import { AnimatedCounter } from './AnimatedCounter.tsx';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';

interface AdminViewProps {
  onGlobalRefresh: () => void;
}

export function AdminView({ onGlobalRefresh }: AdminViewProps) {
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [tables, setTables] = useState<CasinoTable[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [settings, setSettings] = useState<CasinoSettings>({ startingChips: 2500 });
  const [startingChipsInput, setStartingChipsInput] = useState('2500');
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestion[]>([]);
  const [interviewRecords, setInterviewRecords] = useState<InterviewRecord[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [totalChips, setTotalChips] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create table form state
  const [tblCode, setTblCode] = useState('');
  const [tblName, setTblName] = useState('');
  const [tblGame, setTblGame] = useState<GameSlug>('blackjack');
  const [tblMinBet, setTblMinBet] = useState('25');
  const [tblMaxBet, setTblMaxBet] = useState('1500');
  const [tblMaxPlayers, setTblMaxPlayers] = useState('6');
  const [tblDealer, setTblDealer] = useState('Dealer Aria');

  // Create interview question form state
  const [qPrompt, setQPrompt] = useState('');
  const [qDifficulty, setQDifficulty] = useState<InterviewDifficulty>('normal');
  const [qWitty, setQWitty] = useState('');
  const [qWittyReact, setQWittyReact] = useState('Sharp. Dangerous. Keep talking.');
  const [qSafe, setQSafe] = useState('');
  const [qSafeReact, setQSafeReact] = useState('Corporate wallpaper. Try harder.');
  const [qCringe, setQCringe] = useState('');
  const [qCringeReact, setQCringeReact] = useState('Please leave your badge at reception.');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, sys] = await Promise.all([
        casinoApi.adminOverview(),
        casinoApi.getSystemStatus(),
      ]);
      setPlayers(data.players);
      setTables(data.tables);
      setActivities(data.activities);
      setSettings(data.settings);
      setStartingChipsInput(String(data.settings.startingChips));
      setInterviewQuestions(data.interviewQuestions);
      setInterviewRecords(data.interviewRecords);
      setTotalChips(data.totalChips);
      setSystemStatus(sys);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Pit Director console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSaveStartingChips = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(startingChipsInput);
    if (!Number.isFinite(parsed) || parsed < 100 || parsed > 100000) {
      setError('Starting chips must be between 100 and 100,000.');
      return;
    }
    setBusyId('settings');
    setNotice(null);
    try {
      const res = await casinoApi.adminUpdateSettings(Math.round(parsed));
      setSettings(res.settings);
      setNotice(`Default starting balance updated to ${res.settings.startingChips.toLocaleString()} chips.`);
      onGlobalRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update starting chips.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustChips = async (playerId: string, amount: number) => {
    setBusyId(playerId);
    setNotice(null);
    try {
      await casinoApi.adminAdjustChips(
        playerId,
        amount,
        amount > 0 ? 'Pit Director Fest Grant' : 'Pit Director Treasury Deduction',
      );
      await loadOverview();
      onGlobalRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chip adjustment failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (p: PlayerProfile) => {
    setBusyId(p.id);
    const nextStatus =
      p.status === 'active' ? 'vip' : p.status === 'vip' ? 'suspended' : 'active';
    try {
      await casinoApi.adminSetPlayerStatus(p.id, nextStatus);
      await loadOverview();
      onGlobalRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTableStatus = async (tbl: CasinoTable) => {
    setBusyId(tbl.id);
    const nextStatus = tbl.status === 'maintenance' ? 'open' : 'maintenance';
    try {
      await casinoApi.adminUpdateTable(tbl.id, {
        status: nextStatus,
        resetSeats: nextStatus === 'open',
      });
      await loadOverview();
      onGlobalRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Table update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTableCapacity = async (tbl: CasinoTable, delta: number) => {
    const nextMax = Math.max(1, Math.min(12, tbl.maxPlayers + delta));
    if (nextMax === tbl.maxPlayers) return;
    setBusyId(tbl.id);
    try {
      await casinoApi.adminUpdateTable(tbl.id, { maxPlayers: nextMax });
      await loadOverview();
      onGlobalRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Capacity update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tblCode.trim() || !tblName.trim()) {
      setError('Table code and name are required.');
      return;
    }
    setBusyId('create-table');
    setError(null);
    setNotice(null);
    try {
      await casinoApi.adminCreateTable({
        code: tblCode.trim().toUpperCase(),
        name: tblName.trim(),
        game: tblGame,
        minBet: Number(tblMinBet) || 25,
        maxBet: Number(tblMaxBet) || 1500,
        maxPlayers: Number(tblMaxPlayers) || 6,
        dealerName: tblDealer.trim() || 'Dealer Aria',
      });
      setTblCode('');
      setTblName('');
      setNotice('New casino table opened on the floor.');
      await loadOverview();
      onGlobalRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create table.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qPrompt.trim() || !qWitty.trim() || !qSafe.trim() || !qCringe.trim()) {
      setError('Please enter the question prompt and all 3 answer tiers (Witty, Safe, Cringe).');
      return;
    }
    setBusyId('create-question');
    setError(null);
    setNotice(null);
    try {
      await casinoApi.adminCreateInterviewQuestion({
        prompt: qPrompt.trim(),
        difficulty: qDifficulty,
        answers: [
          { text: qWitty.trim(), tier: 'witty', reaction: qWittyReact.trim() },
          { text: qSafe.trim(), tier: 'safe', reaction: qSafeReact.trim() },
          { text: qCringe.trim(), tier: 'cringe', reaction: qCringeReact.trim() },
        ],
      });
      setQPrompt('');
      setQWitty('');
      setQSafe('');
      setQCringe('');
      setNotice('Interview question added to Apex Syndicate deck.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add interview question.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await casinoApi.adminDeleteInterviewQuestion(id);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete question.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8 pb-20 sm:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
            Pit Director Console
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#E8D6B5]">
            Floor Treasury & Table Operations
          </h1>
        </div>
        <MagneticButton variant="secondary" size="sm" onClick={loadOverview} disabled={loading}>
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Floor
        </MagneticButton>
      </div>

      {error && (
        <div className="rounded-xl border border-[#E44235]/40 bg-[#E44235]/10 px-4 py-3 text-sm text-[#F5A8A2]">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-[#E8D6B5]/35 bg-[#E8D6B5]/10 px-4 py-3 text-sm text-[#E8D6B5]">
          {notice}
        </div>
      )}

      {/* Database & Realtime Status Banner (Honest Config Check) */}
      {systemStatus && (
        <PhysicsCard className="p-6" tiltStrength={2.5} magneticStrength={1.5} accentGlow="silver">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">
                <Database className="w-4 h-4 text-[#E8D6B5]" />
                <span>
                  Backend Persistence:{' '}
                  <strong className="text-[#E8D6B5]">
                    {systemStatus.supabaseConfigured
                      ? 'Supabase PostgreSQL + Realtime Connected'
                      : 'Express Local Vault + SSE Realtime (Supabase Keys Not Configured)'}
                  </strong>
                </span>
              </div>
              {!systemStatus.supabaseConfigured && (
                <p className="text-xs text-[#A9B5BC] leading-relaxed max-w-3xl">
                  Real Supabase Auth and Postgres tables are wired in{' '}
                  <code className="text-[#E8D6B5]">supabase/schema.sql</code> and{' '}
                  <code className="text-[#E8D6B5]">src/lib/supabase.ts</code>, but environment
                  variables{' '}
                  <code className="text-[#E8D6B5]">
                    VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
                  </code>{' '}
                  are not set in this runtime. Add those keys to <code className="text-[#E8D6B5]">.env</code> and run{' '}
                  <code className="text-[#E8D6B5]">supabase/schema.sql</code> in your Supabase SQL Editor to switch from Express Local Vault to live Supabase.
                </p>
              )}
            </div>
            <span className="font-mono-num text-xs px-3 py-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] text-[#E8D6B5] shrink-0">
              {systemStatus.realtimeTransport.toUpperCase()} STREAM
            </span>
          </div>
        </PhysicsCard>
      )}

      {/* Summary KPIs + Starting Chip Configuration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <PhysicsCard className="p-5" tiltStrength={4} magneticStrength={2}>
          <p className="text-xs text-[#A9B5BC]">Registered Guests</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[#E8D6B5]">
            {players.length}
          </p>
        </PhysicsCard>
        <PhysicsCard className="p-5" tiltStrength={4} magneticStrength={2}>
          <p className="text-xs text-[#A9B5BC]">Chips in Circulation</p>
          <AnimatedCounter
            value={totalChips}
            className="mt-1.5 block text-2xl font-semibold text-[#E8D6B5]"
          />
        </PhysicsCard>
        <PhysicsCard className="p-5" tiltStrength={4} magneticStrength={2}>
          <p className="text-xs text-[#A9B5BC]">Open Tables</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[#E8D6B5]">
            {tables.filter((t) => t.status === 'open').length} / {tables.length}
          </p>
        </PhysicsCard>
        <PhysicsCard className="p-5" tiltStrength={4} magneticStrength={2}>
          <form onSubmit={handleSaveStartingChips} className="space-y-2">
            <label htmlFor="starting-chips-input" className="block text-xs text-[#A9B5BC]">
              New Player Starting Chips ({settings.startingChips.toLocaleString()})
            </label>
            <div className="flex items-center gap-2">
              <input
                id="starting-chips-input"
                type="number"
                min={100}
                max={100000}
                step={100}
                value={startingChipsInput}
                onChange={(e) => setStartingChipsInput(e.target.value)}
                className="w-full rounded-lg border border-white/[0.15] bg-black/35 px-3 py-1.5 font-mono-num text-sm text-[#E8D6B5] focus:outline-none focus:border-[#E8D6B5]/50"
              />
              <MagneticButton
                type="submit"
                variant="secondary"
                size="sm"
                disabled={busyId === 'settings'}
              >
                Save
              </MagneticButton>
            </div>
          </form>
        </PhysicsCard>
      </div>

      {/* Player Bankroll Management */}
      <PhysicsCard className="p-6" tiltStrength={2.5} magneticStrength={1.5}>
        <h2 className="font-display text-xl font-semibold text-[#E8D6B5] mb-4">
          Player Accounts & Treasury Grants
        </h2>
        <div className="divide-y divide-white/[0.08]">
          {players.map((p) => (
            <div
              key={p.id}
              className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#E8D6B5]">
                  {p.name} ·{' '}
                  <span className="font-mono-num text-xs text-[#A9B5BC]">{p.playerCode}</span>
                </p>
                <p className="text-xs text-[#A9B5BC]">
                  {p.email} · Status:{' '}
                  <span className={p.status === 'suspended' ? 'text-[#E44235]' : 'text-[#E8D6B5]'}>
                    {p.status}
                  </span>{' '}
                  · Stack:{' '}
                  <span className="font-mono-num text-[#E8D6B5]">{p.chips.toLocaleString()}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <MagneticButton
                  variant="secondary"
                  size="sm"
                  disabled={busyId === p.id}
                  onClick={() => handleAdjustChips(p.id, 500)}
                >
                  +500 Chips
                </MagneticButton>
                <MagneticButton
                  variant="secondary"
                  size="sm"
                  disabled={busyId === p.id}
                  onClick={() => handleAdjustChips(p.id, -500)}
                >
                  -500 Chips
                </MagneticButton>
                <MagneticButton
                  variant={p.status === 'suspended' ? 'danger' : 'ghost'}
                  size="sm"
                  disabled={busyId === p.id || p.role === 'admin'}
                  onClick={() => handleToggleStatus(p)}
                >
                  Cycle Status
                </MagneticButton>
              </div>
            </div>
          ))}
        </div>
      </PhysicsCard>

      {/* Table Control, Creation & Global Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <PhysicsCard className="lg:col-span-7 p-6 space-y-6" tiltStrength={2.5} magneticStrength={1.5}>
          <div>
            <h2 className="font-display text-xl font-semibold text-[#E8D6B5] mb-4">
              Table Controls & Capacity
            </h2>
            <div className="divide-y divide-white/[0.08]">
              {tables.map((tbl) => (
                <div
                  key={tbl.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#E8D6B5]">{tbl.name}</p>
                    <p className="text-xs text-[#A9B5BC]">
                      {tbl.code} · {tbl.currentPlayers}/{tbl.maxPlayers} Seated · {tbl.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <MagneticButton
                      variant="ghost"
                      size="sm"
                      disabled={busyId === tbl.id || tbl.maxPlayers <= 1}
                      onClick={() => handleTableCapacity(tbl, -1)}
                    >
                      -1 Seat
                    </MagneticButton>
                    <MagneticButton
                      variant="ghost"
                      size="sm"
                      disabled={busyId === tbl.id || tbl.maxPlayers >= 12}
                      onClick={() => handleTableCapacity(tbl, 1)}
                    >
                      +1 Seat
                    </MagneticButton>
                    <MagneticButton
                      variant="secondary"
                      size="sm"
                      disabled={busyId === tbl.id}
                      onClick={() => handleTableStatus(tbl)}
                    >
                      {tbl.status === 'maintenance' ? 'Reopen' : 'Maintenance'}
                    </MagneticButton>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateTable}
            className="pt-5 border-t border-white/[0.09] space-y-3"
          >
            <h3 className="text-sm font-semibold text-[#E8D6B5]">Open New Casino Table</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                placeholder="Code (e.g. BJ-03)"
                value={tblCode}
                onChange={(e) => setTblCode(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5] placeholder:text-[#A9B5BC]/60"
              />
              <input
                type="text"
                placeholder="Table Name"
                value={tblName}
                onChange={(e) => setTblName(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5] placeholder:text-[#A9B5BC]/60"
              />
              <select
                value={tblGame}
                onChange={(e) => setTblGame(e.target.value as GameSlug)}
                className="rounded-lg border border-white/[0.15] bg-[#171513] px-3 py-2 text-xs text-[#E8D6B5]"
              >
                <option value="blackjack">Blackjack</option>
                <option value="roulette">Roulette</option>
                <option value="baccarat">Baccarat</option>
                <option value="dice">Dice Vault</option>
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input
                type="number"
                placeholder="Min Bet"
                value={tblMinBet}
                onChange={(e) => setTblMinBet(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5]"
              />
              <input
                type="number"
                placeholder="Max Bet"
                value={tblMaxBet}
                onChange={(e) => setTblMaxBet(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5]"
              />
              <input
                type="number"
                min={1}
                max={12}
                placeholder="Seats"
                value={tblMaxPlayers}
                onChange={(e) => setTblMaxPlayers(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5]"
              />
              <input
                type="text"
                placeholder="Dealer Name"
                value={tblDealer}
                onChange={(e) => setTblDealer(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5]"
              />
            </div>
            <MagneticButton
              type="submit"
              variant="primary"
              size="sm"
              disabled={busyId === 'create-table'}
            >
              <Plus className="w-3.5 h-3.5" />
              Create Table
            </MagneticButton>
          </form>
        </PhysicsCard>

        <PhysicsCard className="lg:col-span-5 p-6" tiltStrength={3} magneticStrength={2}>
          <h2 className="font-display text-xl font-semibold text-[#E8D6B5] mb-4">
            Recent Floor Activity
          </h2>
          <div className="divide-y divide-white/[0.08] max-h-[420px] overflow-y-auto pr-1">
            {activities.slice(0, 15).map((act) => (
              <div
                key={act.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#E8D6B5] truncate">
                    {act.playerName} · {act.tableName}
                  </p>
                  <p className="text-xs text-[#A9B5BC] truncate">{act.summary}</p>
                </div>
                <span
                  className={`font-mono-num text-xs font-semibold shrink-0 ${
                    act.delta > 0
                      ? 'text-[#E8D6B5]'
                      : act.delta < 0
                        ? 'text-[#E44235]'
                        : 'text-[#A9B5BC]'
                  }`}
                >
                  {act.delta > 0 ? `+${act.delta}` : act.delta}
                </span>
              </div>
            ))}
          </div>
        </PhysicsCard>
      </div>

      {/* Hire or Fire Interview Questions Manager & Recent Outcomes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <PhysicsCard className="lg:col-span-7 p-6 space-y-5" tiltStrength={2.5} magneticStrength={1.5}>
          <div>
            <h2 className="font-display text-xl font-semibold text-[#E8D6B5]">
              Hire or Fire · Question Deck ({interviewQuestions.length})
            </h2>
            <p className="text-xs text-[#A9B5BC] mt-1">
              Manage Madame Prism&apos;s interview prompts stored on the server.
            </p>
          </div>

          <div className="divide-y divide-white/[0.08] max-h-72 overflow-y-auto pr-1">
            {interviewQuestions.map((q) => (
              <div key={q.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-[#A9B5BC]">{q.difficulty}</p>
                  <p className="text-sm text-[#E8D6B5]">{q.prompt}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === q.id || interviewQuestions.length <= 6}
                  onClick={() => handleDeleteQuestion(q.id)}
                  aria-label="Delete interview question"
                  className="p-2 rounded-lg text-[#A9B5BC] hover:text-[#E44235] disabled:opacity-35 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateQuestion} className="pt-4 border-t border-white/[0.09] space-y-2.5">
            <h3 className="text-sm font-semibold text-[#E8D6B5]">Add Interview Prompt</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                placeholder="Question prompt..."
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                className="sm:col-span-3 rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5]"
              />
              <select
                value={qDifficulty}
                onChange={(e) => setQDifficulty(e.target.value as InterviewDifficulty)}
                className="rounded-lg border border-white/[0.15] bg-[#171513] px-3 py-2 text-xs text-[#E8D6B5]"
              >
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Witty answer (+20 Conf / -25 Pat)"
                value={qWitty}
                onChange={(e) => setQWitty(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5]"
              />
              <input
                type="text"
                placeholder="Prism reaction to Witty"
                value={qWittyReact}
                onChange={(e) => setQWittyReact(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#A9B5BC]"
              />
              <input
                type="text"
                placeholder="Safe answer (-10 Conf / -10 Pat)"
                value={qSafe}
                onChange={(e) => setQSafe(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5]"
              />
              <input
                type="text"
                placeholder="Prism reaction to Safe"
                value={qSafeReact}
                onChange={(e) => setQSafeReact(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#A9B5BC]"
              />
              <input
                type="text"
                placeholder="Cringe answer (-20 Conf / -20 Pat)"
                value={qCringe}
                onChange={(e) => setQCringe(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#E8D6B5]"
              />
              <input
                type="text"
                placeholder="Prism reaction to Cringe"
                value={qCringeReact}
                onChange={(e) => setQCringeReact(e.target.value)}
                className="rounded-lg border border-white/[0.15] bg-black/35 px-3 py-2 text-xs text-[#A9B5BC]"
              />
            </div>
            <MagneticButton
              type="submit"
              variant="secondary"
              size="sm"
              disabled={busyId === 'create-question'}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Question
            </MagneticButton>
          </form>
        </PhysicsCard>

        <PhysicsCard className="lg:col-span-5 p-6" tiltStrength={2.5} magneticStrength={1.5}>
          <h2 className="font-display text-xl font-semibold text-[#E8D6B5] mb-4">
            Recent Interview Showdowns
          </h2>
          {interviewRecords.length === 0 ? (
            <p className="text-xs text-[#A9B5BC]">No Apex Syndicate interviews recorded yet.</p>
          ) : (
            <div className="divide-y divide-white/[0.08] max-h-80 overflow-y-auto pr-1">
              {interviewRecords.slice(0, 12).map((rec) => (
                <div key={rec.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#E8D6B5] truncate">
                      {rec.playerName} ·{' '}
                      <span className={rec.outcome === 'hired' ? 'text-[#E8D6B5]' : 'text-[#E44235]'}>
                        {rec.outcome === 'hired' ? "YOU'RE HIRED" : 'DISMISSED'}
                      </span>
                    </p>
                    <p className="text-xs text-[#A9B5BC]">
                      {rec.difficulty.toUpperCase()} · Era {rec.era.toUpperCase()} · Streak {rec.maxWittyStreak}x
                    </p>
                  </div>
                  <span className="font-mono-num text-xs text-[#E8D6B5] shrink-0">
                    C:{rec.finalConfidence} P:{rec.finalPatience}
                  </span>
                </div>
              ))}
            </div>
          )}
        </PhysicsCard>
      </div>
    </div>
  );
}
