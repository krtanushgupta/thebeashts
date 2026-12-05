import { useState } from 'react';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { GAME_CATALOG } from '../data/gameCatalog.ts';
import type { CasinoTable, PlayerProfile } from '../types/casino.ts';
import { AnimatedCounter } from './AnimatedCounter.tsx';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';
import { BaccaratTable } from './games/BaccaratTable.tsx';
import { BlackjackTable } from './games/BlackjackTable.tsx';
import { DiceVaultTable } from './games/DiceVaultTable.tsx';
import { RouletteTable } from './games/RouletteTable.tsx';

interface GameStageViewProps {
  player: PlayerProfile;
  table: CasinoTable;
  muted: boolean;
  onBalanceUpdate: (chips: number) => void;
  onLeaveTable: (tableId: string) => void;
}

export function GameStageView({
  player,
  table,
  muted,
  onBalanceUpdate,
  onLeaveTable,
}: GameStageViewProps) {
  const [showRules, setShowRules] = useState(false);
  const catalog = GAME_CATALOG.find((g) => g.slug === table.game) || GAME_CATALOG[0];

  return (
    <div className="space-y-6">
      {/* Top Game Stage Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onLeaveTable(table.id)}
            className="inline-flex items-center gap-1.5 text-xs text-[#A9B5BC] hover:text-[#E8D6B5] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Leave Table & Return to Salons
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
            {table.name}
          </h1>
          <p className="text-xs text-[#A9B5BC]">
            {table.code} · {table.dealerName} · Stakes {table.minBet}–{table.maxBet.toLocaleString()}{' '}
            Chips · {table.currentPlayers}/{table.maxPlayers} Seated
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div
            className="glass-panel-subtle rounded-xl px-4 py-2.5 flex items-baseline gap-2"
            data-mascot-hint="These are your virtual chips. Use them to participate in casino games!"
            data-mascot-priority="game"
          >
            <span className="text-xs text-[#A9B5BC]">Stack</span>
            <AnimatedCounter
              value={player.chips}
              className="text-lg font-semibold text-[#E8D6B5]"
            />
          </div>

          <MagneticButton
            variant="secondary"
            size="sm"
            onClick={() => setShowRules((v) => !v)}
            data-mascot-hint="Need help? I'll explain how this game works."
            data-mascot-priority="game"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {showRules ? 'Hide Rules' : 'Table Rules'}
          </MagneticButton>
        </div>
      </div>

      {/* Collapsible Rules & Payout Panel */}
      {showRules && (
        <PhysicsCard
          className="p-5"
          tiltStrength={2}
          magneticStrength={1}
          data-mascot-hint={`${catalog.title}: ${catalog.rulesSummary}`}
          data-mascot-priority="game"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-9 space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">
                {catalog.title} · House Rules
              </p>
              <p className="text-sm text-[#E8D6B5] leading-relaxed">{catalog.rulesSummary}</p>
            </div>
            <div className="md:col-span-3 md:text-right">
              <p className="text-xs text-[#A9B5BC]">Payout Structure</p>
              <p className="font-mono-num text-sm font-semibold text-[#E8D6B5]">
                {catalog.payoutHighlight}
              </p>
            </div>
          </div>
        </PhysicsCard>
      )}

      {/* Active Game Engine View */}
      {table.game === 'blackjack' && (
        <BlackjackTable
          player={player}
          table={table}
          muted={muted}
          onBalanceUpdate={onBalanceUpdate}
        />
      )}
      {table.game === 'roulette' && (
        <RouletteTable player={player} muted={muted} onBalanceUpdate={onBalanceUpdate} />
      )}
      {table.game === 'baccarat' && (
        <BaccaratTable player={player} muted={muted} onBalanceUpdate={onBalanceUpdate} />
      )}
      {table.game === 'dice' && (
        <DiceVaultTable player={player} muted={muted} onBalanceUpdate={onBalanceUpdate} />
      )}
    </div>
  );
}
