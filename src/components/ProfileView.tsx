import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { casinoApi } from '../lib/api.ts';
import type { ActivityRecord, PlayerProfile } from '../types/casino.ts';
import { AnimatedCounter } from './AnimatedCounter.tsx';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';

interface ProfileViewProps {
  player: PlayerProfile;
  activity: ActivityRecord[];
  onPlayerUpdated: (updated: PlayerProfile) => void;
}

export function ProfileView({ player, activity, onPlayerUpdated }: ProfileViewProps) {
  const [name, setName] = useState(player.name);
  const [houseTitle, setHouseTitle] = useState(player.houseTitle);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await casinoApi.updateProfile(name, houseTitle);
      onPlayerUpdated(res.player);
      setFeedback('Profile saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const winRate =
    player.gamesPlayed > 0 ? Math.round((player.wins / player.gamesPlayed) * 100) : 0;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">Player Account</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#E8D6B5]">
          Guest Dossier & Ledger
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <PhysicsCard className="lg:col-span-5 p-6 sm:p-7" tiltStrength={4} magneticStrength={3}>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="pb-4 border-b border-white/[0.09]">
              <p className="text-xs text-[#A9B5BC]">
                {player.playerCode} · {player.email}
              </p>
              <p className="mt-1 text-sm text-[#E8D6B5] capitalize">
                Account Status: {player.status} · Role: {player.role}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="block text-xs text-[#A9B5BC]">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-mascot-hint="Choose a username! This is how other players will recognise you."
                className="w-full rounded-xl bg-[#11100F]/80 border border-white/[0.16] px-4 py-2.5 text-sm text-[#E8D6B5] focus:outline-none focus:border-[#E8D6B5]/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-title" className="block text-xs text-[#A9B5BC]">
                Salon Title
              </label>
              <input
                id="profile-title"
                type="text"
                required
                minLength={2}
                value={houseTitle}
                onChange={(e) => setHouseTitle(e.target.value)}
                data-mascot-hint="Set your personal salon honorific displayed beneath your name on the leaderboard."
                className="w-full rounded-xl bg-[#11100F]/80 border border-white/[0.16] px-4 py-2.5 text-sm text-[#E8D6B5] focus:outline-none focus:border-[#E8D6B5]/60"
              />
            </div>

            {feedback && (
              <p className="text-xs text-[#E8D6B5] flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {feedback}
              </p>
            )}

            <MagneticButton type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </MagneticButton>
          </form>
        </PhysicsCard>

        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <PhysicsCard className="p-4" tiltStrength={4} magneticStrength={2}>
              <p className="text-xs text-[#A9B5BC]">Balance</p>
              <AnimatedCounter
                value={player.chips}
                className="mt-1.5 block text-xl font-semibold text-[#E8D6B5]"
              />
            </PhysicsCard>
            <PhysicsCard className="p-4" tiltStrength={4} magneticStrength={2}>
              <p className="text-xs text-[#A9B5BC]">Hands</p>
              <p className="mt-1.5 font-mono-num text-xl font-semibold text-[#E8D6B5]">
                {player.gamesPlayed}
              </p>
            </PhysicsCard>
            <PhysicsCard className="p-4" tiltStrength={4} magneticStrength={2}>
              <p className="text-xs text-[#A9B5BC]">Win Rate</p>
              <p className="mt-1.5 font-mono-num text-xl font-semibold text-[#E8D6B5]">
                {winRate}%
              </p>
            </PhysicsCard>
            <PhysicsCard className="p-4" tiltStrength={4} magneticStrength={2}>
              <p className="text-xs text-[#A9B5BC]">Biggest Win</p>
              <p className="mt-1.5 font-mono-num text-xl font-semibold text-[#E8D6B5]">
                +{player.biggestWin.toLocaleString()}
              </p>
            </PhysicsCard>
          </div>

          <PhysicsCard className="p-6" tiltStrength={3} magneticStrength={2}>
            <h2 className="font-display text-xl font-semibold text-[#E8D6B5] mb-4">
              Full Chip Ledger
            </h2>
            {activity.length === 0 ? (
              <p className="text-sm text-[#A9B5BC] py-6">No recorded transactions yet.</p>
            ) : (
              <div className="divide-y divide-white/[0.08]">
                {activity.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#E8D6B5] truncate">
                        {item.tableName}
                      </p>
                      <p className="text-xs text-[#A9B5BC] truncate">{item.summary}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono-num text-sm font-semibold ${
                          item.delta > 0
                            ? 'text-[#E8D6B5]'
                            : item.delta < 0
                              ? 'text-[#E44235]'
                              : 'text-[#A9B5BC]'
                        }`}
                      >
                        {item.delta > 0 ? `+${item.delta.toLocaleString()}` : item.delta.toLocaleString()}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#A9B5BC]">
                        Bal {item.balanceAfter.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PhysicsCard>
        </div>
      </div>
    </div>
  );
}
