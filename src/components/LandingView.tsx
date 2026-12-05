import React, { useEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { GAME_CATALOG, HERO_LIQUID_CHROME_IMAGE } from '../data/gameCatalog.ts';
import type {
  CasinoTable,
  GameSlug,
  LeaderboardEntry,
  PlayerProfile,
  RawFeedbackRecord,
} from '../types/casino.ts';
import { useMascot } from '../context/MascotContext.tsx';
import { useTimeMachine } from '../context/TimeMachineContext.tsx';
import { DotMatrixTokenReveal } from './DotMatrixTokenReveal.tsx';
import { FeedbackLedgerSection } from './FeedbackLedgerSection.tsx';
import { LiquidImage } from './LiquidImage.tsx';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';
import { RoastMyFormSection } from './RoastMyFormSection.tsx';
import { RunawayButton } from './RunawayButton.tsx';

interface LandingViewProps {
  player: PlayerProfile | null;
  tables: CasinoTable[];
  leaderboard: LeaderboardEntry[];
  feedbackRecords: RawFeedbackRecord[];
  canRecommend?: boolean;
  onFeedbackUpdated: (records: RawFeedbackRecord[]) => void;
  onEnterCasino: () => void;
  onOpenInterview: () => void;
  onSelectGame: (slug: GameSlug) => void;
  onNavigateView: (view: 'dashboard' | 'games' | 'leaderboard') => void;
}

export function LandingView({
  player,
  tables,
  leaderboard,
  feedbackRecords,
  canRecommend = true,
  onFeedbackUpdated,
  onEnterCasino,
  onOpenInterview,
  onSelectGame,
  onNavigateView,
}: LandingViewProps) {
  const prefersReduced = useReducedMotion();
  const { era } = useTimeMachine();
  const { recommendSection, cancelSectionRecommendation } = useMascot();
  const heroRef = useRef<HTMLElement | null>(null);
  const incomingLayerRef = useRef<HTMLDivElement | null>(null);

  // Scroll-position-driven handoff: tracks 0 -> 1 as incoming hero rises up & over sticky intro
  const { scrollYProgress: handoffProgress } = useScroll({
    target: incomingLayerRef,
    offset: ['start end', 'start 64px'],
  });

  const incomingContentY = useTransform(handoffProgress, [0, 1], [36, 0]);
  const incomingLayerBorderOpacity = useTransform(handoffProgress, [0, 0.85, 1], [0.85, 0.45, 0.15]);

  const rawLensX = useMotionValue(0);
  const rawLensY = useMotionValue(0);
  const lensX = useSpring(rawLensX, { stiffness: 120, damping: 22 });
  const lensY = useSpring(rawLensY, { stiffness: 120, damping: 22 });

  const openTables = tables.filter((t) => t.status === 'open').length;
  const activeSeats = tables.reduce((acc, t) => acc + t.currentPlayers, 0);

  // Fast 0.6s section recommendations via IntersectionObserver (strictly separate from 2.1s hover tips)
  useEffect(() => {
    if (!canRecommend) return;

    const sectionMessages: Record<string, string> = {
      'games-showcase': 'Try exploring the available games!',
      'live-tables-preview': 'Check out the available tables before choosing one.',
      'leaderboard-preview': "Curious who's leading? Take a look at the rankings!",
      'feedback-ledger': 'See what other visitors think about us!',
      'house-ethos': "Think you've got what it takes? Try the interview!",
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            cancelSectionRecommendation(entry.target.id);
          }
        });

        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            const message = sectionMessages[id];
            if (message) {
              recommendSection(id, message);
            }
          }
        }
      },
      {
        threshold: 0.32,
        rootMargin: '-64px 0px -12% 0px',
      },
    );

    Object.keys(sectionMessages).forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      observer.disconnect();
      cancelSectionRecommendation();
    };
  }, [canRecommend, cancelSectionRecommendation, recommendSection]);

  const scrollToFloorHero = () => {
    const el = document.getElementById('floor-hero');
    if (el) {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReduced || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width * 0.35)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height * 0.45)) * 0.16;
    rawLensX.set(Math.max(-48, Math.min(48, dx)));
    rawLensY.set(Math.max(-36, Math.min(36, dy)));
  };

  const incomingSurfaceClass =
    era === '1999'
      ? 'bg-[#000080]'
      : era === '2010'
        ? 'bg-[#dce9f9]'
        : era === '2077'
          ? 'bg-gradient-to-b from-[#05020d] via-[#05020d]/95 to-[#05020d]/85 backdrop-blur-2xl'
          : 'bg-gradient-to-b from-[#11100F] via-[#11100F]/[0.94] to-[#11100F]/65 backdrop-blur-2xl';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar: Strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-[#E8D6B5]/[0.12] bg-[#11100F]/65 backdrop-blur-xl">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-base sm:text-lg font-bold tracking-[0.06em] text-[#E8D6B5] whitespace-nowrap shrink-0"
          >
            THE BEASHTS
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#A9B5BC]">
            <a
              href="#games-showcase"
              className="hover:text-[#E8D6B5] transition-colors whitespace-nowrap shrink-0"
            >
              Games
            </a>
            <a
              href="#live-tables-preview"
              className="hover:text-[#E8D6B5] transition-colors whitespace-nowrap shrink-0"
            >
              Tables
            </a>
            <a
              href="#leaderboard-preview"
              className="hover:text-[#E8D6B5] transition-colors whitespace-nowrap shrink-0"
            >
              Leaderboard
            </a>
            <a
              href="#feedback-ledger"
              className="hover:text-[#E8D6B5] transition-colors whitespace-nowrap shrink-0"
            >
              Feedback
            </a>
            <a
              href="#roast-my-form"
              className="hover:text-[#E8D6B5] transition-colors whitespace-nowrap shrink-0"
            >
              VIP Pass
            </a>
            <button
              type="button"
              onClick={onOpenInterview}
              className="hover:text-[#E8D6B5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hire or Fire
            </button>
          </nav>

          <div className="shrink-0">
            <MagneticButton variant="primary" size="sm" onClick={onEnterCasino}>
              {player ? 'Open Dashboard' : 'Enter Casino'}
              <ArrowRight className="w-3.5 h-3.5" />
            </MagneticButton>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Layered Section Transition Wrapper: Sticky Outgoing Intro + Rising Incoming Floor */}
        <div className="relative">
          {/* Layer 1 (z-10, sticky): Outgoing Dot-Matrix Reveal Stage */}
          <DotMatrixTokenReveal
            era={era}
            scrollProgress={handoffProgress}
            onExplore={scrollToFloorHero}
          />

          {/* Layer 2 (z-20): Incoming Hero & Floor Content gliding UP AND OVER */}
          <div
            ref={incomingLayerRef}
            id="floor-hero"
            className={`relative z-20 scroll-mt-16 shadow-[0_-32px_90px_rgba(0,0,0,0.92)] ${incomingSurfaceClass}`}
          >
            {/* Leading Specular Edge Highlight on the Overlapping Incoming Sheet */}
            <motion.div
              aria-hidden="true"
              style={{ opacity: incomingLayerBorderOpacity }}
              className="pointer-events-none h-px w-full bg-gradient-to-r from-transparent via-[#E8D6B5]/65 to-transparent"
            />

            {/* Hero Split Section with Prominent Interactive Liquid-Glass Refraction Composition */}
            <motion.section
              ref={heroRef}
              onPointerMove={handleHeroPointerMove}
              style={prefersReduced ? undefined : { y: incomingContentY }}
              className="relative max-w-[1320px] mx-auto px-5 sm:px-8 pt-12 pb-14 lg:pt-18 lg:pb-20 overflow-hidden"
            >
          {/* SVG-Displaced Optical Liquid-Glass Body interacting with Hero Typography */}
          <motion.div
            aria-hidden="true"
            style={prefersReduced ? undefined : { x: lensX, y: lensY }}
            className="pointer-events-none absolute -top-6 left-[2%] sm:left-[6%] w-[320px] sm:w-[480px] h-[300px] sm:h-[400px] z-0"
          >
            <div
              className="animate-liquid-morph w-full h-full border border-[#E8D6B5]/25 shadow-[inset_0_0_60px_rgba(232,214,181,0.16)]"
              style={{
                filter: prefersReduced ? undefined : 'url(#liquid-glass-refract)',
                background:
                  'radial-gradient(circle at 32% 30%, rgba(232, 214, 181, 0.24) 0%, rgba(143, 112, 75, 0.16) 44%, rgba(228, 66, 53, 0.08) 72%, rgba(17, 16, 15, 0.05) 100%)',
                backdropFilter: 'blur(6px) contrast(1.15)',
                WebkitBackdropFilter: 'blur(6px) contrast(1.15)',
              }}
            />
          </motion.div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-between gap-8 py-2"
            >
              <div className="space-y-6">
                <p className="text-xs tracking-[0.18em] uppercase text-[#D9C5A0]">
                  THE BEASHTS · Liquid Glass Floor · Virtual Chips
                </p>

                <h1
                  className="relative font-display font-bold leading-[0.94] tracking-[-0.03em] text-balance"
                  style={{ fontSize: 'clamp(2.85rem, 5.6vw, 5.25rem)' }}
                >
                  <span className="liquid-chrome-text block">FEST</span>
                  <span className="text-[#E8D6B5] block">CASINO</span>
                  <span className="text-[#E44235] block">NIGHT</span>
                </h1>

                <p className="text-base sm:text-lg text-[#D9C5A0]/85 max-w-xl leading-relaxed">
                  An experimental midnight gaming floor sculpted in liquid bronze, champagne glass,
                  and obsidian reflections. Take your seat at live Blackjack, European Roulette,
                  Punto Banco, and the Dice Vault.
                </p>
              </div>

              <div className="flex flex-wrap items-start gap-4 pt-2">
                <RunawayButton
                  label={player ? 'Resume Floor Session' : 'ENTER CASINO'}
                  surrenderLabel={player ? 'Fine. You win. · Resume Floor' : 'Fine. You win.'}
                  onAction={onEnterCasino}
                >
                  <ArrowRight className="w-4 h-4" />
                </RunawayButton>

                <MagneticButton
                  variant="secondary"
                  size="lg"
                  onClick={() => onNavigateView(player ? 'leaderboard' : 'games')}
                >
                  {player ? 'View Standings' : 'Explore Salons'}
                </MagneticButton>

                <MagneticButton
                  variant="ghost"
                  size="lg"
                  onClick={onOpenInterview}
                >
                  Hire or Fire Showdown
                </MagneticButton>
              </div>
            </motion.div>

            {/* Hero 3D Liquid Chrome Visual inside PhysicsCard */}
            <div className="lg:col-span-6 flex">
              <PhysicsCard
                enableFloat
                tiltStrength={6}
                magneticStrength={4}
                accentGlow="champagne"
                className="w-full min-h-[300px] lg:min-h-[440px]"
              >
                <div className="relative h-full w-full min-h-[300px] lg:min-h-[440px] bg-gradient-to-br from-[#292522] via-[#171513] to-[#11100F]">
                  <div className="absolute inset-0">
                    <LiquidImage
                      src={HERO_LIQUID_CHROME_IMAGE}
                      alt="Sculpted liquid chrome wave suspended over dark obsidian glass"
                      className="w-full h-full opacity-95"
                    />
                  </div>
                  {/* Optical refraction lens overlay over hero imagery */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-35 mix-blend-screen"
                    style={{
                      filter: prefersReduced ? undefined : 'url(#liquid-glass-refract)',
                      background:
                        'radial-gradient(circle at 60% 40%, rgba(232,214,181,0.32), transparent 60%)',
                    }}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#11100F]/90 via-[#11100F]/20 to-transparent" />
                  <div className="pointer-events-none relative z-10 h-full flex flex-col justify-end p-6 sm:p-8">
                    <div className="flex items-end justify-between gap-4 border-t border-[#E8D6B5]/[0.18] pt-4">
                      <div>
                        <p className="text-xs text-[#D9C5A0]/80">Featured Salon</p>
                        <p className="font-display text-lg sm:text-xl font-semibold text-[#E8D6B5]">
                          Obsidian Liquid Vault
                        </p>
                      </div>
                      <p className="font-mono-num text-xs text-[#E8D6B5]/85">
                        2,500 Starting Chips
                      </p>
                    </div>
                  </div>
                </div>
              </PhysicsCard>
            </div>
          </div>

          {/* 4-Column Floor Telemetry Strip */}
          <div className="relative z-10 mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <PhysicsCard className="p-5" tiltStrength={4} magneticStrength={3}>
              <p className="text-xs text-[#A9B5BC]">Active Salons</p>
              <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
                {openTables} / {tables.length}
              </p>
              <p className="mt-1 text-xs text-[#A9B5BC]/80">Tables accepting seats</p>
            </PhysicsCard>

            <PhysicsCard className="p-5" tiltStrength={4} magneticStrength={3} accentGlow="red">
              <p className="text-xs text-[#A9B5BC]">Seated Guests</p>
              <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
                {activeSeats}
              </p>
              <p className="mt-1 text-xs text-[#A9B5BC]/80">Live floor occupancy</p>
            </PhysicsCard>

            <PhysicsCard className="p-5" tiltStrength={4} magneticStrength={3} accentGlow="silver">
              <p className="text-xs text-[#A9B5BC]">House Disciplines</p>
              <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
                04
              </p>
              <p className="mt-1 text-xs text-[#A9B5BC]/80">Server-verified engines</p>
            </PhysicsCard>

            <PhysicsCard className="p-5" tiltStrength={4} magneticStrength={3}>
              <p className="text-xs text-[#A9B5BC]">Top Stack</p>
              <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
                {(leaderboard[0]?.chips ?? 18450).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#A9B5BC]/80 truncate">
                Held by {leaderboard[0]?.name ?? 'Elena Vance'}
              </p>
            </PhysicsCard>
          </div>
            </motion.section>

        {/* Games Showcase */}
        <section id="games-showcase" className="max-w-[1320px] mx-auto px-5 sm:px-8 py-12 border-t border-white/[0.08] scroll-mt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
                01. Gaming Floor
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
                Four Signature Salons
              </h2>
            </div>
            <p className="text-sm text-[#A9B5BC] max-w-md">
              Hover or tap any table card to experience liquid-glass refraction before taking your seat.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {GAME_CATALOG.map((game, index) => {
              const matchingTables = tables.filter((t) => t.game === game.slug && t.status === 'open');
              return (
                <PhysicsCard
                  key={game.slug}
                  interactive
                  onClick={() => onSelectGame(game.slug)}
                  floatDelay={index * 0.4}
                  accentGlow={index % 2 === 1 ? 'red' : 'champagne'}
                  data-mascot-hint={`Need help? Click to enter ${game.title} — ${game.rulesSummary}`}
                  data-mascot-priority="game"
                  className="group"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 h-full">
                    <div className="sm:col-span-5 relative min-h-[190px] bg-gradient-to-br from-[#292522] to-[#11100F] overflow-hidden">
                      <LiquidImage
                        src={game.image}
                        alt={game.title}
                        className="w-full h-full"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#11100F]/80 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#11100F]/40" />
                    </div>
                    <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#A9B5BC]">
                          {game.subtitle} · {matchingTables.length} Open
                        </p>
                        <h3 className="mt-1 font-display text-xl font-semibold text-[#E8D6B5]">
                          {game.title}
                        </h3>
                        <p className="mt-2 text-sm text-[#A9B5BC] leading-relaxed">
                          {game.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-white/[0.09]">
                        <span className="font-mono-num text-xs text-[#E8D6B5]/85">
                          {game.payoutHighlight}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E44235] group-hover:translate-x-0.5 transition-transform">
                          Join Table
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </PhysicsCard>
              );
            })}
          </div>
        </section>

        {/* Live Tables & Leaderboard Preview Split */}
        <section id="live-tables-preview" className="max-w-[1320px] mx-auto px-5 sm:px-8 py-12 border-t border-white/[0.08] scroll-mt-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7">
              <div className="mb-6">
                <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
                  02. Live Table Availability
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-[#E8D6B5]">
                  Floor Seating Status
                </h2>
              </div>

              <PhysicsCard className="p-6" tiltStrength={3.5} magneticStrength={2}>
                <div className="divide-y divide-white/[0.08]">
                  {tables.map((tbl) => (
                    <div
                      key={tbl.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="min-w-[180px]">
                        <p className="text-sm font-medium text-[#E8D6B5]">{tbl.name}</p>
                        <p className="text-xs text-[#A9B5BC]">
                          {tbl.code} · {tbl.dealerName} · Min {tbl.minBet} Chips
                        </p>
                      </div>
                      <div className="flex items-center gap-6">
                        <span className="font-mono-num text-xs text-[#A9B5BC]">
                          {tbl.currentPlayers}/{tbl.maxPlayers} Seated
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            tbl.status === 'open'
                              ? 'text-[#E8D6B5]'
                              : tbl.status === 'occupied'
                                ? 'text-[#E44235]'
                                : 'text-[#A9B5BC]/60'
                          }`}
                        >
                          {tbl.status === 'open'
                            ? 'Open'
                            : tbl.status === 'occupied'
                              ? 'Full'
                              : 'Maintenance'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </PhysicsCard>
            </div>

            <div id="leaderboard-preview" className="lg:col-span-5">
              <div className="mb-6">
                <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
                  03. Night Standings
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-[#E8D6B5]">
                  Top Stacks
                </h2>
              </div>

              <PhysicsCard
                className="p-6"
                tiltStrength={3.5}
                magneticStrength={2}
                accentGlow="silver"
                data-mascot-hint="Here you'll find the players holding the highest chip balances."
              >
                <div className="divide-y divide-white/[0.08]">
                  {leaderboard.slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num text-xs w-6 text-[#A9B5BC]">
                          0{entry.rank}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#E8D6B5] truncate">
                            {entry.name}
                          </p>
                          <p className="text-xs text-[#A9B5BC] truncate">
                            {entry.playerCode} · {entry.houseTitle}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-sm font-semibold text-[#E8D6B5] shrink-0">
                        {entry.chips.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </PhysicsCard>
            </div>
          </div>
        </section>

        {/* Drop 5/8: Guest Feedback Ledger */}
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-12 border-t border-white/[0.08]">
          <FeedbackLedgerSection
            rawRecords={feedbackRecords}
            player={player}
            onRecordsUpdated={onFeedbackUpdated}
          />
        </div>

        {/* Drop 8/8: Roast My Form — VIP Table Pass */}
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-12 border-t border-white/[0.08]">
          <RoastMyFormSection player={player} sectionIndexLabel="05. Roast My Form" />
        </div>

        {/* House Ethos */}
        <section id="house-ethos" className="max-w-[1320px] mx-auto px-5 sm:px-8 py-12 border-t border-white/[0.08]">
          <PhysicsCard className="p-7 sm:p-10" tiltStrength={3} magneticStrength={2}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-2">
                <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
                  Fest Casino Protocol
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#E8D6B5]">
                  Virtual Chips Only · Cryptographically Fair Server Draws
                </h2>
                <p className="text-sm text-[#A9B5BC] leading-relaxed">
                  Every newly registered Fest Guest opens with 2,500 virtual chips. All card deals,
                  roulette pockets, and dice rolls resolve server-side and update the live festival
                  leaderboard immediately.
                </p>
              </div>
              <div className="lg:col-span-4 flex lg:justify-end">
                <MagneticButton variant="primary" size="lg" onClick={onEnterCasino}>
                  {player ? 'Return to Dashboard' : 'Claim 2,500 Chips'}
                  <ArrowRight className="w-4 h-4" />
                </MagneticButton>
              </div>
            </div>
          </PhysicsCard>
        </section>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/[0.08] py-6 pb-24">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A9B5BC]">
          <span>THE BEASHTS · FEST CASINO NIGHT · Virtual Event Lounge</span>
          <span>Play Responsibly · Virtual Festival Chips Have No Monetary Value</span>
        </div>
      </footer>
    </div>
  );
}
