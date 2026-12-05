import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  type MotionValue,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import type { TimeEra } from '../types/casino.ts';

interface DotMatrixTokenRevealProps {
  era: TimeEra;
  scrollProgress: MotionValue<number>;
  onExplore: () => void;
}

interface TokenParticle {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  dissolveDirX: number;
  dissolveDirY: number;
  dissolveSpeed: number;
  delay: number;
  size: number;
  color: string;
  alpha: number;
  twinklePhase: number;
}

interface MatrixMaskCell {
  nx: number; // 0..1 across width
  ny: number; // 0..1 across height
  jitter: number;
  colorIndex: number;
}

const PALETTE_NOW = ['#E8D6B5', '#D9C5A0', '#8F704B', '#E44235'];
const PALETTE_2077 = ['#00F5D4', '#F15BB5', '#FEE440', '#E8D6B5'];
const PALETTE_2010 = ['#93C5FD', '#E8D6B5', '#60A5FA', '#F59E0B'];
const PALETTE_1999 = ['#FFFF00', '#00FFFF', '#FF00FF', '#FFFFFF'];

function getEraPalette(era: TimeEra): string[] {
  if (era === '2077') return PALETTE_2077;
  if (era === '2010') return PALETTE_2010;
  if (era === '1999') return PALETTE_1999;
  return PALETTE_NOW;
}

function getEraMaskFill(era: TimeEra): string {
  if (era === '1999') return '#000080';
  if (era === '2010') return '#dce9f9';
  if (era === '2077') return '#05020d';
  return '#11100F';
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function buildTokenParticles(count: number, palette: string[]): TokenParticle[] {
  const particles: TokenParticle[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const rand = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  for (let i = 0; i < count; i++) {
    const r1 = rand(i + 1);
    const r2 = rand(i + 101);
    const r3 = rand(i + 203);

    let tx = 0;
    let ty = 0;
    let size = 1.6;
    let color = palette[0];
    let delay = 0;

    if (i < count * 0.34) {
      const idx = i;
      const total = Math.floor(count * 0.34);
      const angle = (idx / total) * Math.PI * 2;
      const ringRadius = 0.98 + (r1 - 0.5) * 0.05;
      tx = Math.cos(angle) * ringRadius;
      ty = Math.sin(angle) * ringRadius;
      size = idx % 4 === 0 ? 2.4 : 1.55;
      color = idx % 12 === 0 ? palette[3] : idx % 3 === 0 ? palette[2] : palette[0];
      delay = (idx % 12) * 0.025 + r2 * 0.25;
    } else if (i < count * 0.58) {
      const idx = i - Math.floor(count * 0.34);
      const total = Math.floor(count * 0.24);
      const angle = (idx / total) * Math.PI * 2;
      const ringRadius = 0.72 + (r1 - 0.5) * 0.045;
      tx = Math.cos(angle) * ringRadius;
      ty = Math.sin(angle) * ringRadius;
      size = 1.65;
      color = idx % 5 === 0 ? palette[1] : palette[2];
      delay = 0.16 + r2 * 0.35;
    } else {
      const idx = i - Math.floor(count * 0.58);
      const total = count - Math.floor(count * 0.58);
      const ratio = idx / Math.max(1, total - 1);
      const angle = idx * goldenAngle;
      const radius = ratio < 0.82 ? Math.sqrt(ratio / 0.82) * 0.64 : 1.08 + (ratio - 0.82) * 2.1;
      tx = Math.cos(angle) * radius;
      ty = Math.sin(angle) * radius;
      size = radius > 1.0 ? 1.25 : 1.7;
      color =
        radius > 1.0
          ? palette[2]
          : r3 > 0.88
            ? palette[3]
            : r1 > 0.45
              ? palette[0]
              : palette[1];
      delay = 0.08 + Math.min(0.65, radius * 0.38);
    }

    const cols = 20;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const rows = Math.ceil(count / cols);
    const sx = (col / Math.max(1, cols - 1) - 0.5) * 3.1 + (r1 - 0.5) * 0.18;
    const sy = (row / Math.max(1, rows - 1) - 0.5) * 2.4 + (r2 - 0.5) * 0.18;

    const len = Math.hypot(tx, ty) || 1;
    const angleJitter = (r3 - 0.5) * 0.7;
    const cosJ = Math.cos(angleJitter);
    const sinJ = Math.sin(angleJitter);
    const ux = tx / len;
    const uy = ty / len;

    particles.push({
      startX: sx,
      startY: sy,
      targetX: tx,
      targetY: ty,
      dissolveDirX: ux * cosJ - uy * sinJ,
      dissolveDirY: ux * sinJ + uy * cosJ,
      dissolveSpeed: 0.75 + r1 * 1.35,
      delay,
      size,
      color,
      alpha: 0.45 + r2 * 0.55,
      twinklePhase: r3 * Math.PI * 2,
    });
  }

  return particles;
}

function buildMatrixMaskGrid(cols: number, rows: number): MatrixMaskCell[] {
  const cells: MatrixMaskCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const seed = r * 97 + c * 31 + 7;
      const rand = Math.sin(seed * 12.9898) * 43758.5453;
      const frac = rand - Math.floor(rand);
      const radialDist = Math.hypot(c / Math.max(1, cols - 1) - 0.5, r / Math.max(1, rows - 1) - 0.5);
      cells.push({
        nx: (c + 0.5) / cols,
        ny: (r + 0.5) / rows,
        jitter: frac * 0.18 + (0.72 - radialDist) * 0.08,
        colorIndex: (r + c) % 7 === 0 ? 3 : (r * 3 + c) % 4 === 0 ? 2 : (r + c) % 2 === 0 ? 0 : 1,
      });
    }
  }
  return cells;
}

export function DotMatrixTokenReveal({
  era,
  scrollProgress,
  onExplore,
}: DotMatrixTokenRevealProps) {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tokenRef = useRef<HTMLDivElement | null>(null);

  const [isInteracting, setIsInteracting] = useState(false);
  const [ripplePulse, setRipplePulse] = useState(0);

  const canvasPointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });

  // Keep latest scroll progress in ref with zero React re-renders on scroll
  const scrollProgressRef = useRef(0);
  useEffect(() => {
    scrollProgressRef.current = scrollProgress.get();
    return scrollProgress.on('change', (latest) => {
      scrollProgressRef.current = latest;
    });
  }, [scrollProgress]);

  // Coordinated layered depth transforms as the incoming hero glides up & over
  const stageScale = useTransform(scrollProgress, [0, 1], [1, 0.9]);
  const stageY = useTransform(scrollProgress, [0, 1], [0, -28]);
  const stageContentOpacity = useTransform(scrollProgress, [0, 0.18, 0.92, 1], [1, 1, 0.14, 0]);
  const scrollHintOpacity = useTransform(scrollProgress, [0, 0.2], [1, 0]);
  const scrollHintY = useTransform(scrollProgress, [0, 0.2], [0, 14]);

  // 3D Token spring tilt & proximity glare
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawShiftX = useMotionValue(0);
  const rawShiftY = useMotionValue(0);
  const rawGlareX = useMotionValue(34);
  const rawGlareY = useMotionValue(28);

  const rotateX = useSpring(rawRotateX, { stiffness: 190, damping: 20, mass: 0.7 });
  const rotateY = useSpring(rawRotateY, { stiffness: 190, damping: 20, mass: 0.7 });
  const shiftX = useSpring(rawShiftX, { stiffness: 160, damping: 22 });
  const shiftY = useSpring(rawShiftY, { stiffness: 160, damping: 22 });
  const glareX = useSpring(rawGlareX, { stiffness: 140, damping: 24 });
  const glareY = useSpring(rawGlareY, { stiffness: 140, damping: 24 });

  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 248, 232, 0.42) 0%, rgba(232, 214, 181, 0.16) 28%, rgba(228, 66, 53, 0.08) 52%, transparent 72%)`;

  const palette = useMemo(() => getEraPalette(era), [era]);
  const maskFillColor = useMemo(() => getEraMaskFill(era), [era]);
  const milledNotches = useMemo(() => Array.from({ length: 48 }, (_, idx) => idx * 7.5), []);

  // Scroll-synchronized Dot-Matrix Formation + SectionFlow Dot-Pattern Dissolve Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isCompactViewport = window.innerWidth < 640;
    const particles = buildTokenParticles(isCompactViewport ? 185 : 300, palette);
    const cols = isCompactViewport ? 15 : 26;
    const rows = isCompactViewport ? 11 : 16;
    const maskCells = buildMatrixMaskGrid(cols, rows);

    let width = 0;
    let height = 0;
    let dpr = 1;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    window.addEventListener('resize', updateSize);

    const startMs = performance.now();
    let rafId = 0;

    const drawFrame = (nowMs: number) => {
      const elapsedSec = prefersReduced ? 3.0 : (nowMs - startMs) / 1000;
      const sp = clamp01(scrollProgressRef.current);

      ctx.clearRect(0, 0, width, height);

      // Skip drawing work once outgoing section is completely covered by the rising hero
      if (sp >= 0.995 && elapsedSec > 1.8) {
        if (!prefersReduced) {
          rafId = window.requestAnimationFrame(drawFrame);
        }
        return;
      }

      const cx = width * 0.5;
      const cy = height * 0.47;
      const tokenRadius = Math.min(width, height) * (width < 640 ? 0.34 : 0.255);
      const ptrPxX = canvasPointerRef.current.x * width;
      const ptrPxY = canvasPointerRef.current.y * height;
      const ptrActive = !prefersReduced && canvasPointerRef.current.active;

      // Ambient warm champagne/crimson glow behind the token
      const formationGlowAlpha = Math.min(1, elapsedSec / 1.4) * (1 - sp);
      if (formationGlowAlpha > 0.01) {
        const bgGrad = ctx.createRadialGradient(
          cx,
          cy,
          tokenRadius * 0.2,
          cx,
          cy,
          tokenRadius * 1.65,
        );
        bgGrad.addColorStop(0, `rgba(143, 112, 75, ${0.15 * formationGlowAlpha})`);
        bgGrad.addColorStop(0.55, `rgba(228, 66, 53, ${0.05 * formationGlowAlpha})`);
        bgGrad.addColorStop(1, 'rgba(9, 8, 7, 0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 1. Token formation & radial scatter particles
      const scatterProgress = clamp01((sp - 0.08) / 0.85);
      const dissolveEase = Math.pow(scatterProgress, 1.2);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const localT = prefersReduced
          ? 1
          : clamp01((elapsedSec - p.delay) / 1.25);
        const assemble = easeOutCubic(localT);

        const shimmer = prefersReduced
          ? 1
          : 0.8 + 0.2 * Math.sin(elapsedSec * 2.1 + p.twinklePhase);
        const revealAlpha = localT <= 0 ? 0.08 : 0.14 + assemble * p.alpha * 0.86;
        const scrollFade = Math.max(0, 1 - sp * 1.15);
        const alpha = revealAlpha * shimmer * scrollFade;

        if (alpha <= 0.01) continue;

        const normX = p.startX + (p.targetX - p.startX) * assemble;
        const normY = p.startY + (p.targetY - p.startY) * assemble;

        const scatter = dissolveEase * p.dissolveSpeed * 1.15;
        let px = cx + (normX + p.dissolveDirX * scatter) * tokenRadius;
        let py = cy + (normY + p.dissolveDirY * scatter) * tokenRadius - sp * 32;

        if (!prefersReduced && localT > 0.65) {
          const orbit = (localT - 0.65) * 2.8;
          px += Math.cos(elapsedSec * 0.9 + p.twinklePhase) * orbit;
          py += Math.sin(elapsedSec * 0.8 + p.twinklePhase) * orbit;
        }

        if (ptrActive) {
          const dx = px - ptrPxX;
          const dy = py - ptrPxY;
          const dist = Math.hypot(dx, dy);
          const influenceRadius = tokenRadius * 0.95;
          if (dist > 1 && dist < influenceRadius) {
            const strength = (1 - dist / influenceRadius) * (1 - dist / influenceRadius);
            const rippleWave = Math.sin(dist * 0.055 - elapsedSec * 5.0) * 6.5;
            px += (dx / dist) * (strength * 18 + rippleWave * strength);
            py += (dy / dist) * (strength * 18 + rippleWave * strength);
          }
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.size * (0.8 + assemble * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. SectionFlow-style Scroll-Driven Dot-Matrix Dissolve Mask Sweep
      // Gradually introduces growing champagne/bronze/crimson & obsidian dots synced bottom-to-top with rising hero
      if (sp > 0.015) {
        const cellW = width / cols;
        const cellH = height / rows;
        const maxRadius = Math.hypot(cellW, cellH) * 0.62;

        for (let i = 0; i < maskCells.length; i++) {
          const cell = maskCells[i];
          // Bottom rows dissolve first (ny ~ 1) as the rising hero meets them, sweeping upward cleanly
          const bottomUpPos = 1 - cell.ny;
          const threshold = bottomUpPos * 0.72 + cell.jitter * 0.35;
          const cellProgress = clamp01((sp * 1.18 - threshold * 0.82) / 0.38);

          if (cellProgress <= 0.01) continue;

          const x = cell.nx * width;
          const y = cell.ny * height;

          // Leading champagne/bronze/crimson halo dot right at the dissolve threshold
          if (cellProgress < 0.88) {
            const ringAlpha = Math.sin(cellProgress * Math.PI) * 0.78;
            const ringRadius = maxRadius * Math.min(1, cellProgress * 1.15);
            ctx.globalAlpha = ringAlpha;
            ctx.fillStyle = palette[cell.colorIndex];
            ctx.beginPath();
            ctx.arc(x, y, Math.max(1.5, ringRadius * 0.56), 0, Math.PI * 2);
            ctx.fill();
          }

          // Expanding dark mask circle that cleanly dissolves the outgoing stage behind the rising layer
          if (cellProgress > 0.14) {
            const maskScale = easeOutCubic(clamp01((cellProgress - 0.14) / 0.86));
            ctx.globalAlpha = clamp01(maskScale * 1.05);
            ctx.fillStyle = maskFillColor;
            ctx.beginPath();
            ctx.arc(x, y, maxRadius * maskScale, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    const unsubScroll = prefersReduced
      ? scrollProgress.on('change', () => drawFrame(performance.now()))
      : undefined;

    return () => {
      window.removeEventListener('resize', updateSize);
      if (unsubScroll) unsubScroll();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [maskFillColor, palette, prefersReduced, scrollProgress]);

  const updatePointerTilt = (clientX: number, clientY: number) => {
    if (prefersReduced || !stageRef.current || !tokenRef.current) return;

    const stageRect = stageRef.current.getBoundingClientRect();
    canvasPointerRef.current = {
      x: (clientX - stageRect.left) / Math.max(1, stageRect.width),
      y: (clientY - stageRect.top) / Math.max(1, stageRect.height),
      active: true,
    };

    const rect = tokenRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const distance = Math.hypot(dx, dy);
    const maxRadius = rect.width * 1.45;

    if (distance < maxRadius) {
      const nx = Math.max(-1, Math.min(1, dx / (rect.width * 0.65)));
      const ny = Math.max(-1, Math.min(1, dy / (rect.height * 0.65)));
      const proximity = Math.max(0, 1 - distance / maxRadius);

      rawRotateY.set(nx * 14);
      rawRotateX.set(-ny * 14);
      rawShiftX.set(nx * 10 * proximity);
      rawShiftY.set(ny * 10 * proximity);
      rawGlareX.set(50 + nx * 32);
      rawGlareY.set(50 + ny * 32);
    } else {
      rawRotateX.set(0);
      rawRotateY.set(0);
      rawShiftX.set(0);
      rawShiftY.set(0);
      rawGlareX.set(34);
      rawGlareY.set(28);
    }
  };

  const resetPointerTilt = () => {
    canvasPointerRef.current.active = false;
    setIsInteracting(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawShiftX.set(0);
    rawShiftY.set(0);
    rawGlareX.set(34);
    rawGlareY.set(28);
  };

  const triggerLiquidRipple = (clientX: number, clientY: number) => {
    updatePointerTilt(clientX, clientY);
    setIsInteracting(true);
    setRipplePulse((n) => n + 1);
  };

  const stageBackdropClass =
    era === '1999'
      ? 'bg-[#000046]'
      : era === '2010'
        ? 'bg-[#0c1628]'
        : era === '2077'
          ? 'bg-[#05020d]'
          : 'bg-[#080706]';

  return (
    <section
      ref={stageRef}
      aria-label="Interactive arcade token opening experience"
      onPointerMove={(e) => updatePointerTilt(e.clientX, e.clientY)}
      onPointerLeave={resetPointerTilt}
      onPointerCancel={resetPointerTilt}
      className={`sticky top-16 z-10 h-[calc(100svh-4rem)] w-full overflow-hidden flex flex-col items-center justify-center ${stageBackdropClass}`}
      style={{ touchAction: 'pan-y' }}
    >
      {/* Coordinated Depth Layer for Outgoing Content during Handoff */}
      <motion.div
        style={
          prefersReduced
            ? { opacity: stageContentOpacity }
            : {
                scale: stageScale,
                y: stageY,
                opacity: stageContentOpacity,
              }
        }
        className="relative z-10 w-full h-full flex flex-col items-center justify-center"
      >
        {/* Top Subtle Overline */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 mb-5 sm:mb-7 text-center px-5 pointer-events-none"
        >
          <p className="text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#D9C5A0]/85">
            THE BEASHTS · VIRTUAL MINT EDITION
          </p>
        </motion.div>

        {/* Central Interactive 3D Metallic Arcade Token */}
        <div style={{ perspective: 1100 }} className="relative z-10 flex items-center justify-center px-4">
          <motion.div
            ref={tokenRef}
            initial={prefersReduced ? false : { opacity: 0, scale: 0.84 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.05, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            style={
              prefersReduced
                ? undefined
                : {
                    rotateX,
                    rotateY,
                    x: shiftX,
                    y: shiftY,
                    transformStyle: 'preserve-3d',
                  }
            }
            onPointerEnter={(e) => {
              setIsInteracting(true);
              updatePointerTilt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!isInteracting) setIsInteracting(true);
              updatePointerTilt(e.clientX, e.clientY);
            }}
            onPointerDown={(e) => triggerLiquidRipple(e.clientX, e.clientY)}
            onPointerUp={() => setIsInteracting(false)}
            onPointerLeave={resetPointerTilt}
            onPointerCancel={resetPointerTilt}
            data-mascot-hint="Move your cursor or finger across this bronze arcade token to tilt, bend its liquid surface, and illuminate its metallic crest."
            className="relative w-60 h-60 sm:w-72 sm:h-72 md:w-[320px] md:h-[320px] rounded-full cursor-grab active:cursor-grabbing select-none"
          >
            {/* Ambient soft bronze-crimson floor shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-6 rounded-full blur-2xl opacity-75 transition-opacity duration-300"
              style={{
                background: isInteracting
                  ? 'radial-gradient(circle, rgba(232,214,181,0.28) 0%, rgba(228,66,53,0.16) 45%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(143,112,75,0.24) 0%, rgba(17,16,15,0.85) 68%, transparent 80%)',
                transform: 'translateZ(-28px)',
              }}
            />

            {/* Milled Bronze Outer Coin Body */}
            <div
              className="relative w-full h-full rounded-full p-[10px] sm:p-3 transition-shadow duration-300"
              style={{
                background:
                  'conic-gradient(from 28deg at 50% 50%, #F7EFE1 0deg, #8F704B 52deg, #4B3721 115deg, #D9C5A0 172deg, #8F704B 230deg, #362819 292deg, #E8D6B5 335deg, #F7EFE1 360deg)',
                boxShadow: isInteracting
                  ? '0 32px 72px -14px rgba(0, 0, 0, 0.92), 0 0 42px -10px rgba(232, 214, 181, 0.36), inset 0 2px 4px rgba(255, 250, 238, 0.72), inset 0 -4px 10px rgba(28, 19, 11, 0.85)'
                  : '0 26px 58px -16px rgba(0, 0, 0, 0.88), inset 0 2px 3px rgba(255, 250, 238, 0.55), inset 0 -3px 8px rgba(28, 19, 11, 0.8)',
                filter: !prefersReduced && isInteracting ? 'url(#card-liquid-ripple)' : undefined,
              }}
            >
              {/* Detailed Circular Engraved Edge Notches */}
              <svg
                aria-hidden="true"
                viewBox="0 0 320 320"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                <g>
                  {milledNotches.map((deg) => (
                    <line
                      key={deg}
                      x1="160"
                      y1="4"
                      x2="160"
                      y2="13"
                      stroke="rgba(35, 24, 14, 0.7)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      transform={`rotate(${deg} 160 160)`}
                    />
                  ))}
                </g>
                <circle
                  cx="160"
                  cy="160"
                  r="146"
                  fill="none"
                  stroke="rgba(255, 244, 222, 0.35)"
                  strokeWidth="1"
                />
              </svg>

              {/* Recessed Champagne/Obsidian Engraved Face */}
              <div
                className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center border border-[#4B3721]/85"
                style={{
                  background:
                    'radial-gradient(circle at 38% 32%, #3A2D20 0%, #231B14 48%, #15110E 84%, #0E0B09 100%)',
                  boxShadow:
                    'inset 0 8px 22px rgba(0, 0, 0, 0.85), inset 0 -2px 8px rgba(232, 214, 181, 0.22)',
                }}
              >
                {/* Layered Circular Borders + Curved Embossed Typography */}
                <svg
                  viewBox="0 0 300 300"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  aria-hidden="true"
                >
                  <defs>
                    <path
                      id="tokenRingTop"
                      d="M 150, 150 m -108, 0 a 108,108 0 1,1 216,0 a 108,108 0 1,1 -216,0"
                    />
                    <linearGradient id="bronzeEmboss" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#F8F0DF" />
                      <stop offset="45%" stopColor="#D9C5A0" />
                      <stop offset="100%" stopColor="#8F704B" />
                    </linearGradient>
                  </defs>

                  <circle
                    cx="150"
                    cy="150"
                    r="134"
                    fill="none"
                    stroke="rgba(228, 66, 53, 0.52)"
                    strokeWidth="1.2"
                    strokeDasharray="6 4"
                  />
                  <circle
                    cx="150"
                    cy="150"
                    r="126"
                    fill="none"
                    stroke="url(#bronzeEmboss)"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="150"
                    cy="150"
                    r="92"
                    fill="none"
                    stroke="rgba(232, 214, 181, 0.28)"
                    strokeWidth="1"
                  />
                  <circle
                    cx="150"
                    cy="150"
                    r="86"
                    fill="none"
                    stroke="rgba(0, 0, 0, 0.72)"
                    strokeWidth="1.5"
                  />

                  <text
                    fill="url(#bronzeEmboss)"
                    fontSize="10.2"
                    fontWeight="700"
                    letterSpacing="4.6"
                    opacity="0.88"
                  >
                    <textPath href="#tokenRingTop" startOffset="4%">
                      THE BEASHTS · FEST CASINO NIGHT · ADMIT ONE ·
                    </textPath>
                  </text>

                  <polygon points="150,52 154,58 150,64 146,58" fill="#E44235" opacity="0.85" />
                  <polygon points="150,236 154,242 150,248 146,242" fill="#E44235" opacity="0.85" />
                  <polygon points="52,150 58,146 64,150 58,154" fill="#E8D6B5" opacity="0.7" />
                  <polygon points="236,150 242,146 248,150 242,154" fill="#E8D6B5" opacity="0.7" />
                </svg>

                {/* Center Medallion Crest */}
                <div
                  className="relative z-10 w-[52%] h-[52%] rounded-full flex flex-col items-center justify-center text-center border border-[#E8D6B5]/30"
                  style={{
                    background:
                      'conic-gradient(from 140deg at 50% 50%, #C6A77C 0deg, #8F704B 72deg, #2D2319 145deg, #E8D6B5 218deg, #7C5F3D 290deg, #C6A77C 360deg)',
                    boxShadow:
                      '0 10px 26px rgba(0,0,0,0.85), inset 0 2px 4px rgba(255, 248, 232, 0.6), inset 0 -3px 8px rgba(24, 17, 11, 0.85)',
                  }}
                >
                  <div
                    className="w-[86%] h-[86%] rounded-full flex flex-col items-center justify-center border border-[#1B1510]/80"
                    style={{
                      background:
                        'radial-gradient(circle at 35% 30%, #3E3022 0%, #211912 65%, #120E0B 100%)',
                      boxShadow: 'inset 0 4px 12px rgba(0, 0, 0, 0.82)',
                    }}
                  >
                    <span
                      className="font-mono-num text-[9px] sm:text-[10px] tracking-[0.26em] text-[#D9C5A0]/80 uppercase"
                      style={{ textShadow: '0 1px 1px rgba(0,0,0,0.9)' }}
                    >
                      TOKEN NO. 01
                    </span>
                    <span
                      className="mt-0.5 font-display text-3xl sm:text-4xl font-bold tracking-[0.06em] liquid-chrome-text"
                      style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.85))' }}
                    >
                      BSH
                    </span>
                    <span className="mt-1 h-[1.5px] w-8 bg-gradient-to-r from-transparent via-[#E44235] to-transparent" />
                    <span className="mt-1 font-mono-num text-[9px] sm:text-[10px] tracking-[0.18em] text-[#E8D6B5]/85">
                      2,500 CHIPS
                    </span>
                  </div>
                </div>

                {/* Liquid Optical Distortion Refraction Layer active during pointer/touch interaction */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-300"
                  style={{
                    opacity: isInteracting ? 0.55 : 0.08,
                    filter: prefersReduced ? undefined : 'url(#liquid-glass-refract)',
                    background:
                      'radial-gradient(circle at 48% 48%, rgba(232, 214, 181, 0.22), rgba(143, 112, 75, 0.1) 52%, transparent 74%)',
                    mixBlendMode: 'screen',
                  }}
                />

                {/* Pointer-Tracked Metallic Specular Reflection */}
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full mix-blend-screen transition-opacity duration-300"
                  style={{
                    background: glareBackground,
                    opacity: isInteracting ? 0.95 : 0.58,
                  }}
                />

                {/* Liquid Ripple Ring Burst on Click / Tap */}
                {!prefersReduced && ripplePulse > 0 && (
                  <motion.span
                    key={ripplePulse}
                    aria-hidden="true"
                    initial={{ scale: 0.25, opacity: 0.72 }}
                    animate={{ scale: 1.32, opacity: 0 }}
                    transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-4 rounded-full border-2 border-[#E8D6B5]/70 shadow-[0_0_24px_rgba(228,66,53,0.45)]"
                  />
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Subtle Subtitle Below Token */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 mt-6 sm:mt-8 text-center px-5 pointer-events-none"
        >
          <p className="font-display text-sm sm:text-base tracking-[0.12em] uppercase text-[#E8D6B5]/90">
            FEST CASINO NIGHT
          </p>
          <p className="mt-1 text-xs text-[#A9B5BC]/80">
            Hover or touch the bronze token to inspect the mint
          </p>
        </motion.div>

        {/* Scroll-Based Transition Indicator */}
        <motion.button
          type="button"
          onClick={onExplore}
          style={
            prefersReduced
              ? undefined
              : { opacity: scrollHintOpacity, y: scrollHintY }
          }
          className="relative z-10 mt-8 sm:mt-10 mb-14 sm:mb-6 inline-flex items-center gap-2 px-4 py-2 text-[11px] sm:text-xs font-mono-num tracking-[0.24em] uppercase text-[#D9C5A0]/85 hover:text-[#E8D6B5] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>SCROLL TO EXPLORE</span>
          <motion.span
            aria-hidden="true"
            animate={prefersReduced ? undefined : { y: [0, 4] }}
            transition={
              prefersReduced
                ? undefined
                : {
                    type: 'tween',
                    duration: 1.1,
                    repeat: Infinity,
                    repeatType: 'reverse',
                    ease: 'easeInOut',
                  }
            }
            className="text-[#E44235]"
          >
            ↓
          </motion.span>
        </motion.button>
      </motion.div>

      {/* Canvas Overlay: Dot-Matrix Token Particles + SectionFlow Scroll-Driven Dot Dissolve */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full block z-20"
      />
    </section>
  );
}
