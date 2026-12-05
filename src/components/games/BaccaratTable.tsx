import { useState } from 'react';
import { casinoApi } from '../../lib/api.ts';
import { playCasinoCue } from '../../lib/sound.ts';
import type { BaccaratDealResult, PlayerProfile } from '../../types/casino.ts';
import { MagneticButton } from '../MagneticButton.tsx';
import { PhysicsCard } from '../PhysicsCard.tsx';
import { PlayingCardView } from './PlayingCardView.tsx';

interface BaccaratTableProps {
  player: PlayerProfile;
  muted: boolean;
  onBalanceUpdate: (chips: number) => void;
}

export function BaccaratTable({ player, muted, onBalanceUpdate }: BaccaratTableProps) {
  const [betSide, setBetSide] = useState<'player' | 'banker' | 'tie'>('player');
  const [betAmount, setBetAmount] = useState<number>(100);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BaccaratDealResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDeal = async () => {
    setError(null);
    setBusy(true);
    playCasinoCue('deal', muted);
    try {
      const res = await casinoApi.dealBaccarat(betSide, betAmount);
      setResult(res.result);
      onBalanceUpdate(res.result.chips);
      if (res.result.won) playCasinoCue('win', muted);
      else if (res.result.netDelta < 0) playCasinoCue('loss', muted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to deal Punto Banco hand.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PhysicsCard className="p-6 sm:p-8" tiltStrength={2} magneticStrength={1}>
      <div className="space-y-8">
        {/* Player vs Banker Zones */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">Player Hand</p>
              <span className="font-mono-num text-sm font-semibold text-[#E8D6B5]">
                {result ? `Total ${result.playerScore}` : 'Waiting'}
              </span>
            </div>
            <div className="min-h-[144px] flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-[#11100F]/55 border border-white/[0.08]">
              {result ? (
                result.playerHand.map((card, i) => (
                  <PlayingCardView key={`p-${i}-${card.rank}`} card={card} index={i} />
                ))
              ) : (
                <p className="text-sm text-[#A9B5BC]">Select Player, Banker, or Tie below to deal.</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">Banker Hand</p>
              <span className="font-mono-num text-sm font-semibold text-[#E8D6B5]">
                {result ? `Total ${result.bankerScore}` : 'Waiting'}
              </span>
            </div>
            <div className="min-h-[144px] flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-[#11100F]/55 border border-white/[0.08]">
              {result ? (
                result.bankerHand.map((card, i) => (
                  <PlayingCardView key={`b-${i}-${card.rank}`} card={card} index={i} />
                ))
              ) : (
                <p className="text-sm text-[#A9B5BC]">Natural 8 or 9 stands automatically.</p>
              )}
            </div>
          </div>
        </div>

        {/* Bet Target Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { id: 'player', label: 'Player (1:1)', desc: 'Full even-money payout' },
              { id: 'banker', label: 'Banker (0.95:1)', desc: '5% house commission' },
              { id: 'tie', label: 'Tie (8:1)', desc: 'Exact equal hand value' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={busy}
              onClick={() => {
                playCasinoCue('chip', muted);
                setBetSide(opt.id);
              }}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                betSide === opt.id
                  ? 'bg-[#E8D6B5]/15 border-[#E8D6B5] text-[#E8D6B5]'
                  : 'bg-white/[0.04] border-white/[0.14] text-[#A9B5BC] hover:text-[#E8D6B5] hover:bg-white/[0.07]'
              }`}
            >
              <p className="text-sm font-semibold text-[#E8D6B5]">{opt.label}</p>
              <p className="text-xs mt-1">{opt.desc}</p>
            </button>
          ))}
        </div>

        {result && (
          <div
            className={`rounded-xl px-4 py-3 border text-sm flex flex-wrap items-center justify-between gap-2 ${
              result.won
                ? 'border-[#E8D6B5]/40 bg-[#E8D6B5]/10 text-[#E8D6B5]'
                : result.netDelta === 0
                  ? 'border-white/[0.15] bg-white/[0.05] text-[#E8D6B5]'
                  : 'border-[#E44235]/40 bg-[#E44235]/10 text-[#F5A8A2]'
            }`}
          >
            <span>{result.message}</span>
            <span className="font-mono-num text-xs">
              Net {result.netDelta >= 0 ? `+${result.netDelta}` : result.netDelta} Chips
            </span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-[#E44235]/40 bg-[#E44235]/10 px-4 py-2.5 text-xs text-[#F5A8A2]">
            {error}
          </div>
        )}

        <div className="pt-5 border-t border-white/[0.1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#A9B5BC] mr-1">Wager:</span>
            {[100, 250, 500, 1000].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={busy}
                onClick={() => {
                  playCasinoCue('chip', muted);
                  setBetAmount(amt);
                }}
                className={`px-3.5 py-2 rounded-xl font-mono-num text-xs font-semibold border transition-colors cursor-pointer ${
                  betAmount === amt
                    ? 'bg-[#E8D6B5] text-[#11100F] border-[#E8D6B5]'
                    : 'bg-white/[0.05] text-[#E8D6B5] border-white/[0.15] hover:bg-white/[0.1]'
                }`}
              >
                {amt}
              </button>
            ))}
          </div>

          <MagneticButton
            variant="primary"
            size="lg"
            disabled={busy || player.chips < betAmount}
            onClick={handleDeal}
          >
            {busy ? 'Dealing...' : `Deal Punto Banco (${betAmount} Chips)`}
          </MagneticButton>
        </div>
      </div>
    </PhysicsCard>
  );
}
