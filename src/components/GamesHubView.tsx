import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GAME_CATALOG } from '../data/gameCatalog.ts';
import type { CasinoTable, GameSlug, PlayerProfile } from '../types/casino.ts';
import { LiquidImage } from './LiquidImage.tsx';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';

interface GamesHubViewProps {
  player: PlayerProfile;
  tables: CasinoTable[];
  onJoinTable: (table: CasinoTable) => void;
  onSelectGame: (slug: GameSlug) => void;
}

export function GamesHubView({
  player,
  tables,
  onJoinTable,
  onSelectGame,
}: GamesHubViewProps) {
  const [filter, setFilter] = useState<'all' | GameSlug>('all');

  const filteredTables =
    filter === 'all' ? tables : tables.filter((t) => t.game === filter);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
            Gaming Salons & Tables
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#E8D6B5]">
            Choose Your Table
          </h1>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.12]">
          {(['all', 'blackjack', 'roulette', 'baccarat', 'dice'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab
                  ? 'bg-white/[0.12] text-[#E8D6B5]'
                  : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
              }`}
            >
              {tab === 'all' ? 'All Salons' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Discipline Showcase Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {GAME_CATALOG.filter((g) => filter === 'all' || g.slug === filter).map((game, idx) => (
          <PhysicsCard
            key={game.slug}
            interactive
            onClick={() => onSelectGame(game.slug)}
            accentGlow={idx % 2 === 1 ? 'red' : 'champagne'}
            className="group"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 h-full">
              <div className="sm:col-span-5 relative min-h-[180px] overflow-hidden bg-gradient-to-br from-[#292522] to-[#11100F]">
                <LiquidImage
                  src={game.image}
                  alt={game.title}
                  className="w-full h-full"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#11100F]/70 via-transparent to-transparent" />
              </div>

              <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-[#A9B5BC]">{game.subtitle}</p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[#E8D6B5]">
                    {game.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#A9B5BC] leading-relaxed">
                    {game.rulesSummary}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/[0.09] flex items-center justify-between">
                  <span className="font-mono-num text-xs text-[#E8D6B5]">
                    {game.payoutHighlight}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#E44235]">
                    Enter Salon
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          </PhysicsCard>
        ))}
      </div>

      {/* Filtered Live Tables */}
      <PhysicsCard className="p-6" tiltStrength={3} magneticStrength={2}>
        <div className="mb-4">
          <h2 className="font-display text-xl font-semibold text-[#E8D6B5]">
            Live Floor Tables
          </h2>
          <p className="text-xs text-[#A9B5BC]">
            Select any open table to take a seat with your current chip bankroll.
          </p>
        </div>

        <div className="divide-y divide-white/[0.08]">
          {filteredTables.map((tbl) => {
            const isSeated = tbl.occupantIds.includes(player.id);
            const disabled = tbl.status === 'maintenance' || (tbl.status === 'occupied' && !isSeated);
            return (
              <div
                key={tbl.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-xs text-[#A9B5BC]">{tbl.code}</span>
                    <span className="text-sm font-semibold text-[#E8D6B5]">{tbl.name}</span>
                  </div>
                  <p className="text-xs text-[#A9B5BC]">
                    {tbl.dealerName} · Stakes {tbl.minBet}–{tbl.maxBet.toLocaleString()} Chips ·{' '}
                    {tbl.currentPlayers}/{tbl.maxPlayers} Seated
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span
                    className={`text-xs font-medium ${
                      tbl.status === 'open'
                        ? 'text-[#E8D6B5]'
                        : tbl.status === 'occupied'
                          ? 'text-[#E44235]'
                          : 'text-[#A9B5BC]/60'
                    }`}
                  >
                    {tbl.status === 'open'
                      ? 'Open'
                      : tbl.status === 'occupied'
                        ? 'Full'
                        : 'Maintenance'}
                  </span>

                  <MagneticButton
                    variant={isSeated ? 'primary' : 'secondary'}
                    size="sm"
                    disabled={disabled}
                    onClick={() => onJoinTable(tbl)}
                  >
                    {isSeated ? 'Resume Table' : 'Join Table'}
                  </MagneticButton>
                </div>
              </div>
            );
          })}
        </div>
      </PhysicsCard>
    </div>
  );
}
