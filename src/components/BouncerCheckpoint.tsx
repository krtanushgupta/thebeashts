import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { useMascot } from '../context/MascotContext.tsx';
import { useTimeMachine } from '../context/TimeMachineContext.tsx';
import type { TimeEra } from '../types/casino.ts';
import { MagneticButton } from './MagneticButton.tsx';

interface BouncerCheckpointProps {
  playerName?: string | null;
  onCleared: () => void;
}

interface BouncerRiddle {
  id: string;
  tag: string;
  question: string;
  clue: string;
  acceptedAnswers: string[];
}

const BOUNCER_RIDDLES: BouncerRiddle[] = [
  {
    id: 'mascot-name',
    tag: 'Pit Security · Personnel',
    question:
      'I wear a monocle, judge your button-chasing patience, and took a second shift guarding the velvet rope after the Hostile Takeover. Who am I?',
    clue: 'You are literally staring at this feathered Pit Owl right now.',
    acceptedAnswers: [
      'barnaby',
      'barnaby the pit owl',
      'barnaby the owl',
      'pit owl',
      'owl',
      'barnaby.exe',
      'barnabyhd',
      'barnaby x77',
      'barnaby-x77',
    ],
  },
  {
    id: 'starting-chips',
    tag: 'Vault Ledger · Opening Stack',
    question:
      'Every newly registered Fest Guest opens their virtual bankroll with this exact stack of chips before touching a single table. How many chips?',
    clue: 'Check the house protocol number: two thousand and five hundred.',
    acceptedAnswers: [
      '2500',
      '2500 chips',
      '2500 virtual chips',
      'two thousand five hundred',
      'two thousand and five hundred',
    ],
  },
  {
    id: 'rival-exec',
    tag: 'Drop 6 Lore · Hire or Fire',
    question:
      'In the Hire or Fire Showdown, you must drain a rival Apex Syndicate executive’s patience before your confidence drops to zero. What is her name?',
    clue: 'Two words: a royal title plus a crystalline optical glass shape.',
    acceptedAnswers: ['madame prism', 'madam prism', 'prism', 'ms prism'],
  },
  {
    id: 'fourth-salon',
    tag: 'Gaming Floor · Four Salons',
    question:
      'Obsidian Blackjack, Liquid Chrome Roulette, Champagne Punto Banco, and one twin-die prediction lounge make up our four salons. Name that fourth game.',
    clue: 'Two precision-machined glass cubes live inside this vault.',
    acceptedAnswers: [
      'dice',
      'dice vault',
      'smoked glass dice vault',
      'smoked glass dice',
      'the dice vault',
    ],
  },
  {
    id: 'future-era',
    tag: 'Time Machine · Temporal Dial',
    question:
      'Twist the corner Time Machine dial and you can warp the floor across 1999, 2010, NOW, or one neon cybernetic year. Which year?',
    clue: 'Think futuristic cyber-casino year ending in 77.',
    acceptedAnswers: ['2077', 'year 2077'],
  },
  {
    id: 'feedback-ledger',
    tag: 'Drop 5 Lore · Roman Numerals',
    question:
      'Guests rate the lounge using Roman numerals I through V, shifting my mood from happy to sad based on the average score. What ledger is it?',
    clue: 'Two words: Guest ________ Ledger.',
    acceptedAnswers: [
      'feedback',
      'feedback ledger',
      'guest feedback ledger',
      'the feedback ledger',
    ],
  },
  {
    id: 'virtual-chips',
    tag: 'House Protocol · Currency',
    question:
      'I clink across Blackjack, Roulette, and Punto Banco, hold zero real monetary value, and open at 2,500 per guest. What am I?',
    clue: 'Circular casino currency—plural or singular works.',
    acceptedAnswers: [
      'chip',
      'chips',
      'virtual chip',
      'virtual chips',
      'arcade token',
      'token',
    ],
  },
];

const REJECTION_LINES_BASE = [
  'Wrong answer, pal. Did Madame Prism send you in a rented tuxedo?',
  'Nope. My polarized shades just detected zero Beashts floor clearance.',
  'Incorrect. Even a 1999 dial-up modem guesses closer than that.',
  'Denied at the velvet rope. That answer wouldn’t cover a 50-chip Dice Vault bet.',
  'Nice try, rival scout. You sound like someone who chases the runaway button with both hands.',
  'Access refused. Brush up on The Beashts before testing an owl on double shift.',
];

const ERA_BOUNCER_CONFIG: Record<
  TimeEra,
  {
    badge: string;
    title: string;
    subtitle: string;
    introLine: string;
    welcomeLine: string;
    lockoutLine: string;
    recoveryLine: string;
    backdropClass: string;
    ropeColor: string;
  }
> = {
  now: {
    badge: 'SEC-01 · VELVET ROPE CHECKPOINT',
    title: 'THE BOUNCER',
    subtitle: 'Post-Takeover Entrance Security · Barnaby on Double Shift',
    introLine:
      'Hold it right there. After that Hostile Takeover stunt, I took a second job guarding the velvet rope. Prove you know The Beashts to step inside.',
    welcomeLine: 'Well, well. Someone actually knows this place. Come on in!',
    lockoutLine:
      'Three strikes at my door! Take fifteen seconds behind the velvet rope to think about what you did.',
    recoveryLine:
      'Lockout lifted. Step back up to the rope and give me a real Beashts answer this time.',
    backdropClass:
      'bg-[radial-gradient(circle_at_50%_20%,rgba(143,112,75,0.22),rgba(11,10,9,0.96)_62%)] bg-[#090807]/92',
    ropeColor: '#E44235',
  },
  '1999': {
    badge: 'FIREWALL_99.EXE · VISITOR CLEARANCE',
    title: 'BOUNCER.EXE',
    subtitle: '56k Dial-Up Gatekeeper · No Rival Scouts Allowed',
    introLine:
      'HALT, VISITOR #000042! After the Hostile Takeover, Barnaby.exe runs dial-up gate security. Answer my question or get disconnected!',
    welcomeLine: 'ACCESS GRANTED!! Launching The Beashts 1999 at full 56k speed. Come on in!',
    lockoutLine:
      'THREE WRONG PASSWORDS! Disconnecting modem for 15 seconds—do NOT pick up the landline!',
    recoveryLine: '56k line reconnected. Type the right answer cleanly this time!',
    backdropClass: 'bg-[#000060]/94',
    ropeColor: '#FF0000',
  },
  '2010': {
    badge: 'VIP CLUB DOOR · GLOSSY SECURITY PASS',
    title: 'THE VIP BOUNCER',
    subtitle: 'BarnabyHD Guestlist Verification · Drop 7 Protocol',
    introLine:
      'Whoa there, VIP hopeful! Since the Hostile Takeover drama, BarnabyHD is checking every guestlist badge. Answer one Beashts trivia riddle first!',
    welcomeLine: 'Awesome sauce!! Verified Beashts VIP—step past the rope and enjoy the gloss!',
    lockoutLine:
      'Three misses! Un-liked and timed out for 15 seconds while the club queue cools down.',
    recoveryLine: 'Timeout over! Drop the right answer to earn your VIP pass.',
    backdropClass:
      'bg-[radial-gradient(circle_at_50%_18%,rgba(59,130,246,0.34),rgba(15,23,42,0.95)_66%)] bg-[#0f172a]/90',
    ropeColor: '#3B82F6',
  },
  '2077': {
    badge: 'SECTOR-07 AIRLOCK · BIOMETRIC CHALLENGE',
    title: 'SENTINEL BOUNCER',
    subtitle: 'BARNABY-X77 Neural Gate · Anti-Syndicate Firewall',
    introLine:
      'HALT CITIZEN. Following Apex Syndicate’s Hostile Takeover attempt, BARNABY-X77 locks Sector 07. Authenticate your Beashts intel to lower the laser grid.',
    welcomeLine: 'NEURAL KEY VERIFIED. Disengaging plasma barrier. Welcome to Sector 07.',
    lockoutLine:
      'THREE AUTH FAILURES. Airlock sealed for 15 seconds. Countermeasure timers active.',
    recoveryLine: 'Airlock cooldown complete. Transmit accurate Beashts telemetry now.',
    backdropClass:
      'bg-[radial-gradient(circle_at_50%_20%,rgba(0,245,212,0.16),rgba(5,2,13,0.96)_64%)] bg-[#05020d]/94',
    ropeColor: '#00F5D4',
  },
};

const SECRET_MASTER_PASSWORD = 'supreme';

function isSecretMasterBypass(raw: string): boolean {
  return raw.trim().toLowerCase() === SECRET_MASTER_PASSWORD;
}

function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/,/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function doesAnswerMatch(input: string, acceptedList: string[]): boolean {
  const normalized = normalizeAnswer(input);
  if (!normalized) return false;
  const strippedArticle = normalized.replace(/^(a|an|the)\s+/, '').trim();

  return acceptedList.some((candidate) => {
    const normCandidate = normalizeAnswer(candidate);
    return (
      normalized === normCandidate ||
      strippedArticle === normCandidate ||
      normalized === normCandidate.replace(/^(a|an|the)\s+/, '').trim()
    );
  });
}

export function BouncerCheckpoint({ playerName, onCleared }: BouncerCheckpointProps) {
  const prefersReduced = useReducedMotion();
  const { era } = useTimeMachine();
  const { notifyBouncerState } = useMascot();
  const eraCfg = ERA_BOUNCER_CONFIG[era];

  const [riddleIdx, setRiddleIdx] = useState<number>(() =>
    Math.floor(Math.random() * BOUNCER_RIDDLES.length),
  );
  const [answer, setAnswer] = useState('');
  const [showClue, setShowClue] = useState(false);

  // Wrong attempt tracking (both JS ref + state for strict lockout safety)
  const wrongAttemptsRef = useRef(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);

  // Lockout countdown state using setInterval
  const lockoutIntervalRef = useRef<number | null>(null);
  const isLockedOutRef = useRef(false);
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  // Entrance unlock state
  const isUnlockingRef = useRef(false);
  const unlockTimerRef = useRef<number | null>(null);
  const supremeLineTimerRef = useRef<number | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isSupremeBypass, setIsSupremeBypass] = useState(false);

  // Speech & feedback visuals
  const lastRejectionRef = useRef('');
  const [speechText, setSpeechText] = useState<string>(eraCfg.introLine);
  const [speechTone, setSpeechTone] = useState<
    'guard' | 'reject' | 'lockout' | 'welcome' | 'supreme'
  >('guard');
  const [shakeTick, setShakeTick] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Interactive 3D & Liquid-Distortion hover states on the Bouncer Mascot capsule
  const [shieldDistorting, setShieldDistorting] = useState(false);
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 190, damping: 20 });
  const tiltY = useSpring(rawTiltY, { stiffness: 190, damping: 20 });

  const currentRiddle = BOUNCER_RIDDLES[riddleIdx];
  const isLightEra = era === '1999' || era === '2010';
  const headingTextClass = isLightEra ? 'text-slate-900' : 'text-[#E8D6B5]';
  const mutedTextClass = isLightEra ? 'text-slate-700' : 'text-[#A9B5BC]';
  const accentTextClass = isLightEra ? 'text-blue-900' : 'text-[#D9C5A0]';

  // Sync speech dialogue dynamically if user switches Time Machine eras while at the checkpoint
  useEffect(() => {
    if (isUnlockingRef.current) {
      if (!isSupremeBypass) {
        setSpeechText(eraCfg.welcomeLine);
      }
    } else if (isLockedOutRef.current) {
      setSpeechText(eraCfg.lockoutLine);
    } else if (speechTone === 'guard') {
      setSpeechText(eraCfg.introLine);
    }
  }, [era, eraCfg, isSupremeBypass, speechTone]);

  // Clean up timers cleanly on unmount
  useEffect(() => {
    return () => {
      if (lockoutIntervalRef.current !== null) {
        window.clearInterval(lockoutIntervalRef.current);
        lockoutIntervalRef.current = null;
      }
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
        unlockTimerRef.current = null;
      }
      if (supremeLineTimerRef.current !== null) {
        window.clearTimeout(supremeLineTimerRef.current);
        supremeLineTimerRef.current = null;
      }
    };
  }, []);

  const pickRejectionLine = useCallback((): string => {
    const eraBonus =
      era === '1999'
        ? 'Error 403: Wrong trivia! Even Clippy wouldn’t endorse that guess.'
        : era === '2010'
          ? 'Oof, epic fail! That guess gets zero Likes at the VIP door.'
          : era === '2077'
            ? 'SCAN FAILED. Sub-neural telemetry mismatch—Apex Syndicate suspected.'
            : null;

    const pool = eraBonus ? [eraBonus, ...REJECTION_LINES_BASE] : REJECTION_LINES_BASE;
    const filtered = pool.filter((line) => line !== lastRejectionRef.current);
    const chosen = filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
    lastRejectionRef.current = chosen;
    return chosen;
  }, [era]);

  const startLockout = useCallback(() => {
    // Strictly prevent multiple simultaneous intervals
    if (lockoutIntervalRef.current !== null) {
      window.clearInterval(lockoutIntervalRef.current);
      lockoutIntervalRef.current = null;
    }

    isLockedOutRef.current = true;
    setIsLockedOut(true);
    setLockoutSeconds(15);
    setSpeechTone('lockout');
    setSpeechText(eraCfg.lockoutLine);
    notifyBouncerState('rejected');

    let remaining = 15;
    lockoutIntervalRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (lockoutIntervalRef.current !== null) {
          window.clearInterval(lockoutIntervalRef.current);
          lockoutIntervalRef.current = null;
        }
        isLockedOutRef.current = false;
        wrongAttemptsRef.current = 0;
        setIsLockedOut(false);
        setLockoutSeconds(0);
        setWrongAttempts(0);
        setSpeechTone('guard');
        setSpeechText(eraCfg.recoveryLine);
        window.setTimeout(() => {
          inputRef.current?.focus();
        }, 40);
      } else {
        setLockoutSeconds(remaining);
      }
    }, 1000);
  }, [eraCfg.lockoutLine, eraCfg.recoveryLine, notifyBouncerState]);

  const handleSwapQuestion = () => {
    if (isLockedOutRef.current || isUnlockingRef.current) return;
    setRiddleIdx((prev) => (prev + 1) % BOUNCER_RIDDLES.length);
    setAnswer('');
    setShowClue(false);
    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Prevent lockout bypass or duplicate submission during entrance animation
    if (isLockedOutRef.current || isUnlockingRef.current) {
      return;
    }

    if (!answer.trim()) {
      setSpeechTone('guard');
      setSpeechText('Speak up! Type your answer before stepping toward the velvet rope.');
      setShakeTick((n) => n + 1);
      inputRef.current?.focus();
      return;
    }

    // 1–4. Check secret master bypass BEFORE validating the ordinary riddle answer
    if (isSecretMasterBypass(answer)) {
      isUnlockingRef.current = true;
      setIsSupremeBypass(true);
      setIsUnlocking(true);
      setSpeechTone('supreme');
      setSpeechText('WAIT... YOU KNOW THE SUPREME CODE?!');
      notifyBouncerState('unlocked', 'Alright, VIP treatment. Come on in!');

      const followUpMs = prefersReduced ? 180 : 820;
      supremeLineTimerRef.current = window.setTimeout(() => {
        setSpeechText('Alright, VIP treatment. Come on in!');
      }, followUpMs);

      const exitMs = prefersReduced ? 460 : 2050;
      unlockTimerRef.current = window.setTimeout(() => {
        onCleared();
      }, exitMs);
      return;
    }

    // 5. Otherwise, validate the riddle answer normally
    if (doesAnswerMatch(answer, currentRiddle.acceptedAnswers)) {
      // Correct answer: Barnaby steps aside, switches mood to HAPPY, opens site!
      isUnlockingRef.current = true;
      setIsUnlocking(true);
      setSpeechTone('welcome');
      setSpeechText(eraCfg.welcomeLine);
      notifyBouncerState('unlocked', eraCfg.welcomeLine);

      const delayMs = prefersReduced ? 350 : 1250;
      unlockTimerRef.current = window.setTimeout(() => {
        onCleared();
      }, delayMs);
      return;
    }

    // Wrong answer handling
    const nextAttempts = wrongAttemptsRef.current + 1;
    wrongAttemptsRef.current = nextAttempts;
    setWrongAttempts(nextAttempts);
    setShakeTick((n) => n + 1);
    setAnswer('');

    if (nextAttempts >= 3) {
      startLockout();
      return;
    }

    const rejection = pickRejectionLine();
    setSpeechTone('reject');
    setSpeechText(rejection);
    notifyBouncerState('rejected');
    inputRef.current?.focus();
  };

  const handleMascotPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    rawTiltY.set(Math.max(-12, Math.min(12, nx * 10)));
    rawTiltX.set(Math.max(-10, Math.min(10, -ny * 8)));
  };

  const resetMascotPointer = () => {
    setShieldDistorting(false);
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const bouncerTitleName =
    era === '1999'
      ? 'Barnaby.exe'
      : era === '2010'
        ? 'BarnabyHD'
        : era === '2077'
          ? 'BARNABY-X77'
          : 'Barnaby';

  const attemptsRemaining = Math.max(0, 3 - wrongAttempts);

  const isAnnoyedLook = speechTone === 'reject' || isLockedOut;
  const isHappyLook = isUnlocking;

  const speechContainerTone = useMemo(() => {
    if (era === '1999') {
      return isAnnoyedLook
        ? 'bg-[#ffdddd] border-2 border-[#ff0000] text-[#800000]'
        : isHappyLook
          ? 'bg-[#ddffdd] border-2 border-[#008000] text-[#004400]'
          : 'bg-[#ffffcc] border-2 border-[#000080] text-[#000080]';
    }
    if (era === '2010') {
      return isAnnoyedLook
        ? 'bg-red-50 border border-red-400 text-red-900'
        : isHappyLook
          ? 'bg-emerald-50 border border-emerald-400 text-emerald-900'
          : 'bg-blue-50/90 border border-blue-300 text-slate-900';
    }
    if (isHappyLook) {
      return isSupremeBypass
        ? 'bg-gradient-to-r from-[#E8D6B5]/20 via-[#8F704B]/18 to-[#E44235]/15 border border-[#E8D6B5]/65 text-[#FFF8EA] shadow-[0_0_24px_rgba(232,214,181,0.22)]'
        : 'bg-[#E8D6B5]/12 border border-[#E8D6B5]/45 text-[#F7EFE1]';
    }
    if (isAnnoyedLook) {
      return 'bg-[#E44235]/14 border border-[#E44235]/45 text-[#FFDAD6]';
    }
    return 'bg-white/[0.06] border border-[#E8D6B5]/25 text-[#E8D6B5]';
  }, [era, isAnnoyedLook, isHappyLook, isSupremeBypass]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bouncer-checkpoint-title"
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
      animate={{
        opacity: isUnlocking ? 0 : 1,
        scale: isUnlocking && !prefersReduced ? 1.03 : 1,
      }}
      transition={{
        duration: isUnlocking ? (prefersReduced ? 0.2 : 0.45) : 0.35,
        delay: isUnlocking
          ? isSupremeBypass
            ? prefersReduced
              ? 0.22
              : 1.55
            : prefersReduced
              ? 0.1
              : 0.78
          : 0,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`fixed inset-0 z-50 overflow-y-auto backdrop-blur-2xl ${eraCfg.backdropClass}`}
    >
      <div className="min-h-full w-full flex flex-col items-center justify-center px-4 sm:px-6 pt-8 pb-24">
        <motion.div
          animate={
            !prefersReduced && shakeTick > 0
              ? { x: [0, -8, 8, -6, 4, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.42, ease: 'easeInOut' }}
          className="w-full max-w-[780px]"
        >
          <div
            ref={cardRef}
            onPointerMove={handleMascotPointerMove}
            onPointerLeave={resetMascotPointer}
            className="glass-panel liquid-border-sheen rounded-3xl p-5 sm:p-8 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.9)] overflow-hidden relative"
          >
            {/* Interactive Liquid Refraction Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.1]">
              <div className="flex items-center gap-2.5">
                {isUnlocking ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : isLockedOut ? (
                  <Lock className="w-4 h-4 text-[#E44235] shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-[#E8D6B5] shrink-0" />
                )}
                <span className={`font-mono-num text-[11px] uppercase tracking-[0.18em] ${accentTextClass}`}>
                  {eraCfg.badge}
                </span>
              </div>

              <span className={`font-mono-num text-[11px] uppercase tracking-[0.14em] ${mutedTextClass}`}>
                {playerName ? `Guest Pass: ${playerName}` : 'Entrance Gate · Unverified'}
              </span>
            </div>

            {/* Mascot Visual Checkpoint Stage + Velvet Rope / Security Barrier */}
            <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Left Column: Bouncer Barnaby Guarding the Velvet Rope */}
              <div className="md:col-span-5 flex flex-col items-center justify-center relative py-3">
                {/* Interactive Liquid Distortion Security Halo */}
                <div
                  onPointerEnter={() => setShieldDistorting(true)}
                  onPointerDown={() => setShieldDistorting(true)}
                  onPointerUp={() => setShieldDistorting(false)}
                  onPointerLeave={() => setShieldDistorting(false)}
                  className="relative flex items-center justify-center w-52 h-52 sm:w-56 sm:h-56 rounded-full cursor-pointer select-none"
                  style={{ perspective: 900 }}
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full border border-[#E8D6B5]/25 transition-all duration-300"
                    style={{
                      filter:
                        !prefersReduced && shieldDistorting
                          ? 'url(#liquid-glass-refract)'
                          : undefined,
                      background: isSupremeBypass
                        ? 'radial-gradient(circle, rgba(232,214,181,0.42) 0%, rgba(228,66,53,0.18) 52%, transparent 78%)'
                        : isHappyLook
                          ? 'radial-gradient(circle, rgba(52,211,153,0.22) 0%, rgba(232,214,181,0.12) 55%, transparent 75%)'
                          : isLockedOut
                            ? 'radial-gradient(circle, rgba(228,66,53,0.28) 0%, rgba(17,16,15,0.65) 68%, transparent 80%)'
                            : 'radial-gradient(circle, rgba(143,112,75,0.28) 0%, rgba(228,66,53,0.12) 54%, transparent 78%)',
                    }}
                  />

                  {/* Special Secret-Code Champagne Gold Shockwave */}
                  {!prefersReduced && isSupremeBypass && (
                    <motion.div
                      aria-hidden="true"
                      initial={{ scale: 0.4, opacity: 0.9 }}
                      animate={{ scale: 1.55, opacity: 0 }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#E8D6B5] shadow-[0_0_32px_rgba(232,214,181,0.8)]"
                    />
                  )}

                  {/* Barnaby Bouncer Figure — Steps Aside on Correct Answer (with VIP leap on SUPREME!) */}
                  <motion.div
                    animate={
                      isSupremeBypass
                        ? prefersReduced
                          ? { opacity: 0.55, x: 40 }
                          : { x: 96, y: [0, -18, 0], rotateZ: [0, -10, 14], scale: [1, 1.1, 0.92], opacity: 0.92 }
                        : isUnlocking
                          ? prefersReduced
                            ? { opacity: 0.45, x: 36 }
                            : { x: 88, rotateZ: 10, scale: 0.9, opacity: 0.85 }
                          : { x: 0, y: 0, rotateZ: 0, scale: 1, opacity: 1 }
                    }
                    transition={
                      isSupremeBypass
                        ? { type: 'tween', duration: 0.85, ease: [0.16, 1, 0.3, 1] }
                        : { duration: 0.65, ease: [0.16, 1, 0.3, 1] }
                    }
                    style={
                      prefersReduced
                        ? undefined
                        : {
                            rotateX: tiltX,
                            rotateY: tiltY,
                            transformStyle: 'preserve-3d',
                          }
                    }
                    className="relative z-10 flex flex-col items-center"
                  >
                    {/* Security Outfit & 3D Mascot Avatar */}
                    {era === '1999' ? (
                      <div className="relative w-32 h-36 flex flex-col items-center justify-center">
                        <svg viewBox="0 0 24 26" shapeRendering="crispEdges" className="w-32 h-36">
                          {/* Security Cap */}
                          <rect x="6" y="1" width="12" height="3" fill="#000080" />
                          <rect x="4" y="4" width="16" height="1" fill="#000000" />
                          <rect x="11" y="2" width="2" height="1" fill="#ffff00" />
                          {/* Pixel Owl Head */}
                          <rect x="5" y="5" width="14" height="10" fill="#606060" />
                          <rect x="6" y="6" width="12" height="8" fill="#909090" />
                          {/* Bouncer Sunglasses (lift when unlocked) */}
                          <rect
                            x="6"
                            y={isHappyLook ? '5' : '7'}
                            width="5"
                            height="3"
                            fill="#000000"
                          />
                          <rect
                            x="13"
                            y={isHappyLook ? '5' : '7'}
                            width="5"
                            height="3"
                            fill="#000000"
                          />
                          <rect
                            x="11"
                            y={isHappyLook ? '6' : '8'}
                            width="2"
                            height="1"
                            fill="#ffff00"
                          />
                          {isHappyLook && (
                            <>
                              <rect x="7" y="9" width="2" height="2" fill="#00ff00" />
                              <rect x="15" y="9" width="2" height="2" fill="#00ff00" />
                            </>
                          )}
                          {/* Beak */}
                          <rect x="11" y="11" width="2" height="2" fill="#ffcc00" />
                          {/* Security Blazer & Gold Badge */}
                          <rect x="4" y="15" width="16" height="9" fill="#1a1a1a" />
                          <rect x="10" y="15" width="4" height="8" fill="#ffffff" />
                          <rect x="11" y="16" width="2" height="6" fill="#ff0000" />
                          <rect x="6" y="17" width="3" height="3" fill="#ffff00" />
                        </svg>
                      </div>
                    ) : (
                      <div className="relative w-36 h-40 flex flex-col items-center">
                        {/* Head */}
                        <div
                          className="relative w-24 h-24 rounded-[46%_46%_42%_42%] border shadow-xl flex items-center justify-center overflow-visible"
                          style={{
                            borderColor:
                              era === '2077'
                                ? '#00f5d4'
                                : era === '2010'
                                  ? '#ffffff'
                                  : 'rgba(232,214,181,0.45)',
                            background:
                              era === '2077'
                                ? 'radial-gradient(circle at 32% 28%, #0ea5e9 0%, #3b0764 55%, #05020d 100%)'
                                : era === '2010'
                                  ? 'linear-gradient(180deg, #93c5fd 0%, #3b82f6 52%, #1d4ed8 100%)'
                                  : 'radial-gradient(circle at 32% 28%, #544436 0%, #292522 50%, #11100F 100%)',
                          }}
                        >
                          {/* Ear Tufts */}
                          <div
                            className="absolute -top-2 left-1 w-6 h-6 border border-[#E8D6B5]/35"
                            style={{
                              background:
                                era === '2077' ? '#00f5d4' : era === '2010' ? '#2563eb' : '#6A5236',
                              clipPath: 'polygon(15% 0%, 100% 60%, 0% 100%)',
                            }}
                          />
                          <div
                            className="absolute -top-2 right-1 w-6 h-6 border border-[#E8D6B5]/35"
                            style={{
                              background:
                                era === '2077' ? '#f15bb5' : era === '2010' ? '#2563eb' : '#6A5236',
                              clipPath: 'polygon(85% 0%, 100% 100%, 0% 60%)',
                            }}
                          />

                          {/* Security Earpiece Coil */}
                          <div
                            aria-hidden="true"
                            className="absolute -right-2 top-11 w-3 h-7 rounded-r-full border-r-2 border-b-2 border-[#D9C5A0]/80"
                          />

                          {/* Eyes Behind Shades */}
                          <div className="relative flex items-center justify-between w-16 -mt-1 z-10">
                            {[0, 1].map((idx) => (
                              <div
                                key={idx}
                                className="w-6 h-6 rounded-full bg-[#11100F] border border-[#E8D6B5]/60 flex items-center justify-center"
                              >
                                <div
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{
                                    backgroundColor: isHappyLook
                                      ? '#34D399'
                                      : isAnnoyedLook
                                        ? '#E44235'
                                        : era === '2077'
                                          ? '#00F5D4'
                                          : '#E8D6B5',
                                  }}
                                />
                              </div>
                            ))}
                          </div>

                          {/* Polarized Bouncer Sunglasses (Tilt up on Welcome!) */}
                          <motion.div
                            animate={
                              isHappyLook
                                ? { y: -14, rotateZ: -8 }
                                : isAnnoyedLook
                                  ? { y: 1, rotateZ: 0 }
                                  : { y: 0, rotateZ: 0 }
                            }
                            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute top-6 inset-x-2 z-20 flex items-center justify-center gap-1 pointer-events-none"
                          >
                            <div
                              className="w-8 h-5 rounded-md border"
                              style={{
                                borderColor:
                                  era === '2077'
                                    ? '#00F5D4'
                                    : era === '2010'
                                      ? '#FFFFFF'
                                      : '#D9C5A0',
                                background:
                                  era === '2077'
                                    ? 'linear-gradient(135deg, rgba(0,245,212,0.75), rgba(241,91,181,0.85))'
                                    : 'linear-gradient(135deg, rgba(25,25,28,0.95), rgba(65,58,52,0.88))',
                                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.45)',
                              }}
                            />
                            <div className="w-1.5 h-0.5 bg-[#D9C5A0]" />
                            <div
                              className="w-8 h-5 rounded-md border"
                              style={{
                                borderColor:
                                  era === '2077'
                                    ? '#F15BB5'
                                    : era === '2010'
                                      ? '#FFFFFF'
                                      : '#D9C5A0',
                                background:
                                  era === '2077'
                                    ? 'linear-gradient(135deg, rgba(241,91,181,0.85), rgba(0,245,212,0.75))'
                                    : 'linear-gradient(135deg, rgba(25,25,28,0.95), rgba(65,58,52,0.88))',
                                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.45)',
                              }}
                            />
                          </motion.div>

                          {/* Sculpted Beak */}
                          <div
                            className="absolute bottom-3 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-gradient-to-b from-[#E8D6B5] to-[#8F704B] z-10"
                            style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }}
                          />
                        </div>

                        {/* Broad Security Blazer & Badge */}
                        <div
                          className="relative -mt-2 w-28 h-16 rounded-t-2xl border border-[#E8D6B5]/30 flex flex-col items-center justify-start pt-2 shadow-2xl"
                          style={{
                            background:
                              era === '2077'
                                ? 'linear-gradient(180deg, #1b0b3a 0%, #090418 100%)'
                                : era === '2010'
                                  ? 'linear-gradient(180deg, #1e3a8a 0%, #0f172a 100%)'
                                  : 'linear-gradient(180deg, #27221E 0%, #12100E 100%)',
                          }}
                        >
                          {/* White Collar V & Crimson Security Tie */}
                          <div
                            className="w-8 h-6 bg-[#F5EFE4]/90 flex justify-center"
                            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                          >
                            <div className="w-2 h-6 bg-[#E44235]" />
                          </div>
                          {/* Security Shield Badge */}
                          <div className="absolute left-2.5 top-3 px-1.5 py-0.5 rounded bg-gradient-to-br from-[#F7EFE1] to-[#8F704B] text-[#11100F] font-mono-num text-[8px] font-bold tracking-wider shadow">
                            SEC
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>

                  {/* Physical Velvet Rope / Laser Barrier blocking entrance (unhooks on unlock) */}
                  <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between">
                    <span className="w-3 h-7 rounded-full bg-gradient-to-b from-[#F7EFE1] to-[#8F704B] border border-black/40 shadow" />
                    <motion.div
                      animate={
                        isUnlocking
                          ? { scaleX: 0.15, opacity: 0.15, y: 12 }
                          : { scaleX: 1, opacity: 1, y: 0 }
                      }
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="flex-1 h-2 mx-1 rounded-full origin-left shadow-md"
                      style={{
                        background:
                          era === '2077'
                            ? `linear-gradient(90deg, ${eraCfg.ropeColor}, #F15BB5)`
                            : `linear-gradient(90deg, ${eraCfg.ropeColor}, #991B1B, ${eraCfg.ropeColor})`,
                        boxShadow:
                          era === '2077'
                            ? '0 0 12px rgba(0,245,212,0.85)'
                            : '0 4px 10px rgba(0,0,0,0.65)',
                      }}
                    />
                    <span className="w-3 h-7 rounded-full bg-gradient-to-b from-[#F7EFE1] to-[#8F704B] border border-black/40 shadow" />
                  </div>
                </div>

                <p className={`mt-2 font-display text-sm font-semibold tracking-[0.06em] ${headingTextClass}`}>
                  {bouncerTitleName} · Velvet Rope Security
                </p>
                <p className={`text-[11px] ${mutedTextClass}`}>
                  {isSupremeBypass
                    ? 'SECRET ACCESS · SUPREME VIP CLEARANCE'
                    : isUnlocking
                      ? 'Clearance Granted — Stepping Aside'
                      : isLockedOut
                        ? `Locked Out (${lockoutSeconds}s)`
                        : `Attempts Left: ${attemptsRemaining} / 3`}
                </p>
              </div>

              {/* Right Column: Speech Bubble, Platform Riddle & Submission Form */}
              <div className="md:col-span-7 space-y-5">
                <div>
                  <h1
                    id="bouncer-checkpoint-title"
                    className={`font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] ${headingTextClass}`}
                  >
                    {eraCfg.title}
                  </h1>
                  <p className={`mt-1 text-xs sm:text-sm ${mutedTextClass}`}>{eraCfg.subtitle}</p>
                </div>

                {/* Mascot Speech Bubble */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${speechTone}-${speechText}`}
                    role="status"
                    aria-live="polite"
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${speechContainerTone}`}
                  >
                    <p className="text-[10px] font-mono-num uppercase tracking-[0.16em] opacity-75 mb-1">
                      {bouncerTitleName} says:
                    </p>
                    <p>{speechText}</p>
                  </motion.div>
                </AnimatePresence>

                {/* Platform Riddle Card */}
                <div className="rounded-2xl glass-panel-subtle p-4 sm:p-5 space-y-3 border border-[#E8D6B5]/20">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono-num text-[11px] uppercase tracking-[0.14em] ${accentTextClass}`}>
                      {currentRiddle.tag}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowClue((c) => !c)}
                        disabled={isLockedOut || isUnlocking}
                        className={`inline-flex items-center gap-1 text-[11px] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                          isLightEra
                            ? 'text-slate-700 hover:text-slate-950'
                            : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
                        }`}
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        {showClue ? 'Hide Clue' : 'Need a Clue?'}
                      </button>
                      <button
                        type="button"
                        onClick={handleSwapQuestion}
                        disabled={isLockedOut || isUnlocking}
                        className={`inline-flex items-center gap-1 text-[11px] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                          isLightEra
                            ? 'text-slate-700 hover:text-slate-950'
                            : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
                        }`}
                      >
                        <RefreshCw className="w-3 h-3" />
                        Swap Riddle
                      </button>
                    </div>
                  </div>

                  <p className={`text-sm sm:text-base font-medium leading-relaxed ${headingTextClass}`}>
                    {currentRiddle.question}
                  </p>

                  {showClue && (
                    <p
                      className={`text-xs border-t pt-2.5 ${
                        isLightEra
                          ? 'text-slate-700 border-slate-300'
                          : 'text-[#D9C5A0]/85 border-white/[0.08]'
                      }`}
                    >
                      Whispered clue: {currentRiddle.clue}
                    </p>
                  )}
                </div>

                {/* Lockout Countdown Banner OR Answer Submission Form */}
                {isLockedOut && (
                  <div
                    role="alert"
                    className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-4 ${
                      isLightEra
                        ? 'border-red-500 bg-red-100 text-red-950'
                        : 'border-[#E44235]/45 bg-[#E44235]/15 text-[#FFDAD6]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 text-sm">
                      <AlertTriangle className="w-4 h-4 text-[#E44235] shrink-0" />
                      <span>Three wrong attempts — checkpoint locked</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono-num text-base font-bold shrink-0">
                      <Timer className="w-4 h-4 text-[#E44235]" />
                      {lockoutSeconds}s
                    </span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <label htmlFor="bouncer-answer-input" className="sr-only">
                      Your answer to The Bouncer security question
                    </label>
                    <input
                      ref={inputRef}
                      id="bouncer-answer-input"
                      type="text"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      disabled={isLockedOut || isUnlocking}
                      autoFocus
                      autoComplete="off"
                      placeholder={
                        isLockedOut
                          ? `Locked for ${lockoutSeconds}s...`
                          : 'Type your answer and press Enter...'
                      }
                      className={`flex-1 rounded-xl border px-4 py-3 text-sm focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
                        isLightEra
                          ? 'border-slate-400 bg-white text-slate-950 placeholder:text-slate-500 focus:border-blue-700'
                          : 'border-[#E8D6B5]/25 bg-[#11100F]/75 text-[#E8D6B5] placeholder:text-[#A9B5BC]/60 focus:border-[#E8D6B5]'
                      }`}
                    />

                    <MagneticButton
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={isLockedOut || isUnlocking}
                      className="sm:w-auto w-full shrink-0"
                    >
                      {isSupremeBypass ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          VIP Access Granted
                        </>
                      ) : isUnlocking ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Entering Floor...
                        </>
                      ) : isLockedOut ? (
                        <>
                          <Lock className="w-4 h-4" />
                          Wait {lockoutSeconds}s
                        </>
                      ) : (
                        <>
                          Verify Entry
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </MagneticButton>
                  </div>

                  {/* Attempt Meter */}
                  <div className={`flex items-center justify-between text-[11px] ${mutedTextClass}`}>
                    <span>
                      Case-insensitive · Leading/trailing spaces ignored
                    </span>
                    <div className="flex items-center gap-1.5" aria-label={`Wrong attempts: ${wrongAttempts} of 3`}>
                      <span>Strikes:</span>
                      {[0, 1, 2].map((idx) => (
                        <span
                          key={idx}
                          className={`w-2.5 h-2.5 rounded-full border transition-colors ${
                            idx < wrongAttempts
                              ? 'bg-[#E44235] border-[#E44235]'
                              : isLightEra
                                ? 'bg-transparent border-slate-400'
                                : 'bg-transparent border-[#A9B5BC]/45'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
