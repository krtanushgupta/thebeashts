import { useEffect, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { type MascotMood, useMascot } from '../context/MascotContext.tsx';
import { useTimeMachine } from '../context/TimeMachineContext.tsx';

const MOOD_META: Record<
  MascotMood,
  { label: string; ringColor: string; eyeGlow: string }
> = {
  happy: {
    label: 'Happy',
    ringColor: 'rgba(232, 214, 181, 0.4)',
    eyeGlow: '#E8D6B5',
  },
  neutral: {
    label: 'Neutral',
    ringColor: 'rgba(169, 181, 188, 0.36)',
    eyeGlow: '#D9C5A0',
  },
  sad: {
    label: 'Sad',
    ringColor: 'rgba(148, 163, 184, 0.35)',
    eyeGlow: '#93C5FD',
  },
  bored: {
    label: 'Bored',
    ringColor: 'rgba(143, 112, 75, 0.35)',
    eyeGlow: '#A9B5BC',
  },
  missed_you: {
    label: 'Missed You',
    ringColor: 'rgba(217, 197, 160, 0.5)',
    eyeGlow: '#F7EFE1',
  },
  annoyed: {
    label: 'Annoyed',
    ringColor: 'rgba(228, 66, 53, 0.5)',
    eyeGlow: '#E44235',
  },
  smug: {
    label: 'Smug',
    ringColor: 'rgba(232, 214, 181, 0.58)',
    eyeGlow: '#FDE68A',
  },
};

export function MascotWidget() {
  const {
    mood,
    moodTransitionKey,
    comment,
    bubbleVisible,
    bubbleSource,
    assistMode,
    toggleAssistMode,
    dismissBubble,
    triggerComment,
  } = useMascot();
  const { era } = useTimeMachine();
  const prefersReduced = useReducedMotion();
  const [finePointer, setFinePointer] = useState(false);

  const rawHeadX = useMotionValue(0);
  const rawHeadY = useMotionValue(0);
  const headRotateY = useSpring(rawHeadX, { stiffness: 180, damping: 20 });
  const headRotateX = useSpring(rawHeadY, { stiffness: 180, damping: 20 });

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setFinePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setFinePointer(e.matches);
    mq.addEventListener('change', onChange);

    const onMove = (e: MouseEvent) => {
      if (!mq.matches || prefersReduced) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.78) * 26;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.82) * -20;
      rawHeadX.set(Math.max(-18, Math.min(18, nx)));
      rawHeadY.set(Math.max(-14, Math.min(14, ny)));
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('mousemove', onMove);
    };
  }, [prefersReduced, rawHeadX, rawHeadY]);

  const meta = MOOD_META[mood];

  const getTransitionAnimation = () => {
    if (prefersReduced) return {};
    if (mood === 'missed_you') {
      return {
        rotateY: [0, 360, 0],
        scale: [0.92, 1.12, 0.96, 1],
        y: [0, -14, 0],
        transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] as const },
      };
    }
    if (mood === 'annoyed') {
      return {
        x: [0, -6, 6, -5, 4, 0],
        scaleX: [1, 1.08, 0.94, 1],
        scaleY: [1, 0.92, 1.06, 1],
        transition: { duration: 0.48, ease: 'easeInOut' as const },
      };
    }
    if (mood === 'sad') {
      return {
        y: [0, 5, 3],
        rotateZ: [0, -5, -3],
        scaleY: [1, 0.94, 0.97],
        transition: { duration: 0.65, ease: 'easeOut' as const },
      };
    }
    if (mood === 'bored') {
      return {
        rotateZ: [0, -9, -6],
        scaleY: [1, 0.9, 0.96],
        scaleX: [1, 1.06, 1.02],
        y: [0, 4, 2],
        transition: { duration: 0.65, ease: 'easeOut' as const },
      };
    }
    if (mood === 'smug') {
      return {
        rotateZ: [0, 7, 4],
        y: [0, -5, -2],
        scale: [0.97, 1.06, 1.01],
        transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
      };
    }
    if (mood === 'neutral') {
      return {
        y: [0, -4, 0],
        scale: [0.98, 1.03, 1],
        transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const },
      };
    }
    return {
      y: [0, -8, 0],
      scale: [0.95, 1.06, 1],
      transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
    };
  };

  const mascotName =
    era === '1999'
      ? 'Barnaby.exe'
      : era === '2010'
        ? 'BarnabyHD'
        : era === '2077'
          ? 'BARNABY-X77'
          : 'Barnaby';

  const headerTag =
    bubbleSource === 'game_assist'
      ? `${mascotName} · Game Guide`
      : bubbleSource === 'assist'
        ? `${mascotName} · Contextual Guide`
        : bubbleSource === 'roast'
          ? `${mascotName} · ${meta.label}`
          : bubbleSource === 'recommendation'
            ? `${mascotName} · Recommendation`
            : `${mascotName} · ${meta.label}`;

  return (
    <div
      data-mascot-widget="true"
      className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 sm:flex-row sm:items-end sm:gap-3 max-w-[calc(100vw-2rem)] pointer-events-none"
    >
      {/* Floating Glass Speech Bubble (stacked above on mobile so it never collides with Time Machine or buttons) */}
      <AnimatePresence mode="wait">
        {bubbleVisible && comment && (
          <motion.div
            key={`${bubbleSource}-${comment}`}
            role="status"
            aria-live="polite"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto relative max-w-[245px] sm:max-w-[295px] rounded-2xl glass-panel liquid-border-sheen px-4 py-3 text-xs sm:text-[13px] leading-relaxed text-[#E8D6B5] shadow-2xl"
          >
            <button
              type="button"
              aria-label="Dismiss Barnaby comment"
              onClick={dismissBubble}
              className="absolute top-2 right-2 p-1 text-[#A9B5BC]/70 hover:text-[#E8D6B5] transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>

            <p className="pr-5 text-[11px] uppercase tracking-[0.14em] text-[#D9C5A0]/80 mb-1">
              {headerTag}
            </p>
            <p>{comment}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Era-Transforming 3D Mascot Capsule + Touch Guide Toggle */}
      <div className="pointer-events-auto flex items-end gap-1.5">
        <button
          type="button"
          aria-pressed={assistMode}
          aria-label={assistMode ? 'Disable Touch Guide' : 'Enable Touch Guide for element tips'}
          title={assistMode ? 'Touch Guide On (tap elements for tips)' : 'Enable Touch Guide'}
          onClick={toggleAssistMode}
          className={`w-9 h-9 rounded-xl glass-panel flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D6B5]/70 ${
            assistMode
              ? 'text-[#E8D6B5] border-[#E8D6B5]/60 bg-[#E44235]/25'
              : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <motion.button
          type="button"
          aria-label={`${mascotName} the Pit Owl, mood: ${meta.label}. Click for a comment.`}
          onClick={() => triggerComment('welcome', true)}
          whileTap={!prefersReduced ? { scale: 0.94 } : undefined}
          className={`group relative flex flex-col items-center gap-1.5 rounded-2xl glass-panel liquid-border-sheen px-3 pt-2.5 pb-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D6B5]/70 ${
            era === '2010' ? 'shadow-[0_10px_25px_rgba(37,99,235,0.35)]' : ''
          }`}
          style={{
            boxShadow:
              era === 'now'
                ? `0 18px 42px -12px rgba(0,0,0,0.85), 0 0 24px -8px ${meta.ringColor}`
                : undefined,
          }}
        >
          <div
            className="relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center"
            style={{ perspective: 600 }}
          >
            <motion.div
              key={`${moodTransitionKey}-${era}`}
              initial={false}
              animate={getTransitionAnimation()}
              style={{
                transformStyle: 'preserve-3d',
                rotateY: finePointer && !prefersReduced ? headRotateY : 0,
                rotateX: finePointer && !prefersReduced ? headRotateX : 0,
              }}
              className="relative w-12 h-12 sm:w-14 sm:h-14"
            >
              {/* ERA 1999: Pixelated Retro Mascot */}
              {era === '1999' ? (
                <svg
                  viewBox="0 0 16 16"
                  shapeRendering="crispEdges"
                  className="w-full h-full"
                >
                  <rect x="2" y="1" width="3" height="2" fill="#808000" />
                  <rect x="11" y="1" width="3" height="2" fill="#808000" />
                  <rect x="2" y="3" width="12" height="10" fill="#404040" />
                  <rect x="3" y="4" width="10" height="8" fill="#808080" />
                  {/* Pixel Eyes by mood */}
                  <rect
                    x="4"
                    y={mood === 'sad' ? '7' : '6'}
                    width="3"
                    height={mood === 'bored' ? '1' : mood === 'sad' || mood === 'smug' ? '2' : '3'}
                    fill={mood === 'sad' ? '#93c5fd' : '#ffff00'}
                  />
                  <rect
                    x="9"
                    y={mood === 'sad' ? '7' : mood === 'smug' ? '5' : '6'}
                    width="3"
                    height={mood === 'bored' ? '1' : mood === 'sad' ? '2' : '3'}
                    fill={mood === 'sad' ? '#93c5fd' : '#ffff00'}
                  />
                  <rect
                    x={mood === 'smug' ? '6' : '5'}
                    y={mood === 'sad' ? '8' : '7'}
                    width="1"
                    height="1"
                    fill={mood === 'annoyed' ? '#ff0000' : '#000000'}
                  />
                  <rect
                    x={mood === 'smug' ? '11' : '10'}
                    y={mood === 'sad' ? '8' : '7'}
                    width="1"
                    height="1"
                    fill={mood === 'annoyed' ? '#ff0000' : '#000000'}
                  />
                  {/* Pixel Monocle */}
                  <rect x="8" y="5" width="5" height="1" fill="#00ffff" />
                  <rect x="8" y="9" width="5" height="1" fill="#00ffff" />
                  {/* Pixel Beak, Smirk & Red Bowtie */}
                  <rect x="7" y="9" width="2" height="2" fill="#ffcc00" />
                  {mood === 'smug' && (
                    <>
                      <rect x="9" y="10" width="2" height="1" fill="#ffff00" />
                      <rect x="11" y="9" width="1" height="1" fill="#ffff00" />
                    </>
                  )}
                  <rect x="5" y="13" width="2" height="2" fill="#ff0000" />
                  <rect x="9" y="13" width="2" height="2" fill="#ff0000" />
                  <rect x="7" y="13" width="2" height="2" fill="#ffff00" />
                </svg>
              ) : (
                /* 3D Layered Owl for NOW, 2010 (Shiny Glossy), and 2077 (Holographic Cyborg) */
                <motion.div
                  animate={
                    prefersReduced
                      ? undefined
                      : mood === 'bored' || mood === 'sad'
                        ? { rotateZ: [-4, -8, -4], y: [1, 3, 1] }
                        : mood === 'annoyed'
                          ? { rotateZ: [-2, 2, -2], y: [0, -1, 0] }
                          : mood === 'smug'
                            ? { rotateZ: [3, 6, 3], y: [0, -2, 0] }
                            : mood === 'neutral'
                              ? { y: [0, -1.5, 0], rotateZ: [0, 0.8, 0, -0.8, 0] }
                              : { y: [0, -3, 0], rotateZ: [0, 1.5, 0, -1.5, 0] }
                  }
                  transition={{
                    duration:
                      mood === 'bored' || mood === 'sad'
                        ? 4.2
                        : mood === 'annoyed'
                          ? 0.9
                          : 3.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="relative w-full h-full"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Layer 1 (Z=4px): Ear Tufts */}
                  <div
                    className="absolute inset-x-1 top-0 h-5 flex justify-between"
                    style={{ transform: 'translateZ(4px)' }}
                  >
                    <div
                      className={`w-4 h-4 border ${
                        era === '2077'
                          ? 'bg-gradient-to-br from-[#00f5d4] to-[#1e1b4b] border-[#00f5d4]'
                          : era === '2010'
                            ? 'bg-gradient-to-br from-[#60a5fa] to-[#1d4ed8] border-white'
                            : 'bg-gradient-to-br from-[#8F704B] to-[#292522] border-[#E8D6B5]/35'
                      }`}
                      style={{ clipPath: 'polygon(15% 0%, 100% 60%, 0% 100%)' }}
                    />
                    <div
                      className={`w-4 h-4 border ${
                        era === '2077'
                          ? 'bg-gradient-to-bl from-[#f15bb5] to-[#1e1b4b] border-[#f15bb5]'
                          : era === '2010'
                            ? 'bg-gradient-to-bl from-[#60a5fa] to-[#1d4ed8] border-white'
                            : 'bg-gradient-to-bl from-[#8F704B] to-[#292522] border-[#E8D6B5]/35'
                      }`}
                      style={{ clipPath: 'polygon(85% 0%, 100% 100%, 0% 60%)' }}
                    />
                  </div>

                  {/* Layer 2 (Z=12px): 3D Head Shell */}
                  <div
                    className="absolute inset-x-0.5 top-1.5 bottom-1 rounded-[46%_46%_42%_42%] border shadow-inner overflow-hidden"
                    style={{
                      transform: 'translateZ(12px)',
                      borderColor:
                        era === '2077'
                          ? '#00f5d4'
                          : era === '2010'
                            ? '#ffffff'
                            : 'rgba(232,214,181,0.4)',
                      background:
                        era === '2077'
                          ? 'radial-gradient(circle at 32% 28%, #0ea5e9 0%, #3b0764 55%, #05020d 100%)'
                          : era === '2010'
                            ? 'linear-gradient(180deg, #93c5fd 0%, #3b82f6 52%, #1d4ed8 100%)'
                            : 'radial-gradient(circle at 32% 28%, #524234 0%, #292522 48%, #11100F 100%)',
                    }}
                  >
                    {era === '2010' && (
                      <div
                        className="absolute inset-x-1 top-0.5 h-4 rounded-full opacity-75"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.05) 100%)',
                        }}
                      />
                    )}
                  </div>

                  {/* Layer 3 (Z=18px): Facial Mask */}
                  <div
                    className="absolute inset-x-1.5 top-3.5 bottom-2.5 rounded-[44%_44%_48%_48%] border border-[#D9C5A0]/25"
                    style={{
                      transform: 'translateZ(18px)',
                      background:
                        era === '2077'
                          ? 'radial-gradient(circle at 50% 35%, rgba(0,245,212,0.28) 0%, rgba(11,5,28,0.9) 78%)'
                          : era === '2010'
                            ? 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.85) 0%, rgba(219,234,254,0.95) 85%)'
                            : 'radial-gradient(circle at 50% 35%, rgba(232,214,181,0.22) 0%, rgba(41,37,34,0.85) 78%)',
                    }}
                  />

                  {/* Layer 4 (Z=24px): 3D Eyes & Mood Expressions */}
                  <div
                    className="absolute inset-x-2 top-4 flex items-center justify-between px-0.5"
                    style={{ transform: 'translateZ(24px)' }}
                  >
                    {[0, 1].map((eyeIdx) => (
                      <div
                        key={eyeIdx}
                        className="relative w-4 h-4 rounded-full bg-[#11100F] border border-[#E8D6B5]/55 flex items-center justify-center overflow-hidden shadow-inner"
                      >
                        <div
                          className="w-2 h-2 rounded-full transition-all duration-300"
                          style={{
                            backgroundColor:
                              era === '2077'
                                ? eyeIdx === 1
                                  ? '#f15bb5'
                                  : '#00f5d4'
                                : meta.eyeGlow,
                            transform:
                              mood === 'bored'
                                ? 'translate(2px, 1px) scale(0.8)'
                                : mood === 'smug'
                                  ? 'translate(2.5px, -0.5px) scale(0.95)'
                                  : mood === 'sad'
                                    ? 'translateY(2px) scale(0.9)'
                                    : mood === 'missed_you'
                                      ? 'scale(1.2)'
                                      : mood === 'annoyed'
                                        ? 'scale(0.85)'
                                        : 'scale(1)',
                          }}
                        />
                        <div
                          className="absolute inset-x-0 top-0 bg-[#292522] transition-all duration-300"
                          style={{
                            height:
                              mood === 'bored'
                                ? '56%'
                                : mood === 'smug'
                                  ? eyeIdx === 0
                                    ? '42%'
                                    : '24%'
                                  : mood === 'annoyed'
                                    ? '34%'
                                    : mood === 'sad'
                                      ? '28%'
                                      : mood === 'neutral'
                                        ? '18%'
                                        : '0%',
                            transform:
                              mood === 'annoyed'
                                ? `rotate(${eyeIdx === 0 ? 16 : -16}deg) translateY(-1px)`
                                : mood === 'smug'
                                  ? `rotate(${eyeIdx === 0 ? 8 : -10}deg)`
                                  : mood === 'sad'
                                    ? `rotate(${eyeIdx === 0 ? -16 : 16}deg)`
                                    : 'none',
                          }}
                        />
                        {mood === 'happy' && (
                          <div className="absolute inset-x-0 -bottom-1.5 h-2 rounded-t-full bg-[#292522]/85" />
                        )}
                      </div>
                    ))}

                    {/* Monocle / Cyber Scanner over Right Eye */}
                    <div
                      className="pointer-events-none absolute -right-0.5 -top-0.5 w-5 h-5 rounded-full border transition-transform duration-300"
                      style={{
                        borderColor: era === '2077' ? '#00f5d4' : 'rgba(232,214,181,0.85)',
                        transform:
                          mood === 'annoyed'
                            ? 'rotate(12deg) translateY(1px)'
                            : mood === 'smug'
                              ? 'rotate(8deg) translateY(-1px) scale(1.08)'
                              : mood === 'sad'
                                ? 'rotate(-8deg) translateY(2px)'
                                : mood === 'missed_you'
                                  ? 'translateY(-1px) scale(1.06)'
                                  : 'none',
                        boxShadow:
                          era === '2077'
                            ? '0 0 10px rgba(0,245,212,0.8)'
                            : 'inset 0 0 6px rgba(232,214,181,0.3)',
                      }}
                    />
                  </div>

                  {/* Layer 5 (Z=30px): Expressive Brows */}
                  <div
                    className="absolute inset-x-2 top-3 flex justify-between px-0.5 pointer-events-none"
                    style={{ transform: 'translateZ(30px)' }}
                  >
                    <div
                      className="w-3.5 h-0.5 rounded-full transition-transform duration-300"
                      style={{
                        backgroundColor: era === '2077' ? '#00f5d4' : '#E8D6B5',
                        transform:
                          mood === 'annoyed'
                            ? 'rotate(24deg) translateY(2px)'
                            : mood === 'smug'
                              ? 'rotate(10deg) translateY(1px)'
                              : mood === 'sad'
                                ? 'rotate(-20deg) translateY(1px)'
                                : mood === 'missed_you'
                                  ? 'translateY(-2px) rotate(-10deg)'
                                  : mood === 'bored'
                                    ? 'rotate(-6deg) translateY(2px)'
                                    : mood === 'neutral'
                                      ? 'rotate(0deg)'
                                      : 'rotate(-8deg)',
                      }}
                    />
                    <div
                      className="w-3.5 h-0.5 rounded-full transition-transform duration-300"
                      style={{
                        backgroundColor: era === '2077' ? '#f15bb5' : '#E8D6B5',
                        transform:
                          mood === 'annoyed'
                            ? 'rotate(-24deg) translateY(2px)'
                            : mood === 'smug'
                              ? 'rotate(-16deg) translateY(-3.5px)'
                              : mood === 'sad'
                                ? 'rotate(20deg) translateY(1px)'
                                : mood === 'missed_you'
                                  ? 'translateY(-2px) rotate(10deg)'
                                  : mood === 'bored'
                                    ? 'rotate(6deg) translateY(2px)'
                                    : mood === 'neutral'
                                      ? 'rotate(0deg)'
                                      : 'rotate(8deg)',
                      }}
                    />
                  </div>

                  {/* Layer 6 (Z=34px): Sculpted Beak, Cheeky Smug Smirk & Bowtie */}
                  <div
                    className="absolute left-1/2 -translate-x-1/2 bottom-2.5 flex flex-col items-center"
                    style={{ transform: 'translateZ(34px)' }}
                  >
                    <div className="relative flex items-center justify-center">
                      <div
                        className="w-2.5 h-2.5 bg-gradient-to-b from-[#E8D6B5] to-[#8F704B]"
                        style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }}
                      />
                      {mood === 'smug' && (
                        <div
                          aria-hidden="true"
                          className="absolute -right-2.5 top-0.5 w-2.5 h-1.5 border-b-2 border-r-2 rounded-br-full -rotate-12"
                          style={{
                            borderColor: era === '2077' ? '#00f5d4' : '#FDE68A',
                          }}
                        />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-0.5">
                      <span
                        className="w-2 h-1.5 bg-[#E44235]"
                        style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
                      />
                      <span className="w-1 h-1 rounded-full bg-[#E8D6B5]" />
                      <span
                        className="w-2 h-1.5 bg-[#E44235]"
                        style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)' }}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>

          <div className="text-center leading-tight">
            <p className="font-display text-[11px] font-semibold tracking-[0.06em] text-[#E8D6B5]">
              {mascotName}
            </p>
            <p className="text-[10px] text-[#A9B5BC]">{meta.label}</p>
          </div>
        </motion.button>
      </div>
    </div>
  );
}
