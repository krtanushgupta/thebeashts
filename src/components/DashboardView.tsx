import { useState } from 'react';
import { ArrowUpRight, Trophy, Users } from 'lucide-react';
import { GAME_CATALOG } from '../data/gameCatalog.ts';
import { casinoApi } from '../lib/api.ts';
import type {
  ActivityRecord,
  CasinoTable,
  GameSlug,
  LeaderboardEntry,
  PlayerProfile,
} from '../types/casino.ts';
import { AnimatedCounter } from './AnimatedCounter.tsx';
import { LiquidImage } from './LiquidImage.tsx';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';
import { RunawayButton } from './RunawayButton.tsx';

interface DashboardViewProps {
  player: PlayerProfile;
  tables: CasinoTable[];
  leaderboard: LeaderboardEntry[];
  activity: ActivityRecord[];
  onJoinTable: (table: CasinoTable) => void;
  onSelectGame: (slug: GameSlug) => void;
  onOpenLeaderboard: () => void;
  onOpenProfile: () => void;
  onOpenInterview: () => void;
  onBonusClaimed: (updated: PlayerProfile) => void;
}

export function DashboardView({
  player,
  tables,
  leaderboard,
  activity,
  onJoinTable,
  onSelectGame,
  onOpenLeaderboard,
  onOpenProfile,
  onOpenInterview,
  onBonusClaimed,
}: DashboardViewProps) {
  const [bonusClaimed, setBonusClaimed] = useState(false);
  const [claiming, setClaiming] = useState(false);

  const winRate =
    player.gamesPlayed > 0 ? Math.round((player.wins / player.gamesPlayed) * 100) : 0;

  const handleClaimBonus = async () => {
    if (bonusClaimed || claiming) return;
    setClaiming(true);
    try {
      const res = await casinoApi.claimBonus();
      setBonusClaimed(true);
      onBonusClaimed(res.player);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="space-y-8 pb-20 sm:pb-6">
      {/* Top Row: Player Profile Card + Chip Balance Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <PhysicsCard className="lg:col-span-6 p-6 sm:p-7" tiltStrength={5} magneticStrength={3}>
          <div className="flex flex-col justify-between h-full gap-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#A9B5BC]">
                  Player Identity · {player.playerCode}
                </p>
                <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
                  {player.name}
                </h1>
                <p className="mt-1 text-sm text-[#A9B5BC]">
                  {player.houseTitle} · Account Status:{' '}
                  <span className="text-[#E8D6B5] capitalize">{player.status}</span>
                </p>
              </div>
              <MagneticButton variant="secondary" size="sm" onClick={onOpenProfile}>
                Edit Profile
              </MagneticButton>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/[0.09]">
              <div>
                <p className="text-xs text-[#A9B5BC]">Games Played</p>
                <p className="mt-1 font-mono-num text-xl font-semibold text-[#E8D6B5]">
                  {player.gamesPlayed}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A9B5BC]">Win Rate</p>
                <p className="mt-1 font-mono-num text-xl font-semibold text-[#E8D6B5]">
                  {winRate}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A9B5BC]">Best Net Win</p>
                <p className="mt-1 font-mono-num text-xl font-semibold text-[#E8D6B5]">
                  +{player.biggestWin.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </PhysicsCard>

        {/* Chip Balance Card with Metallic Chip Emblem & Runaway Bonus Claim */}
        <PhysicsCard
          enableFloat
          className="lg:col-span-6 p-6 sm:p-7"
          tiltStrength={6}
          magneticStrength={4}
          accentGlow="red"
          data-mascot-hint="These are your virtual chips. Use them to participate in casino games!"
        >
          <div className="flex flex-col justify-between h-full gap-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#A9B5BC]">Virtual Bankroll</p>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <AnimatedCounter
                    value={player.chips}
                    className="text-3xl sm:text-4xl font-bold text-[#E8D6B5]"
                  />
                  <span className="text-sm text-[#A9B5BC]">Chips</span>
                </div>
                <p className="mt-1.5 text-xs text-[#A9B5BC]">
                  Available across all four salon tables
                </p>
              </div>

              {/* Metallic Casino Chip Visual */}
              <div
                aria-hidden="true"
                className="relative w-16 h-16 rounded-full shrink-0 flex items-center justify-center border border-[#E8D6B5]/45 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.85)]"
                style={{
                  background:
                    'conic-gradient(from 45deg, #292522, #E8D6B5 12%, #292522 25%, #E44235 37%, #292522 50%, #A9B5BC 62%, #292522 75%, #E8D6B5 88%, #292522)',
                }}
              >
                <div className="w-11 h-11 rounded-full bg-[#11100F] border border-[#E8D6B5]/35 flex items-center justify-center">
                  <span className="font-mono-num text-[10px] font-semibold tracking-wider text-[#E8D6B5]">
                    FCN
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-white/[0.09]">
              {!bonusClaimed ? (
                <RunawayButton
                  label={claiming ? 'Crediting...' : 'Claim +250 Bonus'}
                  surrenderLabel="Fine. You win. · Claim +250"
                  size="md"
                  disabled={claiming}
                  onAction={handleClaimBonus}
                />
              ) : (
                <span className="text-xs text-[#E8D6B5]">
                  +250 Fest Bonus credited to your stack.
                </span>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <MagneticButton
                  variant="secondary"
                  size="sm"
                  onClick={onOpenInterview}
                >
                  Hire or Fire
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </MagneticButton>
                <MagneticButton
                  variant="secondary"
                  size="sm"
                  onClick={() => onSelectGame('blackjack')}
                >
                  Quick Seat Blackjack
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </MagneticButton>
              </div>
            </div>
          </div>
        </PhysicsCard>
      </div>

      {/* Game Selection Cards */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.15em] text-[#A9B5BC]">Salon Floor</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#E8D6B5]">
              Select a Game
            </h2>
          </div>
          <span className="text-xs text-[#A9B5BC]">4 Disciplines Active</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {GAME_CATALOG.map((game, idx) => {
            const gameTables = tables.filter((t) => t.game === game.slug);
            const openCount = gameTables.filter((t) => t.status === 'open').length;
            return (
              <PhysicsCard
                key={game.slug}
                interactive
                onClick={() => onSelectGame(game.slug)}
                floatDelay={idx * 0.3}
                accentGlow={idx % 2 === 1 ? 'red' : 'champagne'}
                data-mascot-hint={`Need help? Click to enter ${game.title} — ${game.rulesSummary}`}
                data-mascot-priority="game"
                className="group flex flex-col"
              >
                <div className="relative h-40 overflow-hidden bg-gradient-to-br from-[#292522] to-[#11100F]">
                  <LiquidImage
                    src={game.image}
                    alt={game.title}
                    className="w-full h-full"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#11100F] via-[#11100F]/30 to-transparent" />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#A9B5BC]">
                      {openCount} Open · {gameTables.length} Total Tables
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#E8D6B5]">
                      {game.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#A9B5BC] leading-relaxed">
                      {game.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/[0.09] flex items-center justify-between">
                    <span className="font-mono-num text-xs text-[#E8D6B5]/85">
                      {game.payoutHighlight}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#E44235]">
                      Join Game
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </PhysicsCard>
            );
          })}
        </div>
      </section>

      {/* Live Tables + Leaderboard Preview + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Live Tables */}
        <PhysicsCard
          className="xl:col-span-5 p-6"
          tiltStrength={3.5}
          magneticStrength={2}
          data-mascot-hint="Check live table seats here—click Seat or Play to take your spot."
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-xs text-[#A9B5BC]">Floor Occupancy</p>
              <h2 className="font-display text-xl font-semibold text-[#E8D6B5]">Live Tables</h2>
            </div>
            <Users className="w-4 h-4 text-[#A9B5BC]" />
          </div>

          <div className="divide-y divide-white/[0.08]">
            {tables.map((tbl) => {
              const isSeated = tbl.occupantIds.includes(player.id);
              const canJoin = tbl.status === 'open' || isSeated;
              return (
                <div
                  key={tbl.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#E8D6B5] truncate">{tbl.name}</p>
                    <p className="text-xs text-[#A9B5BC] truncate">
                      {tbl.code} · {tbl.currentPlayers}/{tbl.maxPlayers} Seats ·{' '}
                      <span
                        className={
                          tbl.status === 'open'
                            ? 'text-[#E8D6B5]'
                            : tbl.status === 'occupied'
                              ? 'text-[#E44235]'
                              : 'text-[#A9B5BC]/60'
                        }
                      >
                        {tbl.status === 'open'
                          ? 'Available'
                          : tbl.status === 'occupied'
                            ? 'Occupied'
                            : 'Maintenance'}
                      </span>
                    </p>
                  </div>

                  <MagneticButton
                    variant={isSeated ? 'primary' : 'secondary'}
                    size="sm"
                    disabled={!canJoin}
                    onClick={() => onJoinTable(tbl)}
                  >
                    {isSeated ? 'Play' : tbl.status === 'occupied' ? 'Full' : 'Seat'}
                  </MagneticButton>
                </div>
              );
            })}
          </div>
        </PhysicsCard>

        {/* Leaderboard Preview */}
        <PhysicsCard
          className="xl:col-span-3 p-6"
          tiltStrength={3.5}
          magneticStrength={2}
          accentGlow="silver"
          data-mascot-hint="Here you'll find the players holding the highest chip balances."
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-xs text-[#A9B5BC]">Standings</p>
              <h2 className="font-display text-xl font-semibold text-[#E8D6B5]">Top Players</h2>
            </div>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="text-xs text-[#E8D6B5] hover:text-[#E44235] transition-colors cursor-pointer"
            >
              Full Board
            </button>
          </div>

          <div className="divide-y divide-white/[0.08]">
            {leaderboard.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`font-mono-num text-xs w-5 ${
                      entry.rank === 1
                        ? 'text-[#E8D6B5] font-bold'
                        : entry.rank <= 3
                          ? 'text-[#A9B5BC] font-semibold'
                          : 'text-[#A9B5BC]/70'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#E8D6B5] truncate">{entry.name}</p>
                    <p className="text-xs text-[#A9B5BC] truncate">{entry.winRate}% Win</p>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-semibold text-[#E8D6B5] shrink-0">
                  {entry.chips.toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#A9B5BC]">
            <span>Your Position</span>
            <span className="font-mono-num text-[#E8D6B5] inline-flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5" />#
              {leaderboard.find((e) => e.id === player.id)?.rank ?? '—'}
            </span>
          </div>
        </PhysicsCard>

        {/* Recent Activity */}
        <PhysicsCard className="xl:col-span-4 p-6" tiltStrength={3.5} magneticStrength={2}>
          <div className="mb-5">
            <p className="text-xs text-[#A9B5BC]">Session Ledger</p>
            <h2 className="font-display text-xl font-semibold text-[#E8D6B5]">Recent Activity</h2>
          </div>

          {activity.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-[#A9B5BC]">No hands played yet this session.</p>
              <p className="text-xs text-[#A9B5BC]/70">
                Join any open table above to record your first wager.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08]">
              {activity.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#E8D6B5] truncate">
                      {item.tableName}
                    </p>
                    <p className="text-xs text-[#A9B5BC] truncate">{item.summary}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono-num text-xs font-semibold ${
                        item.delta > 0
                          ? 'text-[#E8D6B5]'
                          : item.delta < 0
                            ? 'text-[#E44235]'
                            : 'text-[#A9B5BC]'
                      }`}
                    >
                      {item.delta > 0 ? `+${item.delta.toLocaleString()}` : item.delta.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-[#A9B5BC]/80 capitalize">{item.outcome}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PhysicsCard>
      </div>
    </div>
  );
}
