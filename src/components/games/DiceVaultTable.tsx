import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { casinoApi } from '../../lib/api.ts';
import { playCasinoCue } from '../../lib/sound.ts';
import type { DiceRollResult, PlayerProfile } from '../../types/casino.ts';
import { MagneticButton } from '../MagneticButton.tsx';
import { PhysicsCard } from '../PhysicsCard.tsx';

interface DiceVaultTableProps {
  player: PlayerProfile;
  muted: boolean;
  onBalanceUpdate: (chips: number) => void;
}

const PIP_MAP: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function GlassDie({ value, rolling }: { value: number; rolling: boolean }) {
  const prefersReduced = useReducedMotion();
  const pips = PIP_MAP[value] || PIP_MAP[6];
  return (
    <motion.div
      animate={
        rolling && !prefersReduced
          ? { rotate: [0, -14, 14, -8, 0], scale: [1, 1.05, 0.96, 1] }
          : { rotate: 0, scale: 1 }
      }
      transition={{ duration: 0.42 }}
      className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border border-[#E8D6B5]/35 bg-gradient-to-br from-[#292522] via-[#171513] to-[#11100F] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.85)] p-4 grid grid-cols-3 grid-rows-3 gap-2 place-items-center"
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className={`w-3 h-3 rounded-full transition-opacity ${
            pips.includes(i) ? 'bg-[#E8D6B5] shadow-[0_0_8px_rgba(232,214,181,0.5)]' : 'opacity-0'
          }`}
        />
      ))}
    </motion.div>
  );
}

export function DiceVaultTable({ player, muted, onBalanceUpdate }: DiceVaultTableProps) {
  const [prediction, setPrediction] = useState<'under7' | 'over7' | 'lucky7' | 'doubles'>('over7');
  const [betAmount, setBetAmount] = useState(50);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<DiceRollResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRoll = async () => {
    setError(null);
    setRolling(true);
    playCasinoCue('deal', muted);
    try {
      const res = await casinoApi.rollDice(prediction, betAmount);
      setTimeout(() => {
        setResult(res.result);
        onBalanceUpdate(res.result.chips);
        setRolling(false);
        playCasinoCue(res.result.won ? 'win' : 'loss', muted);
      }, 420);
    } catch (err) {
      setRolling(false);
      setError(err instanceof Error ? err.message : 'Dice roll failed.');
    }
  };

  return (
    <PhysicsCard className="p-6 sm:p-8" tiltStrength={2} magneticStrength={1}>
      <div className="space-y-8">
        <div className="flex flex-col items-center justify-center py-6 rounded-2xl bg-[#11100F]/55 border border-white/[0.08] gap-5">
          <div className="flex items-center gap-6">
            <GlassDie value={result?.dieOne ?? 5} rolling={rolling} />
            <GlassDie value={result?.dieTwo ?? 4} rolling={rolling} />
          </div>
          <p className="font-mono-num text-sm text-[#A9B5BC]">
            {rolling
              ? 'Casting twin obsidian dice...'
              : result
                ? `Total Cast: ${result.total} (${result.dieOne} + ${result.dieTwo})`
                : 'Select a prediction below and cast'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              { id: 'under7', label: 'Under 7 (2×)', desc: 'Totals 2 through 6' },
              { id: 'over7', label: 'Over 7 (2×)', desc: 'Totals 8 through 12' },
              { id: 'lucky7', label: 'Lucky 7 (5×)', desc: 'Exact sum of 7' },
              { id: 'doubles', label: 'Doubles (5.5×)', desc: 'Matching faces' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={rolling}
              onClick={() => {
                playCasinoCue('chip', muted);
                setPrediction(opt.id);
              }}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                prediction === opt.id
                  ? 'bg-[#E8D6B5]/15 border-[#E8D6B5] text-[#E8D6B5]'
                  : 'bg-white/[0.04] border-white/[0.14] text-[#A9B5BC] hover:text-[#E8D6B5] hover:bg-white/[0.07]'
              }`}
            >
              <p className="text-sm font-semibold text-[#E8D6B5]">{opt.label}</p>
              <p className="text-xs mt-1">{opt.desc}</p>
            </button>
          ))}
        </div>

        {result && !rolling && (
          <div
            className={`rounded-xl px-4 py-3 border text-sm flex flex-wrap items-center justify-between gap-2 ${
              result.won
                ? 'border-[#E8D6B5]/40 bg-[#E8D6B5]/10 text-[#E8D6B5]'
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
            {[25, 50, 100, 250, 500].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={rolling}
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
            disabled={rolling || player.chips < betAmount}
            onClick={handleRoll}
          >
            {rolling ? 'Rolling...' : `Cast Dice (${betAmount} Chips)`}
          </MagneticButton>
        </div>
      </div>
    </PhysicsCard>
  );
}
