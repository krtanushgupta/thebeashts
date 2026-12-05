import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AdminView } from './components/AdminView.tsx';
import { AuthView } from './components/AuthView.tsx';
import { BouncerCheckpoint } from './components/BouncerCheckpoint.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { GameStageView } from './components/GameStageView.tsx';
import { GamesHubView } from './components/GamesHubView.tsx';
import { type AppRoute, GlassNav } from './components/GlassNav.tsx';
import { FeedbackLedgerSection } from './components/FeedbackLedgerSection.tsx';
import { InterviewShowdownView } from './components/InterviewShowdownView.tsx';
import { LandingView } from './components/LandingView.tsx';
import { LeaderboardView } from './components/LeaderboardView.tsx';
import { LiquidBackdrop } from './components/LiquidBackdrop.tsx';
import { MagneticButton } from './components/MagneticButton.tsx';
import { MascotWidget } from './components/MascotWidget.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { RoastMyFormSection } from './components/RoastMyFormSection.tsx';
import { TimeMachineSwitch } from './components/TimeMachineSwitch.tsx';
import { MascotProvider, useMascot } from './context/MascotContext.tsx';
import { TimeMachineProvider, useTimeMachine } from './context/TimeMachineContext.tsx';
import { casinoApi, getStoredToken, setStoredToken } from './lib/api.ts';
import {
  calculateFeedbackSummary,
  decodeAndSortFeedback,
  INITIAL_RAW_FEEDBACK_RECORDS,
} from './lib/feedback.ts';
import { isSupabaseClientConfigured, supabaseClient } from './lib/supabase.ts';
import type {
  ActivityRecord,
  CasinoTable,
  GameSlug,
  LeaderboardEntry,
  PlayerProfile,
  RawFeedbackRecord,
} from './types/casino.ts';

function Retro1999Banner() {
  return (
    <div className="w-full bg-[#000080] border-b-2 border-white text-[#ffff00] px-3 py-1.5 flex items-center justify-between gap-4 overflow-hidden text-xs font-mono">
      <div className="flex-1 overflow-hidden whitespace-nowrap">
        <div className="inline-block era-1999-marquee font-bold tracking-wider">
          *** WELCOME TO THE BEASHTS FEST CASINO NIGHT 1999 *** BEST VIEWED IN 800x600 *** HOT NEW GAME: HIRE OR FIRE SHOWDOWN *** FREE 2,500 VIRTUAL CHIPS ***
        </div>
      </div>
      <div className="shrink-0 bg-black border border-white px-2 py-0.5 text-[#00ff00] font-bold">
        You are visitor #000042
      </div>
    </div>
  );
}

function CasinoShell() {
  const prefersReduced = useReducedMotion();
  const { era } = useTimeMachine();
  const { syncFeedbackSummary } = useMascot();

  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [tables, setTables] = useState<CasinoTable[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [activity, setActivity] = useState<ActivityRecord[]>([]);
  const [feedbackRecords, setFeedbackRecords] = useState<RawFeedbackRecord[]>(
    INITIAL_RAW_FEEDBACK_RECORDS,
  );
  const [route, setRoute] = useState<AppRoute>('home');
  const [showAuth, setShowAuth] = useState(false);
  const [activeTable, setActiveTable] = useState<CasinoTable | null>(null);
  const [pendingGameSlug, setPendingGameSlug] = useState<GameSlug | null>(null);
  const [booting, setBooting] = useState(true);
  const [muted, setMuted] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bouncerCleared, setBouncerCleared] = useState(false);

  useEffect(() => {
    const decoded = decodeAndSortFeedback(feedbackRecords);
    const summary = calculateFeedbackSummary(decoded);
    syncFeedbackSummary(summary);
  }, [feedbackRecords, syncFeedbackSummary]);

  const loadPublicFloor = useCallback(async () => {
    try {
      const [tblRes, lbRes, fbRes] = await Promise.all([
        casinoApi.getTables(),
        casinoApi.getLeaderboard(),
        casinoApi.getFeedback(),
      ]);
      setTables(tblRes.tables);
      setLeaderboard(lbRes.leaderboard);
      setFeedbackRecords(fbRes.records);
    } catch (err) {
      console.error('Unable to fetch floor state:', err);
    }
  }, []);

  const refreshAuthedData = useCallback(async () => {
    try {
      const [meRes, tblRes, lbRes] = await Promise.all([
        casinoApi.me(),
        casinoApi.getTables(),
        casinoApi.getLeaderboard(),
      ]);
      setPlayer(meRes.player);
      setActivity(meRes.activity);
      setTables(tblRes.tables);
      setLeaderboard(lbRes.leaderboard);
    } catch {
      setStoredToken(null);
      setPlayer(null);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      await loadPublicFloor();
      const token = getStoredToken();
      if (token) {
        await refreshAuthedData();
      }
      setBooting(false);
    };
    init();
  }, [loadPublicFloor, refreshAuthedData]);

  // Real-time SSE sync across simultaneous players & admin updates
  useEffect(() => {
    const es = new EventSource('/api/events');
    const onFloorUpdate = () => {
      loadPublicFloor();
      if (getStoredToken()) {
        casinoApi
          .me()
          .then((meRes) => {
            setPlayer(meRes.player);
            setActivity(meRes.activity);
          })
          .catch(() => {
            // ignore transient SSE refresh errors
          });
      }
    };
    es.addEventListener('floor_update', onFloorUpdate);
    return () => {
      es.removeEventListener('floor_update', onFloorUpdate);
      es.close();
    };
  }, [loadPublicFloor]);

  // Optional Supabase Realtime listener when Supabase env keys are configured
  useEffect(() => {
    if (!isSupabaseClientConfigured || !supabaseClient) return;
    const channel = supabaseClient
      .channel('beashts-floor-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'casino_tables' }, () => {
        loadPublicFloor();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chip_balances' }, () => {
        loadPublicFloor();
      })
      .subscribe();

    return () => {
      supabaseClient?.removeChannel(channel);
    };
  }, [loadPublicFloor]);

  const handleJoinTable = useCallback(
    async (table: CasinoTable) => {
      setBannerError(null);
      if (!player) {
        setPendingGameSlug(table.game);
        setShowAuth(true);
        return;
      }
      try {
        const res = await casinoApi.joinTable(table.id);
        setTables(res.tables);
        setActiveTable(res.table);
        setRoute('play');
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Unable to join table.');
      }
    },
    [player],
  );

  const handleSelectGame = useCallback(
    async (slug: GameSlug) => {
      if (!player) {
        setPendingGameSlug(slug);
        setShowAuth(true);
        return;
      }
      const openTable =
        tables.find((t) => t.game === slug && t.occupantIds.includes(player.id)) ||
        tables.find((t) => t.game === slug && t.status === 'open') ||
        tables.find((t) => t.game === slug);

      if (openTable) {
        await handleJoinTable(openTable);
      } else {
        setRoute('games');
      }
    },
    [player, tables, handleJoinTable],
  );

  const handleAuthSuccess = async (token: string, authedPlayer: PlayerProfile) => {
    setStoredToken(token);
    setPlayer(authedPlayer);
    setShowAuth(false);
    await refreshAuthedData();

    if (pendingGameSlug) {
      const slug = pendingGameSlug;
      setPendingGameSlug(null);
      const tblRes = await casinoApi.getTables();
      setTables(tblRes.tables);
      const target =
        tblRes.tables.find((t) => t.game === slug && t.status === 'open') ||
        tblRes.tables.find((t) => t.game === slug);
      if (target) {
        try {
          const joined = await casinoApi.joinTable(target.id);
          setTables(joined.tables);
          setActiveTable(joined.table);
          setRoute('play');
          return;
        } catch {
          // fallback to dashboard
        }
      }
    }
    setRoute('dashboard');
  };

  const handleLogout = async () => {
    try {
      await casinoApi.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setPlayer(null);
    setActiveTable(null);
    setActivity([]);
    setRoute('home');
    await loadPublicFloor();
  };

  const handleLeaveTable = async (tableId: string) => {
    try {
      const res = await casinoApi.leaveTable(tableId);
      setTables(res.tables);
    } catch {
      // ignore
    }
    setActiveTable(null);
    setRoute('games');
    await refreshAuthedData();
  };

  const handleBalanceUpdate = async (newChips: number) => {
    setPlayer((prev) => (prev ? { ...prev, chips: newChips } : prev));
    try {
      const [meRes, lbRes] = await Promise.all([
        casinoApi.me(),
        casinoApi.getLeaderboard(),
      ]);
      setPlayer(meRes.player);
      setActivity(meRes.activity);
      setLeaderboard(lbRes.leaderboard);
    } catch {
      // ignore transient refresh errors
    }
  };

  return (
    <div className="min-h-screen relative text-[#E8D6B5]">
      <LiquidBackdrop />

      {/* Entrance Security Gate (Drop 7/8): Blocks access until answered */}
      {!bouncerCleared && (
        <BouncerCheckpoint
          playerName={player?.name ?? null}
          onCleared={() => setBouncerCleared(true)}
        />
      )}

      <div
        inert={!bouncerCleared}
        aria-hidden={!bouncerCleared}
        className={!bouncerCleared ? 'pointer-events-none select-none overflow-hidden max-h-screen' : undefined}
      >
        {era === '1999' && <Retro1999Banner />}

      {booting ? (
        <div className="min-h-screen flex items-center justify-center">
          <p className="font-display text-sm tracking-[0.16em] uppercase text-[#A9B5BC]">
            Initializing Liquid Glass Floor...
          </p>
        </div>
      ) : showAuth && !player ? (
        <AuthView
          onSuccess={handleAuthSuccess}
          onBackHome={() => {
            setShowAuth(false);
            setPendingGameSlug(null);
          }}
        />
      ) : !player && route === 'interview' ? (
        <div className="min-h-screen flex flex-col">
          <header className="sticky top-0 z-30 border-b border-[#E8D6B5]/[0.12] bg-[#11100F]/65 backdrop-blur-xl">
            <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setRoute('home')}
                className="inline-flex items-center gap-2 text-sm text-[#A9B5BC] hover:text-[#E8D6B5] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to THE BEASHTS
              </button>
              <MagneticButton variant="primary" size="sm" onClick={() => setShowAuth(true)}>
                Enter Casino
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
            </div>
          </header>
          <main className="flex-1 max-w-[1260px] w-full mx-auto px-4 sm:px-8 pt-6 pb-28 sm:pt-8">
            <InterviewShowdownView player={null} muted={muted} />
          </main>
        </div>
      ) : !player || route === 'home' ? (
        <LandingView
          player={player}
          tables={tables}
          leaderboard={leaderboard}
          feedbackRecords={feedbackRecords}
          canRecommend={bouncerCleared}
          onFeedbackUpdated={setFeedbackRecords}
          onEnterCasino={() => {
            if (player) {
              setRoute('dashboard');
            } else {
              setShowAuth(true);
            }
          }}
          onOpenInterview={() => setRoute('interview')}
          onSelectGame={handleSelectGame}
          onNavigateView={(v) => {
            if (player) {
              setRoute(v);
            } else {
              setShowAuth(true);
            }
          }}
        />
      ) : (
        <div className="min-h-screen lg:pl-64 flex flex-col">
          <GlassNav
            player={player}
            activeRoute={route}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onNavigate={(nextRoute) => {
              setBannerError(null);
              setRoute(nextRoute);
            }}
            onLogout={handleLogout}
          />

          <main className="flex-1 max-w-[1260px] w-full mx-auto px-4 sm:px-8 pt-6 pb-28 sm:pt-8 lg:pb-24">
            {bannerError && (
              <div className="mb-6 rounded-xl border border-[#E44235]/40 bg-[#E44235]/10 px-4 py-3 text-sm text-[#F5A8A2]">
                {bannerError}
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={route + (activeTable?.id || '')}
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {route === 'dashboard' && (
                  <DashboardView
                    player={player}
                    tables={tables}
                    leaderboard={leaderboard}
                    activity={activity}
                    onJoinTable={handleJoinTable}
                    onSelectGame={handleSelectGame}
                    onOpenLeaderboard={() => setRoute('leaderboard')}
                    onOpenProfile={() => setRoute('profile')}
                    onOpenInterview={() => setRoute('interview')}
                    onBonusClaimed={(updated) => {
                      setPlayer(updated);
                      refreshAuthedData();
                    }}
                  />
                )}

                {route === 'games' && (
                  <GamesHubView
                    player={player}
                    tables={tables}
                    onJoinTable={handleJoinTable}
                    onSelectGame={handleSelectGame}
                  />
                )}

                {route === 'interview' && (
                  <InterviewShowdownView player={player} muted={muted} />
                )}

                {route === 'feedback' && (
                  <FeedbackLedgerSection
                    rawRecords={feedbackRecords}
                    player={player}
                    onRecordsUpdated={setFeedbackRecords}
                    sectionIndexLabel="Feedback Ledger"
                  />
                )}

                {route === 'roast' && (
                  <RoastMyFormSection
                    player={player}
                    sectionIndexLabel="VIP Table Pass"
                  />
                )}

                {route === 'play' && activeTable && (
                  <GameStageView
                    player={player}
                    table={activeTable}
                    muted={muted}
                    onBalanceUpdate={handleBalanceUpdate}
                    onLeaveTable={handleLeaveTable}
                  />
                )}

                {route === 'leaderboard' && (
                  <LeaderboardView leaderboard={leaderboard} currentPlayer={player} />
                )}

                {route === 'profile' && (
                  <ProfileView
                    player={player}
                    activity={activity}
                    onPlayerUpdated={(updated) => {
                      setPlayer(updated);
                      loadPublicFloor();
                    }}
                  />
                )}

                {route === 'admin' && player.role === 'admin' && (
                  <AdminView
                    onGlobalRefresh={() => {
                      refreshAuthedData();
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      )}
      </div>

      {/* Permanent Time Machine Era Switch + Persistent 3D Mascot */}
      <TimeMachineSwitch />
      {bouncerCleared && <MascotWidget />}
    </div>
  );
}

export default function App() {
  return (
    <TimeMachineProvider>
      <MascotProvider>
        <CasinoShell />
      </MascotProvider>
    </TimeMachineProvider>
  );
}
