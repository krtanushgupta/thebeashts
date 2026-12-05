import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';

interface PhysicsCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
  floatDelay?: number;
  enableFloat?: boolean;
  tiltStrength?: number;
  magneticStrength?: number;
  accentGlow?: 'champagne' | 'red' | 'silver';
  'data-mascot-hint'?: string;
  'data-mascot-priority'?: 'normal' | 'game';
}

export function PhysicsCard({
  children,
  className = '',
  onClick,
  interactive = false,
  floatDelay = 0,
  enableFloat = false,
  tiltStrength = 7,
  magneticStrength = 5,
  accentGlow = 'champagne',
  'data-mascot-hint': mascotHint,
  'data-mascot-priority': mascotPriority,
}: PhysicsCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [canHoverPhysics, setCanHoverPhysics] = useState(false);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setCanHoverPhysics(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setCanHoverPhysics(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawMoveX = useMotionValue(0);
  const rawMoveY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(35);

  const springConfig = { stiffness: 240, damping: 24, mass: 0.75 };
  const rotateX = useSpring(rawRotateX, springConfig);
  const rotateY = useSpring(rawRotateY, springConfig);
  const x = useSpring(rawMoveX, springConfig);
  const y = useSpring(rawMoveY, springConfig);

  const glowColor =
    accentGlow === 'red'
      ? 'rgba(228, 66, 53, 0.18)'
      : accentGlow === 'silver'
        ? 'rgba(217, 197, 160, 0.18)'
        : 'rgba(232, 214, 181, 0.18)';

  const specularGradient = useMotionTemplate`radial-gradient(380px circle at ${glareX}% ${glareY}%, ${glowColor}, rgba(143, 112, 75, 0.06) 45%, transparent 75%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canHoverPhysics || prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const dx = px - 0.5;
    const dy = py - 0.5;

    rawRotateX.set(-dy * tiltStrength * 2);
    rawRotateY.set(dx * tiltStrength * 2);
    rawMoveX.set(dx * magneticStrength * 2);
    rawMoveY.set(dy * magneticStrength * 2);
    glareX.set(px * 100);
    glareY.set(py * 100);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current || prefersReduced) return;
    const rect = cardRef.current.getBoundingClientRect();
    glareX.set(((e.clientX - rect.left) / rect.width) * 100);
    glareY.set(((e.clientY - rect.top) / rect.height) * 100);
    setIsActive(true);
  };

  const handlePointerLeave = () => {
    setIsActive(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawMoveX.set(0);
    rawMoveY.set(0);
    glareX.set(50);
    glareY.set(35);
  };

  const isClickable = Boolean(onClick) || interactive;

  return (
    <motion.div
      ref={cardRef}
      onClick={onClick}
      data-mascot-hint={mascotHint}
      data-mascot-priority={mascotPriority}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => {
        if (canHoverPhysics && !prefersReduced) setIsActive(true);
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={() => {
        if (!canHoverPhysics) setIsActive(false);
      }}
      onPointerLeave={handlePointerLeave}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      animate={
        enableFloat && !prefersReduced && !isActive
          ? {
              y: [0, -5, 0],
              transition: {
                duration: 6.5,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: floatDelay,
              },
            }
          : undefined
      }
      whileTap={isClickable && !prefersReduced ? { scale: 0.985 } : undefined}
      style={{
        perspective: 1100,
        transformStyle: 'preserve-3d',
        rotateX: canHoverPhysics && !prefersReduced ? rotateX : 0,
        rotateY: canHoverPhysics && !prefersReduced ? rotateY : 0,
        x: canHoverPhysics && !prefersReduced ? x : 0,
        y: canHoverPhysics && !prefersReduced ? y : 0,
        touchAction: 'pan-y',
      }}
      className={`glass-panel liquid-border-sheen relative overflow-hidden rounded-2xl transition-colors duration-200 ${
        isClickable
          ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D6B5]/60'
          : ''
      } ${className}`}
    >
      {/* Pointer-tracked liquid specular reflection */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: specularGradient,
          opacity: isActive ? 1 : 0.35,
          filter: isActive && !prefersReduced ? 'url(#card-liquid-ripple)' : undefined,
        }}
      />

      {/* Subtle liquid-glass edge shimmer on hover/touch */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-px rounded-2xl transition-opacity duration-300 ${
          isActive ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          boxShadow: 'inset 0 0 28px rgba(232, 214, 181, 0.12)',
        }}
      />

      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
