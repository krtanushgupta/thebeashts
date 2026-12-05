import { useState } from 'react';
import { casinoApi } from '../../lib/api.ts';
import { playCasinoCue } from '../../lib/sound.ts';
import type { BlackjackSession, CasinoTable, PlayerProfile } from '../../types/casino.ts';
import { MagneticButton } from '../MagneticButton.tsx';
import { PhysicsCard } from '../PhysicsCard.tsx';
import { PlayingCardView } from './PlayingCardView.tsx';

interface BlackjackTableProps {
  player: PlayerProfile;
  table: CasinoTable;
  muted: boolean;
  onBalanceUpdate: (chips: number) => void;
}

const CHIP_AMOUNTS = [50, 100, 250, 500];

export function BlackjackTable({ player, table, muted, onBalanceUpdate }: BlackjackTableProps) {
  const [bet, setBet] = useState(Math.max(table.minBet, 100));
  const [session, setSession] = useState<BlackjackSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDeal = async () => {
    setError(null);
    setBusy(true);
    playCasinoCue('deal', muted);
    try {
      const res = await casinoApi.startBlackjack(table.id, bet);
      setSession(res.session);
      onBalanceUpdate(res.session.chips);
      if (res.session.status === 'won' || res.session.status === 'blackjack') {
        playCasinoCue('win', muted);
      } else if (res.session.status === 'lost') {
        playCasinoCue('loss', muted);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start hand.');
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (action: 'hit' | 'stand' | 'double') => {
    if (!session) return;
    setError(null);
    setBusy(true);
    playCasinoCue('deal', muted);
    try {
      const res = await casinoApi.actBlackjack(session.sessionId, action);
      setSession(res.session);
      onBalanceUpdate(res.session.chips);
      if (res.session.status === 'won' || res.session.status === 'blackjack') {
        playCasinoCue('win', muted);
      } else if (res.session.status === 'lost') {
        playCasinoCue('loss', muted);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const isPlaying = session?.status === 'playing';
  const canDouble = isPlaying && session.playerHand.length === 2 && player.chips >= session.bet;

  return (
    <PhysicsCard className="p-6 sm:p-8" tiltStrength={2} magneticStrength={1}>
      <div className="space-y-8">
        {/* Dealer & Player Hands */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">Croupier Hand</p>
              <span className="font-mono-num text-sm font-semibold text-[#E8D6B5]">
                {session ? `Score ${session.dealerTotal}` : 'Waiting'}
              </span>
            </div>
            <div className="min-h-[144px] flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-[#11100F]/55 border border-white/[0.08]">
              {session ? (
                session.dealerHand.map((card, i) => (
                  <PlayingCardView key={`${card.suit}-${card.rank}-${i}`} card={card} index={i} />
                ))
              ) : (
                <p className="text-sm text-[#A9B5BC]">Place a stake and deal to open the shoe.</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">Your Hand</p>
              <span className="font-mono-num text-sm font-semibold text-[#E8D6B5]">
                {session ? `Score ${session.playerTotal}` : 'Ready'}
              </span>
            </div>
            <div className="min-h-[144px] flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-[#11100F]/55 border border-white/[0.08]">
              {session ? (
                session.playerHand.map((card, i) => (
                  <PlayingCardView key={`${card.suit}-${card.rank}-${i}`} card={card} index={i} />
                ))
              ) : (
                <p className="text-sm text-[#A9B5BC]">Cards will deal here with 3:2 natural payouts.</p>
              )}
            </div>
          </div>
        </div>

        {/* Status Announcement */}
        {session && (
          <div
            className={`rounded-xl px-4 py-3 border text-sm flex flex-wrap items-center justify-between gap-3 ${
              session.status === 'won' || session.status === 'blackjack'
                ? 'border-[#E8D6B5]/40 bg-[#E8D6B5]/10 text-[#E8D6B5]'
                : session.status === 'lost'
                  ? 'border-[#E44235]/40 bg-[#E44235]/10 text-[#F5A8A2]'
                  : 'border-white/[0.14] bg-white/[0.04] text-[#E8D6B5]'
            }`}
          >
            <span className="font-medium">{session.message}</span>
            <span className="font-mono-num text-xs">
              Stake {session.bet.toLocaleString()} Chips
              {session.payout > 0 ? ` · Returned ${session.payout.toLocaleString()}` : ''}
            </span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-[#E44235]/40 bg-[#E44235]/10 px-4 py-2.5 text-xs text-[#F5A8A2]">
            {error}
          </div>
        )}

        {/* Controls */}
        <div className="pt-5 border-t border-white/[0.1] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#A9B5BC] mr-1">Wager:</span>
            {CHIP_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={isPlaying || amt < table.minBet || amt > table.maxBet}
                onClick={() => {
                  playCasinoCue('chip', muted);
                  setBet(amt);
                }}
                className={`px-3.5 py-2 rounded-xl font-mono-num text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 ${
                  bet === amt
                    ? 'bg-[#E8D6B5] text-[#11100F] border-[#E8D6B5]'
                    : 'bg-white/[0.05] text-[#E8D6B5] border-white/[0.15] hover:bg-white/[0.1]'
                }`}
              >
                {amt}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isPlaying ? (
              <>
                <MagneticButton
                  variant="primary"
                  disabled={busy}
                  onClick={() => handleAction('hit')}
                >
                  Hit
                </MagneticButton>
                <MagneticButton
                  variant="secondary"
                  disabled={busy}
                  onClick={() => handleAction('stand')}
                >
                  Stand
                </MagneticButton>
                <MagneticButton
                  variant="secondary"
                  disabled={busy || !canDouble}
                  onClick={() => handleAction('double')}
                >
                  Double Down
                </MagneticButton>
              </>
            ) : (
              <MagneticButton
                variant="primary"
                size="lg"
                disabled={busy || player.chips < bet}
                onClick={handleDeal}
              >
                {busy ? 'Dealing...' : `Deal Hand (${bet} Chips)`}
              </MagneticButton>
            )}
          </div>
        </div>
      </div>
    </PhysicsCard>
  );
}
