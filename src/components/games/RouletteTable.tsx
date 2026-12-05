import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { casinoApi } from '../../lib/api.ts';
import { playCasinoCue } from '../../lib/sound.ts';
import type { PlayerProfile, RouletteSpinResult } from '../../types/casino.ts';
import { MagneticButton } from '../MagneticButton.tsx';
import { PhysicsCard } from '../PhysicsCard.tsx';

interface RouletteTableProps {
  player: PlayerProfile;
  muted: boolean;
  onBalanceUpdate: (chips: number) => void;
}

const OUTSIDE_BETS = [
  { id: 'red', label: 'Red (1:1)' },
  { id: 'black', label: 'Black (1:1)' },
  { id: 'even', label: 'Even (1:1)' },
  { id: 'odd', label: 'Odd (1:1)' },
  { id: 'low', label: '1–18 (1:1)' },
  { id: 'high', label: '19–36 (1:1)' },
  { id: 'dozen1', label: '1st 12 (2:1)' },
  { id: 'dozen2', label: '2nd 12 (2:1)' },
  { id: 'dozen3', label: '3rd 12 (2:1)' },
];

const RED_SET = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export function RouletteTable({ player, muted, onBalanceUpdate }: RouletteTableProps) {
  const prefersReduced = useReducedMotion();
  const [betType, setBetType] = useState<string>('red');
  const [straightNumber, setStraightNumber] = useState<number>(17);
  const [betAmount, setBetAmount] = useState<number>(100);
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [result, setResult] = useState<RouletteSpinResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSpin = async () => {
    setError(null);
    setSpinning(true);
    playCasinoCue('deal', muted);
    setWheelAngle((prev) => prev + 720 + Math.floor(Math.random() * 360));
    try {
      const res = await casinoApi.spinRoulette(
        betType,
        betAmount,
        betType === 'straight' ? straightNumber : undefined,
      );
      setTimeout(
        () => {
          setResult(res.result);
          onBalanceUpdate(res.result.chips);
          setSpinning(false);
          playCasinoCue(res.result.won ? 'win' : 'loss', muted);
        },
        prefersReduced ? 50 : 650,
      );
    } catch (err) {
      setSpinning(false);
      setError(err instanceof Error ? err.message : 'Spin failed.');
    }
  };

  return (
    <PhysicsCard className="p-6 sm:p-8" tiltStrength={2} magneticStrength={1}>
      <div className="space-y-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Liquid Chrome Wheel Indicator */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center py-4">
            <motion.div
              animate={{ rotate: wheelAngle }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-full border-2 border-[#E8D6B5]/35 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)] flex items-center justify-center"
              style={{
                background:
                  'conic-gradient(from 0deg, #171513 0deg 20deg, #E44235 20deg 40deg, #171513 40deg 60deg, #E44235 60deg 80deg, #171513 80deg 100deg, #E44235 100deg 120deg, #292522 120deg 140deg, #E44235 140deg 160deg, #171513 160deg 180deg, #E8D6B5 180deg 190deg, #171513 190deg 210deg, #E44235 210deg 230deg, #171513 230deg 250deg, #E44235 250deg 270deg, #171513 270deg 290deg, #E44235 290deg 310deg, #171513 310deg 330deg, #E44235 330deg 350deg, #171513 350deg 360deg)',
              }}
            >
              <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-[#11100F] border border-white/[0.16] flex flex-col items-center justify-center text-center p-3">
                <span className="text-[11px] uppercase tracking-widest text-[#A9B5BC]">
                  {spinning ? 'Spinning' : 'Pocket'}
                </span>
                <span
                  className={`font-mono-num text-3xl sm:text-4xl font-bold mt-1 ${
                    result?.color === 'red'
                      ? 'text-[#E44235]'
                      : result?.color === 'green'
                        ? 'text-[#A9B5BC]'
                        : 'text-[#E8D6B5]'
                  }`}
                >
                  {spinning ? '••' : result ? result.number : '00'}
                </span>
                <span className="text-xs text-[#A9B5BC] capitalize mt-0.5">
                  {result && !spinning ? result.color : 'Ready'}
                </span>
              </div>
            </motion.div>
          </div>

          {/* Wager Selection Grid */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC] mb-2.5">
                Outside Wagers
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {OUTSIDE_BETS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      playCasinoCue('chip', muted);
                      setBetType(opt.id);
                    }}
                    className={`px-3 py-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      betType === opt.id
                        ? 'bg-[#E8D6B5] text-[#11100F] border-[#E8D6B5]'
                        : 'bg-white/[0.04] text-[#E8D6B5] border-white/[0.14] hover:bg-white/[0.09]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">
                  Straight Pocket (35:1)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playCasinoCue('chip', muted);
                    setBetType('straight');
                  }}
                  className={`text-xs font-medium cursor-pointer ${
                    betType === 'straight' ? 'text-[#E44235]' : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
                  }`}
                >
                  {betType === 'straight' ? `Selected #${straightNumber}` : 'Use Straight Number'}
                </button>
              </div>

              <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {Array.from({ length: 37 }, (_, n) => {
                  const isRed = RED_SET.has(n);
                  const active = betType === 'straight' && straightNumber === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={spinning}
                      onClick={() => {
                        playCasinoCue('chip', muted);
                        setBetType('straight');
                        setStraightNumber(n);
                      }}
                      className={`h-8 rounded-lg font-mono-num text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E8D6B5] text-[#11100F] border-[#E8D6B5]'
                          : isRed
                            ? 'bg-[#E44235]/20 text-[#F5C2BE] border-[#E44235]/35 hover:bg-[#E44235]/35'
                            : 'bg-white/[0.04] text-[#E8D6B5] border-white/[0.12] hover:bg-white/[0.1]'
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {result && !spinning && (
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
            <span className="text-xs text-[#A9B5BC] mr-1">Stake:</span>
            {[25, 50, 100, 250, 500].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={spinning}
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
            disabled={spinning || player.chips < betAmount}
            onClick={handleSpin}
          >
            {spinning ? 'Wheel Spinning...' : `Spin Wheel (${betAmount} Chips)`}
          </MagneticButton>
        </div>
      </div>
    </PhysicsCard>
  );
}
