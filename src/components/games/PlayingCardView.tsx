import { motion, useReducedMotion } from 'motion/react';
import type { PlayingCard } from '../../types/casino.ts';

interface PlayingCardViewProps {
  card: PlayingCard;
  index: number;
}

const SUIT_SYMBOL: Record<PlayingCard['suit'], string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

export function PlayingCardView({ card, index }: PlayingCardViewProps) {
  const prefersReduced = useReducedMotion();
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';

  if (card.hidden) {
    return (
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: -12, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="w-20 h-28 sm:w-24 sm:h-34 rounded-xl border border-white/[0.2] bg-gradient-to-br from-[#292522] via-[#171513] to-[#11100F] shadow-xl flex items-center justify-center relative overflow-hidden shrink-0"
      >
        <div
          className="w-14 h-22 sm:w-16 sm:h-26 rounded-lg border border-[#E8D6B5]/25 flex items-center justify-center"
          style={{
            background:
              'repeating-linear-gradient(45deg, rgba(232,214,181,0.06) 0px, rgba(232,214,181,0.06) 2px, transparent 2px, transparent 8px)',
          }}
        >
          <span className="font-display text-xs tracking-widest text-[#E8D6B5]/70">FCN</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: -14, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.26, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className="w-20 h-28 sm:w-24 sm:h-34 rounded-xl border border-white/[0.24] bg-gradient-to-br from-[#211E1B] to-[#141311] shadow-[0_14px_32px_-12px_rgba(0,0,0,0.85)] p-2.5 flex flex-col justify-between shrink-0"
    >
      <div className="flex items-center justify-between leading-none">
        <span
          className={`font-mono-num text-sm sm:text-base font-bold ${
            isRed ? 'text-[#E44235]' : 'text-[#E8D6B5]'
          }`}
        >
          {card.rank}
        </span>
        <span className={`text-sm ${isRed ? 'text-[#E44235]' : 'text-[#A9B5BC]'}`}>
          {SUIT_SYMBOL[card.suit]}
        </span>
      </div>

      <div className="flex items-center justify-center">
        <span className={`text-2xl sm:text-3xl ${isRed ? 'text-[#E44235]' : 'text-[#E8D6B5]'}`}>
          {SUIT_SYMBOL[card.suit]}
        </span>
      </div>

      <div className="flex items-center justify-between leading-none rotate-180">
        <span
          className={`font-mono-num text-sm sm:text-base font-bold ${
            isRed ? 'text-[#E44235]' : 'text-[#E8D6B5]'
          }`}
        >
          {card.rank}
        </span>
        <span className={`text-sm ${isRed ? 'text-[#E44235]' : 'text-[#A9B5BC]'}`}>
          {SUIT_SYMBOL[card.suit]}
        </span>
      </div>
    </motion.div>
  );
}
