import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, RotateCcw, ShieldAlert, Sparkles, Zap } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTimeMachine } from '../context/TimeMachineContext.tsx';
import { casinoApi } from '../lib/api.ts';
import { playCasinoCue } from '../lib/sound.ts';
import type {
  InterviewAnswerOption,
  InterviewDifficulty,
  InterviewQuestion,
  PlayerProfile,
} from '../types/casino.ts';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';

interface InterviewShowdownViewProps {
  player: PlayerProfile | null;
  muted: boolean;
}

interface LocalInterviewStats {
  hired: number;
  fired: number;
  bestStreak: number;
}

const LOCAL_STATS_KEY = 'bsh_interview_stats';

function loadStats(): LocalInterviewStats {
  try {
    const raw = localStorage.getItem(LOCAL_STATS_KEY);
    if (raw) return JSON.parse(raw) as LocalInterviewStats;
  } catch {
    // ignore
  }
  return { hired: 0, fired: 0, bestStreak: 0 };
}

function saveStats(stats: LocalInterviewStats) {
  try {
    localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const DIFFICULTY_TIMER: Record<InterviewDifficulty, number> = {
  easy: 14,
  normal: 10,
  hard: 7,
};

export function InterviewShowdownView({ player, muted }: InterviewShowdownViewProps) {
  const { era } = useTimeMachine();
  const prefersReduced = useReducedMotion();

  const [questionsBank, setQuestionsBank] = useState<InterviewQuestion[]>([]);
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('normal');
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'hired' | 'fired'>('lobby');

  const [confidence, setConfidence] = useState(100);
  const [patience, setPatience] = useState(100);
  const [deck, setDeck] = useState<InterviewQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [typedChars, setTypedChars] = useState(0);

  const [wittyStreak, setWittyStreak] = useState(0);
  const [maxWittyStreak, setMaxWittyStreak] = useState(0);
  const [counterUnlocked, setCounterUnlocked] = useState(false);
  const [usedCounterMove, setUsedCounterMove] = useState(false);

  const [reactionLine, setReactionLine] = useState<string>(
    'Madame Prism adjusts her crystalline visor and opens your dossier.',
  );
  const [reactionPulse, setReactionPulse] = useState<'neutral' | 'hit' | 'ouch' | 'combo'>(
    'neutral',
  );
  const [awaitingNext, setAwaitingNext] = useState(false);
  const [stats, setStats] = useState<LocalInterviewStats>(() => loadStats());

  const timeoutGuardRef = useRef(false);

  useEffect(() => {
    casinoApi
      .getInterviewQuestions()
      .then((res) => setQuestionsBank(res.questions))
      .catch(() => {});
  }, []);

  const currentQuestion = deck[qIndex] || null;

  // Candidate Mood computed strictly from Confidence
  const candidateMood = useMemo(() => {
    if (confidence >= 65) return { label: 'Confident', color: '#E8D6B5', face: '😎' };
    if (confidence >= 30) return { label: 'Nervous', color: '#D9C5A0', face: '😬' };
    return { label: 'Panicking', color: '#E44235', face: '😰' };
  }, [confidence]);

  const finishMatch = useCallback(
    (outcome: 'hired' | 'fired', finalConf: number, finalPat: number, streakBest: number, usedCounter: boolean) => {
      setPhase(outcome);
      playCasinoCue(outcome === 'hired' ? 'win' : 'loss', muted);

      const nextStats: LocalInterviewStats = {
        hired: stats.hired + (outcome === 'hired' ? 1 : 0),
        fired: stats.fired + (outcome === 'fired' ? 1 : 0),
        bestStreak: Math.max(stats.bestStreak, streakBest),
      };
      setStats(nextStats);
      saveStats(nextStats);

      casinoApi
        .saveInterviewRecord({
          outcome,
          difficulty,
          finalConfidence: finalConf,
          finalPatience: finalPat,
          era,
          usedCounterMove: usedCounter,
          maxWittyStreak: streakBest,
        })
        .catch(() => {});
    },
    [difficulty, era, muted, stats],
  );

  const startMatch = () => {
    const source = questionsBank.length >= 6 ? questionsBank : [];
    if (source.length === 0) return;

    // Randomise question order AND answer order every game
    const randomised = shuffleArray(source).map((q) => ({
      ...q,
      answers: shuffleArray(q.answers),
    }));

    setDeck(randomised);
    setQIndex(0);
    setConfidence(100);
    setPatience(100);
    setWittyStreak(0);
    setMaxWittyStreak(0);
    setCounterUnlocked(false);
    setUsedCounterMove(false);
    setTimeLeft(DIFFICULTY_TIMER[difficulty]);
    setTypedChars(0);
    setAwaitingNext(false);
    setReactionPulse('neutral');
    setReactionLine('Apex Syndicate Interview commenced. Impress me before the clock runs dry.');
    timeoutGuardRef.current = false;
    setPhase('playing');
  };

  // Typewriter effect for current question
  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;
    setTypedChars(0);
    if (prefersReduced) {
      setTypedChars(currentQuestion.prompt.length);
      return;
    }
    const len = currentQuestion.prompt.length;
    const id = window.setInterval(() => {
      setTypedChars((c) => {
        if (c >= len) {
          window.clearInterval(id);
          return c;
        }
        return c + 2;
      });
    }, 24);
    return () => window.clearInterval(id);
  }, [phase, qIndex, currentQuestion, prefersReduced]);

  const advanceQuestion = useCallback(
    (nextConf: number, nextPat: number, nextBestStreak: number, didUseCounter: boolean) => {
      if (nextPat <= 0) {
        finishMatch('hired', nextConf, 0, nextBestStreak, didUseCounter);
        return;
      }
      if (nextConf <= 0) {
        finishMatch('fired', 0, nextPat, nextBestStreak, didUseCounter);
        return;
      }

      window.setTimeout(() => {
        setAwaitingNext(false);
        timeoutGuardRef.current = false;
        setQIndex((prev) => {
          const nxt = prev + 1;
          if (nxt >= deck.length) {
            // Reshuffle if both meters still > 0 so match always ends on Patience=0 or Confidence=0
            setDeck((d) =>
              shuffleArray(d).map((q) => ({ ...q, answers: shuffleArray(q.answers) })),
            );
            return 0;
          }
          return nxt;
        });
        setTimeLeft(DIFFICULTY_TIMER[difficulty]);
      }, 950);
    },
    [deck.length, difficulty, finishMatch],
  );

  // 10s / Difficulty Countdown Timer (never reset when Time Machine era changes!)
  useEffect(() => {
    if (phase !== 'playing' || awaitingNext) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (!timeoutGuardRef.current) {
            timeoutGuardRef.current = true;
            setAwaitingNext(true);
            setWittyStreak(0);
            const penalty = difficulty === 'hard' ? 25 : 15;
            const nextConf = Math.max(0, confidence - penalty);
            const nextPat = Math.max(0, patience - 5);
            setConfidence(nextConf);
            setPatience(nextPat);
            setReactionPulse('ouch');
            setReactionLine('Frozen in the headlights? Apex Syndicate doesn’t pay for silence.');
            playCasinoCue('loss', muted);
            advanceQuestion(nextConf, nextPat, maxWittyStreak, usedCounterMove);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    phase,
    awaitingNext,
    confidence,
    patience,
    difficulty,
    muted,
    maxWittyStreak,
    usedCounterMove,
    advanceQuestion,
  ]);

  const handleAnswer = (opt: InterviewAnswerOption) => {
    if (phase !== 'playing' || awaitingNext) return;
    setAwaitingNext(true);
    timeoutGuardRef.current = true;

    let dConf = 0;
    let dPat = 0;
    let nextStreak = wittyStreak;
    let pulse: 'hit' | 'ouch' | 'combo' = 'hit';

    if (opt.tier === 'witty') {
      dConf = 20;
      nextStreak = wittyStreak + 1;
      // Extra Feature: COMBO — 3 consecutive witty answers deal double Patience damage (-50)
      if (nextStreak >= 3) {
        dPat = -50;
        pulse = 'combo';
      } else {
        dPat = -25;
        pulse = 'hit';
      }
      if (nextStreak >= 2 && !usedCounterMove) {
        setCounterUnlocked(true);
      }
      playCasinoCue('win', muted);
    } else if (opt.tier === 'safe') {
      dConf = -10;
      dPat = -10;
      nextStreak = 0;
      pulse = 'ouch';
      playCasinoCue('deal', muted);
    } else {
      dConf = -20;
      dPat = -20;
      nextStreak = 0;
      pulse = 'ouch';
      playCasinoCue('loss', muted);
    }

    const nextConf = Math.max(0, Math.min(100, confidence + dConf));
    const nextPat = Math.max(0, Math.min(100, patience + dPat));
    const nextBest = Math.max(maxWittyStreak, nextStreak);

    setWittyStreak(nextStreak);
    setMaxWittyStreak(nextBest);
    setConfidence(nextConf);
    setPatience(nextPat);
    setReactionPulse(pulse);
    setReactionLine(
      pulse === 'combo'
        ? `3× WITTY COMBO! Double Patience damage! — "${opt.reaction}"`
        : opt.reaction,
    );

    advanceQuestion(nextConf, nextPat, nextBest, usedCounterMove);
  };

  const handleCounterQuestion = () => {
    if (phase !== 'playing' || awaitingNext || !counterUnlocked || usedCounterMove) return;
    setAwaitingNext(true);
    timeoutGuardRef.current = true;
    setUsedCounterMove(true);
    setCounterUnlocked(false);

    const nextConf = Math.min(100, confidence + 15);
    const nextPat = Math.max(0, patience - 35);

    setConfidence(nextConf);
    setPatience(nextPat);
    setReactionPulse('combo');
    setReactionLine(
      'COUNTER-QUESTION ACTIVATED! "Tell me, Madame Prism—why should I join YOUR rival desk?" (-35 Patience)',
    );
    playCasinoCue('win', muted);

    advanceQuestion(nextConf, nextPat, maxWittyStreak, true);
  };

  // Era-specific office visual styling (Drop 4 Bonus)
  const officeBanner =
    era === '1999'
      ? 'PIXEL OFFICE 99 · APEX_SYNDICATE_HR.EXE · 56K INTERVIEW'
      : era === '2010'
        ? 'Apex Syndicate Web 2.0 Talent Portal · Glossy Assessment Suite'
        : era === '2077'
          ? 'NEO-APEX SYNDICATE // CYBER-INTERVIEW CHAMBER 2077'
          : 'Apex Syndicate · Rival Executive Assessment Chamber';

  return (
    <div className="space-y-6 pb-20 sm:pb-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
            Drop 3 · Rival Showdown
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
            Hire or Fire: Apex Syndicate
          </h1>
          <p className="mt-1 text-xs text-[#A9B5BC]">{officeBanner}</p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono-num text-[#A9B5BC]">
          <span>Hired: {stats.hired}</span>
          <span>·</span>
          <span>Rejected: {stats.fired}</span>
          <span>·</span>
          <span>Best Witty Streak: {stats.bestStreak}</span>
        </div>
      </div>

      {/* Main Arena Card */}
      <PhysicsCard
        tiltStrength={2}
        magneticStrength={1}
        accentGlow="silver"
        className={`p-6 sm:p-8 ${
          era === '1999'
            ? 'border-4'
            : era === '2077'
              ? 'shadow-[0_0_32px_rgba(241,91,181,0.35)]'
              : ''
        }`}
      >
        {/* Top Two Meters: Candidate Confidence & Interviewer Patience */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-white/[0.1]">
          <div
            className="space-y-2"
            data-mascot-hint="Keep your confidence high. Your interview depends on it!"
            data-mascot-priority="game"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#E8D6B5]">
                Candidate Confidence ({player?.name || 'You'})
              </span>
              <span className="font-mono-num font-bold text-[#E8D6B5]">{confidence} / 100</span>
            </div>
            <div className="h-3.5 rounded-full bg-black/50 border border-white/[0.15] overflow-hidden">
              <motion.div
                animate={{ width: `${confidence}%` }}
                transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                className="h-full rounded-full"
                style={{
                  background:
                    confidence >= 65
                      ? 'linear-gradient(90deg, #8F704B, #E8D6B5)'
                      : confidence >= 30
                        ? 'linear-gradient(90deg, #b45309, #fbbf24)'
                        : 'linear-gradient(90deg, #991b1b, #E44235)',
                }}
              />
            </div>
            <p className="text-xs text-[#A9B5BC]">
              Candidate Mood:{' '}
              <span className="font-semibold" style={{ color: candidateMood.color }}>
                {candidateMood.face} {candidateMood.label}
              </span>
            </p>
          </div>

          <div
            className="space-y-2"
            data-mascot-hint="Drain Madame Prism's patience to zero with sharp witty answers before your confidence hits zero!"
            data-mascot-priority="game"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#A9B5BC]">
                Interviewer Patience (Madame Prism)
              </span>
              <span className="font-mono-num font-bold text-[#E44235]">{patience} / 100</span>
            </div>
            <div className="h-3.5 rounded-full bg-black/50 border border-white/[0.15] overflow-hidden">
              <motion.div
                animate={{ width: `${patience}%` }}
                transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                className="h-full rounded-full bg-gradient-to-r from-[#4f46e5] via-[#9333ea] to-[#E44235]"
              />
            </div>
            <p className="text-xs text-[#A9B5BC]">
              Target: Drain Madame Prism’s Patience to 0 before your Confidence collapses
            </p>
          </div>
        </div>

        {/* LOBBY PHASE */}
        {phase === 'lobby' && (
          <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col items-center text-center gap-4 p-6 rounded-2xl bg-[#141122]/75 border border-indigo-400/25">
              {/* Rival Mascot: Madame Prism */}
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-900 via-slate-900 to-rose-900 border-2 border-indigo-300/40 flex items-center justify-center shadow-xl">
                <svg viewBox="0 0 80 80" className="w-16 h-16">
                  <polygon
                    points="40,8 70,32 58,70 22,70 10,32"
                    fill="#1e1b4b"
                    stroke="#a5b4fc"
                    strokeWidth="2.5"
                  />
                  <rect x="20" y="30" width="40" height="11" rx="4" fill="#f43f5e" />
                  <line x1="28" y1="54" x2="52" y2="54" stroke="#e2e8f0" strokeWidth="2.5" />
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-indigo-300">
                  Rival Interviewer
                </p>
                <h2 className="font-display text-xl font-semibold text-white">Madame Prism</h2>
                <p className="text-xs text-slate-300 mt-1">
                  Chief Talent Inquisitor · Apex Syndicate
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-[#E8D6B5]">
                  Prove Your Wit Under Fire
                </h2>
                <p className="text-sm text-[#A9B5BC] leading-relaxed">
                  Select <strong>Witty</strong> answers (+20 Confidence, -25 Patience) to outmaneuver
                  Apex Syndicate. Chain 3 witty replies for a <strong>2× Combo</strong>, or unlock
                  your <strong>Counter-Question Super Move</strong> after 2 in a row.
                </p>
              </div>

              <div
                className="space-y-2"
                data-mascot-hint="Select timer speed: Easy gives 14s per question, Normal 10s, and Hard 7s."
                data-mascot-priority="game"
              >
                <p className="text-xs text-[#A9B5BC]">Select Difficulty</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['easy', 'normal', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                        difficulty === d
                          ? 'bg-[#E8D6B5] text-[#11100F] border-[#E8D6B5]'
                          : 'bg-white/[0.04] text-[#E8D6B5] border-white/[0.14] hover:bg-white/[0.08]'
                      }`}
                    >
                      {d} ({DIFFICULTY_TIMER[d]}s)
                    </button>
                  ))}
                </div>
              </div>

              <MagneticButton
                variant="primary"
                size="lg"
                disabled={questionsBank.length === 0}
                onClick={startMatch}
              >
                Begin Interview Showdown
              </MagneticButton>
            </div>
          </div>
        )}

        {/* PLAYING PHASE */}
        {phase === 'playing' && currentQuestion && (
          <div className="pt-6 space-y-6">
            {/* Interviewer Header + Timer + Streak/Super Move */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <motion.div
                  key={reactionLine}
                  animate={
                    prefersReduced
                      ? undefined
                      : reactionPulse === 'combo'
                        ? { rotate: [0, -10, 10, -6, 0], scale: [1, 1.12, 1] }
                        : reactionPulse === 'hit'
                          ? { x: [0, -6, 6, 0] }
                          : { scale: [1, 1.04, 1] }
                  }
                  transition={{ duration: 0.4 }}
                  className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-900 via-slate-900 to-rose-900 border border-indigo-300/40 flex items-center justify-center shrink-0"
                >
                  <svg viewBox="0 0 80 80" className="w-12 h-12">
                    <polygon
                      points="40,8 70,32 58,70 22,70 10,32"
                      fill="#1e1b4b"
                      stroke={reactionPulse === 'combo' ? '#fbbf24' : '#a5b4fc'}
                      strokeWidth="2.5"
                    />
                    <rect
                      x="20"
                      y="30"
                      width="40"
                      height={reactionPulse === 'hit' || reactionPulse === 'combo' ? '6' : '11'}
                      rx="3"
                      fill="#f43f5e"
                    />
                    <line x1="28" y1="54" x2="52" y2="54" stroke="#e2e8f0" strokeWidth="2.5" />
                  </svg>
                </motion.div>

                <div className="space-y-1">
                  <p className="text-xs text-indigo-300 font-medium">
                    Madame Prism · Apex Syndicate
                  </p>
                  <p className="text-sm text-[#E8D6B5]">{reactionLine}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                {wittyStreak > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-mono-num text-[#E8D6B5]">
                    <Flame className="w-3.5 h-3.5 text-[#E44235]" />
                    {wittyStreak}× Streak
                  </span>
                )}
                <div
                  className={`px-3.5 py-2 rounded-xl border font-mono-num text-sm font-bold ${
                    timeLeft <= 3
                      ? 'border-[#E44235] bg-[#E44235]/20 text-[#F5A8A2]'
                      : 'border-white/[0.16] bg-white/[0.05] text-[#E8D6B5]'
                  }`}
                >
                  {timeLeft}s
                </div>
              </div>
            </div>

            {/* Typewriter Question Box */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#11100F]/65 border border-white/[0.14]">
              <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC] mb-2">
                Question {qIndex + 1} · {difficulty.toUpperCase()}
              </p>
              <p className="font-display text-lg sm:text-2xl font-semibold text-[#E8D6B5] min-h-[3.5rem]">
                {currentQuestion.prompt.slice(0, typedChars)}
                {typedChars < currentQuestion.prompt.length && (
                  <span className="inline-block w-2 h-5 bg-[#E8D6B5] ml-1 animate-pulse align-middle" />
                )}
              </p>
            </div>

            {/* Counter-Question Super Move */}
            <AnimatePresence>
              {counterUnlocked && !usedCounterMove && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-[#E8D6B5]/45 bg-[#E8D6B5]/10"
                >
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-[#E8D6B5]">
                    <Zap className="w-4 h-4 text-[#E44235]" />
                    <span>
                      <strong>Super Move Ready:</strong> Turn the tables on Madame Prism (-35 Patience, +15 Confidence).
                    </span>
                  </div>
                  <MagneticButton
                    variant="primary"
                    size="sm"
                    disabled={awaitingNext}
                    onClick={handleCounterQuestion}
                  >
                    Use Counter-Question
                  </MagneticButton>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 3 Answer Choices (marked non-interruptible during countdown) */}
            <div className="grid grid-cols-1 gap-3" data-interview-answer="true">
              {currentQuestion.answers.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  data-interview-answer="true"
                  disabled={awaitingNext}
                  onClick={() => handleAnswer(opt)}
                  className="w-full text-left p-4 rounded-xl border border-white/[0.15] bg-white/[0.04] hover:bg-white/[0.1] hover:border-[#E8D6B5]/45 transition-all cursor-pointer disabled:opacity-50 flex items-start gap-3"
                >
                  <span className="font-mono-num text-xs text-[#A9B5BC] mt-0.5">
                    0{idx + 1}.
                  </span>
                  <span className="text-sm text-[#E8D6B5] leading-relaxed">{opt.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* HIRED / FIRED END SCREENS */}
        {(phase === 'hired' || phase === 'fired') && (
          <div className="py-10 text-center space-y-6 max-w-lg mx-auto">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl border border-[#E8D6B5]/35 bg-white/[0.05]">
              {phase === 'hired' ? (
                <Sparkles className="w-7 h-7 text-[#E8D6B5]" />
              ) : (
                <ShieldAlert className="w-7 h-7 text-[#E44235]" />
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
                Apex Syndicate Decision
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#E8D6B5]">
                {phase === 'hired' ? "YOU'RE HIRED" : "We'll get back to you..."}
              </h2>
              <p className="text-sm text-[#A9B5BC]">
                {phase === 'hired'
                  ? 'Madame Prism threw her clipboard across the room. The rival executive seat is yours.'
                  : 'Your composure hit zero under the spotlight. Barnaby suggests returning to the blackjack felt.'}
              </p>
            </div>

            <div className="flex justify-center gap-6 text-xs font-mono-num text-[#A9B5BC] border-y border-white/[0.09] py-3">
              <span>Final Confidence: {confidence}</span>
              <span>·</span>
              <span>Final Patience: {patience}</span>
              <span>·</span>
              <span>Max Streak: {maxWittyStreak}</span>
            </div>

            <MagneticButton variant="primary" size="lg" onClick={startMatch}>
              <RotateCcw className="w-4 h-4" />
              REMATCH
            </MagneticButton>
          </div>
        )}
      </PhysicsCard>
    </div>
  );
}
