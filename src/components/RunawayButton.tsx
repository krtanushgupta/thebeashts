import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useMascot } from '../context/MascotContext.tsx';

interface RunawayButtonProps {
  label: string;
  surrenderLabel?: string;
  onAction: () => void;
  disabled?: boolean;
  className?: string;
  size?: 'md' | 'lg';
  children?: React.ReactNode;
}

export function RunawayButton({
  label,
  surrenderLabel,
  onAction,
  disabled = false,
  className = '',
  size = 'lg',
  children,
}: RunawayButtonProps) {
  const { notifyRunawayChase, notifyRunawaySurrender } = useMascot();
  const prefersReduced = useReducedMotion();

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const lastEscapeTimeRef = useRef<number>(0);

  const [attempts, setAttempts] = useState(0);
  const [surrendered, setSurrendered] = useState(false);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [squish, setSquish] = useState(false);

  const triggerEscape = () => {
    if (disabled || surrendered) return;
    const now = Date.now();
    // Prevent a single pointer sweep from consuming multiple attempts at once
    if (now - lastEscapeTimeRef.current < 260) return;
    lastEscapeTimeRef.current = now;

    const next = attempts + 1;
    setAttempts(next);

    if (next >= 4) {
      setSurrendered(true);
      setOffset({ x: 0, y: 0 });
      notifyRunawaySurrender();
      return;
    }

    notifyRunawayChase(next);

    if (prefersReduced) {
      return;
    }

    // Calculate bounded safe offset so button never leaves viewport or overlaps header/edges
    const rect = btnRef.current?.getBoundingClientRect();
    const isNarrow = window.innerWidth < 640;
    const maxDx = isNarrow ? 54 : 118;
    const maxDy = isNarrow ? 34 : 52;

    const presets = [
      { x: maxDx, y: -maxDy * 0.75 },
      { x: -maxDx * 0.85, y: maxDy * 0.85 },
      { x: maxDx * 0.75, y: maxDy * 0.65 },
    ];
    let target = presets[(next - 1) % presets.length];

    if (rect) {
      const originLeft = rect.left - offset.x;
      const originTop = rect.top - offset.y;
      const minX = 16 - originLeft;
      const maxX = window.innerWidth - 16 - (originLeft + rect.width);
      const minY = 76 - originTop;
      const maxY = window.innerHeight - 28 - (originTop + rect.height);

      target = {
        x: Math.max(minX, Math.min(maxX, target.x)),
        y: Math.max(minY, Math.min(maxY, target.y)),
      };
    }

    setSquish(true);
    setOffset(target);
    window.setTimeout(() => setSquish(false), 130);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && !surrendered && !disabled) {
      triggerEscape();
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    // Keyboard activation (Tab + Enter/Space) produces detail === 0 -> NEVER block keyboard users!
    if (e.detail === 0) {
      onAction();
      return;
    }
    if (!surrendered) {
      // On touch or fast click before hover settled, trigger escape up to attempt 3; 4th surrenders
      triggerEscape();
      return;
    }
    onAction();
  };

  const sizeClasses =
    size === 'lg'
      ? 'px-7 py-3.5 text-sm font-semibold min-h-[46px]'
      : 'px-5 py-2.5 text-sm font-medium min-h-[42px]';

  return (
    <div className="relative inline-flex flex-col items-start gap-2">
      <motion.button
        ref={btnRef}
        type="button"
        data-runaway-btn="true"
        data-mascot-hint="Fair warning—this button dodges your first three approaches before surrendering on the fourth."
        disabled={disabled}
        onPointerEnter={handlePointerEnter}
        onClick={handleClick}
        animate={{
          x: offset.x,
          y: offset.y,
          scaleX: squish && !prefersReduced ? 1.12 : 1,
          scaleY: squish && !prefersReduced ? 0.9 : 1,
        }}
        transition={{
          type: 'spring',
          stiffness: 340,
          damping: 20,
          mass: 0.65,
        }}
        whileTap={!disabled && !prefersReduced ? { scale: 0.96 } : undefined}
        className={`relative inline-flex items-center justify-center gap-2 rounded-xl whitespace-nowrap shrink-0 bg-[#E44235] text-[#FBF7F0] hover:bg-[#EA5448] border border-[#E8D6B5]/40 shadow-[0_14px_34px_-10px_rgba(228,66,53,0.65)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D6B5]/80 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${sizeClasses} ${className}`}
      >
        {surrendered ? (
          <span>{surrenderLabel || `Fine. You win. · ${label}`}</span>
        ) : (
          <>
            <span>{label}</span>
            {children}
          </>
        )}
      </motion.button>

      {surrendered && (
        <span className="text-xs text-[#E8D6B5]/90">
          Fine. You win. Click now to proceed.
        </span>
      )}
    </div>
  );
}
