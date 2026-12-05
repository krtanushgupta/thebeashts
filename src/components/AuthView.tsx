import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { casinoApi } from '../lib/api.ts';
import type { PlayerProfile } from '../types/casino.ts';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';

interface AuthViewProps {
  onSuccess: (token: string, player: PlayerProfile) => void;
  onBackHome: () => void;
}

export function AuthView({ onSuccess, onBackHome }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await casinoApi.register(name, email, password)
          : await casinoApi.login(email, password);
      onSuccess(res.token, res.player);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (demoMode: 'player' | 'admin') => {
    setError(null);
    setLoading(true);
    try {
      const res = await casinoApi.demoLogin(demoMode);
      onSuccess(res.token, res.player);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center px-5 pt-10 pb-24 sm:py-12">
      <div className="max-w-[480px] w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs text-[#A9B5BC] hover:text-[#E8D6B5] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Floor Showcase
          </button>
          <span className="font-display text-sm font-semibold tracking-[0.06em] text-[#E8D6B5]">
            FEST CASINO NIGHT
          </span>
        </div>

        <PhysicsCard className="p-7 sm:p-8" tiltStrength={4} magneticStrength={3}>
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
                {mode === 'login' ? 'Enter Player Vault' : 'Register Fest Pass'}
              </h1>
              <p className="mt-1.5 text-sm text-[#A9B5BC]">
                {mode === 'login'
                  ? 'Sign in to access your chip bankroll, table seats, and standings.'
                  : 'Create an account to claim 2,500 opening virtual chips.'}
              </p>
            </div>

            {/* Mode Segmented Control */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.1]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white/[0.12] text-[#E8D6B5]'
                    : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white/[0.12] text-[#E8D6B5]'
                    : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
                }`}
              >
                Create Pass
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-xs text-[#A9B5BC]">
                    Display Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    data-mascot-hint="Choose a username! This is how other players will recognise you."
                    className="w-full rounded-xl bg-[#11100F]/80 border border-white/[0.16] px-4 py-2.5 text-sm text-[#E8D6B5] placeholder:text-[#A9B5BC]/45 focus:outline-none focus:border-[#E8D6B5]/60"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-xs text-[#A9B5BC]">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@thebeashts.club"
                  data-mascot-hint="Enter your email address—this ties your virtual chip stack to your pass."
                  className="w-full rounded-xl bg-[#11100F]/80 border border-white/[0.16] px-4 py-2.5 text-sm text-[#E8D6B5] placeholder:text-[#A9B5BC]/45 focus:outline-none focus:border-[#E8D6B5]/60"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs text-[#A9B5BC]">
                  Passcode
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  data-mascot-hint="Use a passcode to protect your virtual bankroll and leaderboard rank."
                  className="w-full rounded-xl bg-[#11100F]/80 border border-white/[0.16] px-4 py-2.5 text-sm text-[#E8D6B5] placeholder:text-[#A9B5BC]/45 focus:outline-none focus:border-[#E8D6B5]/60"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#E44235]/40 bg-[#E44235]/10 px-4 py-2.5 text-xs text-[#F5A8A2]"
                >
                  {error}
                </div>
              )}

              <MagneticButton
                type="submit"
                variant="primary"
                size="lg"
                disabled={loading}
                className="w-full"
              >
                {loading
                  ? 'Authenticating...'
                  : mode === 'login'
                    ? 'Enter Casino Floor'
                    : 'Register & Claim 2,500 Chips'}
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </form>

            {/* Instant Guest / Pit Director Access */}
            <div className="pt-4 border-t border-white/[0.1] space-y-3">
              <p className="text-xs text-[#A9B5BC]">Instant Fest Access</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <MagneticButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={loading}
                  onClick={() => handleDemo('player')}
                  data-mascot-hint="Jump straight onto the floor with a pre-funded Guest Player pass."
                  className="w-full"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Guest Player
                </MagneticButton>
                <MagneticButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={loading}
                  onClick={() => handleDemo('admin')}
                  data-mascot-hint="Sign in as Pit Director to manage chip grants, tables, starting chips, and interview prompts."
                  className="w-full"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Pit Director
                </MagneticButton>
              </div>
            </div>
          </div>
        </PhysicsCard>
      </div>
    </div>
  );
}
