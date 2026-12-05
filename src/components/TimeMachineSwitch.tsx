import { Clock } from 'lucide-react';
import { useTimeMachine } from '../context/TimeMachineContext.tsx';
import type { TimeEra } from '../types/casino.ts';

const ERAS: { id: TimeEra; label: string }[] = [
  { id: '1999', label: '1999' },
  { id: '2010', label: '2010' },
  { id: '2077', label: '2077' },
  { id: 'now', label: 'NOW' },
];

export function TimeMachineSwitch() {
  const { era, setEra } = useTimeMachine();

  return (
    <div
      data-time-machine="true"
      aria-label="Time Machine Era Selector"
      data-mascot-hint="Jump between 1999 dial-up, 2010 glossy Web 2.0, 2077 cyberpunk, and 2026 liquid glass without losing your chips or timers."
      className="fixed bottom-4 left-4 z-[60] flex items-center gap-1.5 rounded-2xl glass-panel px-2.5 py-2 shadow-2xl max-w-[calc(100vw-8.5rem)]"
    >
      <span className="hidden sm:inline-flex items-center gap-1.5 px-1.5 text-[11px] uppercase tracking-[0.12em] text-[#A9B5BC] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 text-[#E8D6B5]" />
        Era
      </span>

      <div className="flex items-center gap-1">
        {ERAS.map((item) => {
          const active = era === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setEra(item.id)}
              aria-pressed={active}
              className={`px-2.5 py-1.5 rounded-xl font-mono-num text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#E8D6B5] text-[#11100F] shadow-sm'
                  : 'text-[#A9B5BC] hover:text-[#E8D6B5] hover:bg-white/[0.08]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
