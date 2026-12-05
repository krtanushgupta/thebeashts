import { useState } from 'react';
import { Award, Search } from 'lucide-react';
import { motion } from 'motion/react';
import type { LeaderboardEntry, PlayerProfile } from '../types/casino.ts';
import { AnimatedCounter } from './AnimatedCounter.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';

interface LeaderboardViewProps {
  leaderboard: LeaderboardEntry[];
  currentPlayer: PlayerProfile | null;
}

export function LeaderboardView({ leaderboard, currentPlayer }: LeaderboardViewProps) {
  const [query, setQuery] = useState('');

  const topThree = leaderboard.slice(0, 3);
  const filtered = leaderboard.filter(
    (entry) =>
      entry.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      entry.playerCode.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
            Festival Standings
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#E8D6B5]">
            Floor Leaderboard
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#A9B5BC] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player or ID..."
            data-mascot-hint="Type any guest name or BSH code to filter the live chip leaderboard."
            className="w-full rounded-xl bg-white/[0.05] border border-white/[0.14] pl-10 pr-4 py-2 text-sm text-[#E8D6B5] placeholder:text-[#A9B5BC]/55 focus:outline-none focus:border-[#E8D6B5]/50"
          />
        </div>
      </div>

      {/* Top Three Podium Highlights */}
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
        data-mascot-hint="Here you'll find the players holding the highest chip balances."
      >
        {topThree.map((entry, index) => {
          const isFirst = index === 0;
          const accentText =
            index === 0
              ? 'text-[#E8D6B5]'
              : index === 1
                ? 'text-[#A9B5BC]'
                : 'text-[#D4A98B]';
          return (
            <PhysicsCard
              key={entry.id}
              enableFloat={isFirst}
              floatDelay={index * 0.25}
              accentGlow={index === 0 ? 'champagne' : index === 1 ? 'silver' : 'red'}
              className="p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={`font-mono-num text-xs font-semibold ${accentText}`}>
                    Rank 0{entry.rank}
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-semibold text-[#E8D6B5]">
                    {entry.name}
                  </h2>
                  <p className="text-xs text-[#A9B5BC]">
                    {entry.playerCode} · {entry.houseTitle}
                  </p>
                </div>
                <Award className={`w-5 h-5 shrink-0 ${accentText}`} />
              </div>

              <div className="mt-6 pt-4 border-t border-white/[0.09] flex items-baseline justify-between">
                <AnimatedCounter
                  value={entry.chips}
                  className="text-2xl font-bold text-[#E8D6B5]"
                />
                <span className="text-xs text-[#A9B5BC] font-mono-num">
                  {entry.winRate}% Win · {entry.wins}W
                </span>
              </div>
            </PhysicsCard>
          );
        })}
      </div>

      {/* Layered Glass Rankings Table */}
      <PhysicsCard
        className="p-6"
        tiltStrength={2.5}
        magneticStrength={1.5}
        data-mascot-hint="Here you'll find the players holding the highest chip balances."
      >
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#A9B5BC]">
            No players matched "{query}".
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.1] text-xs text-[#A9B5BC]">
                  <th className="py-3 pr-4 font-medium">Rank</th>
                  <th className="py-3 pr-4 font-medium">Player</th>
                  <th className="py-3 pr-4 font-medium hidden sm:table-cell">ID</th>
                  <th className="py-3 pr-4 font-medium text-right">Hands</th>
                  <th className="py-3 pr-4 font-medium text-right">Win Rate</th>
                  <th className="py-3 font-medium text-right">Chip Stack</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07] text-sm">
                {filtered.map((entry) => {
                  const isYou = currentPlayer?.id === entry.id;
                  return (
                    <motion.tr
                      key={entry.id}
                      layout
                      className={`transition-colors ${
                        isYou ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="py-3.5 pr-4 font-mono-num text-xs text-[#A9B5BC]">
                        #{entry.rank}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-[#E8D6B5]">
                          {entry.name} {isYou ? '· You' : ''}
                        </p>
                        <p className="text-xs text-[#A9B5BC]">{entry.houseTitle}</p>
                      </td>
                      <td className="py-3.5 pr-4 font-mono-num text-xs text-[#A9B5BC] hidden sm:table-cell">
                        {entry.playerCode}
                      </td>
                      <td className="py-3.5 pr-4 font-mono-num text-right text-[#A9B5BC]">
                        {entry.gamesPlayed}
                      </td>
                      <td className="py-3.5 pr-4 font-mono-num text-right text-[#A9B5BC]">
                        {entry.winRate}%
                      </td>
                      <td className="py-3.5 font-mono-num text-right font-semibold text-[#E8D6B5]">
                        <AnimatedCounter value={entry.chips} />
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </PhysicsCard>
    </div>
  );
}
