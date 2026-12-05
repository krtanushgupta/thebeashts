import { useState } from 'react';
import {
  Briefcase,
  ClipboardCheck,
  Dices,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Shield,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { PlayerProfile } from '../types/casino.ts';
import { AnimatedCounter } from './AnimatedCounter.tsx';

export type AppRoute =
  | 'home'
  | 'dashboard'
  | 'games'
  | 'interview'
  | 'feedback'
  | 'roast'
  | 'leaderboard'
  | 'profile'
  | 'admin'
  | 'play';

interface GlassNavProps {
  player: PlayerProfile;
  activeRoute: AppRoute;
  muted: boolean;
  onToggleMute: () => void;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
}

export function GlassNav({
  player,
  activeRoute,
  muted,
  onToggleMute,
  onNavigate,
  onLogout,
}: GlassNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: {
    id: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'games', label: 'Games', icon: Dices },
    { id: 'interview', label: 'Hire or Fire', icon: Briefcase },
    { id: 'feedback', label: 'Feedback', icon: MessageSquareText },
    { id: 'roast', label: 'VIP Pass', icon: ClipboardCheck },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  if (player.role === 'admin') {
    navItems.push({ id: 'admin', label: 'Admin', icon: Shield });
  }

  const handleNav = (id: AppRoute) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-white/[0.12] bg-[#11100F]/65 backdrop-blur-2xl">
        <div className="px-6 py-5 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-display text-sm font-bold tracking-[0.06em] text-[#E8D6B5] whitespace-nowrap cursor-pointer text-left"
          >
            THE BEASHTS
          </button>
          <p className="text-[11px] text-[#A9B5BC] mt-0.5">Fest Casino Night</p>
        </div>

        <div
          className="px-5 py-5 border-b border-white/[0.08]"
          data-mascot-hint="These are your virtual chips. Use them to participate in casino games!"
        >
          <p className="text-xs text-[#A9B5BC]">Chip Bankroll</p>
          <div className="mt-1 flex items-baseline gap-2">
            <AnimatedCounter
              value={player.chips}
              className="text-2xl font-semibold text-[#E8D6B5]"
            />
            <span className="text-xs text-[#A9B5BC]">Chips</span>
          </div>
          <p className="mt-2 text-xs text-[#A9B5BC] truncate">
            {player.name} · {player.playerCode}
          </p>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeRoute === item.id || (activeRoute === 'play' && item.id === 'games');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#E8D6B5]'
                    : 'text-[#A9B5BC] hover:text-[#E8D6B5] hover:bg-white/[0.04]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-glass"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-white/[0.09] border border-white/[0.15]"
                  />
                )}
                <Icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10 whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-3 py-4 pb-20 border-t border-white/[0.08] space-y-1">
          <button
            type="button"
            onClick={onToggleMute}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#A9B5BC] hover:text-[#E8D6B5] hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{muted ? 'Sound Muted' : 'Audio Cues On'}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#A9B5BC] hover:text-[#E44235] hover:bg-[#E44235]/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile & Tablet Compact Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-14 border-b border-white/[0.12] bg-[#11100F]/80 backdrop-blur-xl px-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="font-display text-sm font-bold tracking-[0.05em] text-[#E8D6B5] whitespace-nowrap cursor-pointer"
        >
          THE BEASHTS
        </button>

        <div className="flex items-center gap-3">
          <span className="font-mono-num text-xs font-semibold text-[#E8D6B5]">
            {player.chips.toLocaleString()} Chips
          </span>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-lg bg-white/[0.06] border border-white/[0.14] text-[#E8D6B5] min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Glass Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-[#11100F]/70 backdrop-blur-md">
          <div className="absolute right-0 top-0 bottom-0 w-72 max-w-[85vw] bg-[#171513]/95 border-l border-white/[0.16] p-5 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/[0.1] pb-4">
                <div>
                  <p className="text-sm font-semibold text-[#E8D6B5]">{player.name}</p>
                  <p className="text-xs text-[#A9B5BC]">{player.playerCode}</p>
                </div>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 text-[#A9B5BC] hover:text-[#E8D6B5] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium cursor-pointer ${
                        isActive
                          ? 'bg-white/[0.1] text-[#E8D6B5] border border-white/[0.16]'
                          : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2 border-t border-white/[0.1] pt-4">
              <button
                type="button"
                onClick={onToggleMute}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#A9B5BC] hover:text-[#E8D6B5] cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'Sound Muted' : 'Audio Cues On'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#E44235] hover:bg-[#E44235]/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
