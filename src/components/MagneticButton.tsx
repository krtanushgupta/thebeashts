import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function MagneticButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  disabled,
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setFinePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setFinePointer(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.5 });

  const onMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!finePointer || prefersReduced || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    rawX.set(dx * 4);
    rawY.set(dy * 3.5);
  };

  const onMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const sizeClasses =
    size === 'lg'
      ? 'px-7 py-3.5 text-sm font-semibold min-h-[46px]'
      : size === 'sm'
        ? 'px-3.5 py-2 text-xs font-medium min-h-[38px]'
        : 'px-5 py-2.5 text-sm font-medium min-h-[42px]';

  const variantClasses =
    variant === 'primary'
      ? 'bg-[#E44235] text-[#FBF7F0] hover:bg-[#EA5448] border border-[#F59E96]/30 shadow-[0_12px_30px_-10px_rgba(228,66,53,0.55)]'
      : variant === 'secondary'
        ? 'bg-white/[0.08] text-[#E8D6B5] hover:bg-white/[0.14] border border-white/[0.18] backdrop-blur-md'
        : variant === 'danger'
          ? 'bg-[#E44235]/15 text-[#F28B82] hover:bg-[#E44235]/25 border border-[#E44235]/40'
          : 'bg-transparent text-[#A9B5BC] hover:text-[#E8D6B5] hover:bg-white/[0.06] border border-transparent';

  return (
    <motion.button
      ref={ref}
      disabled={disabled}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      whileTap={!disabled && !prefersReduced ? { scale: 0.97 } : undefined}
      style={{
        x: finePointer && !prefersReduced ? x : 0,
        y: finePointer && !prefersReduced ? y : 0,
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D6B5]/60 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${sizeClasses} ${variantClasses} ${className}`}
      {...(props as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}
