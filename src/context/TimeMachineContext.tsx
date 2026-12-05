import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { TimeEra } from '../types/casino.ts';

const ERA_STORAGE_KEY = 'bsh_time_era';

interface TimeMachineContextValue {
  era: TimeEra;
  setEra: (next: TimeEra) => void;
}

const TimeMachineContext = createContext<TimeMachineContextValue | null>(null);

export function TimeMachineProvider({ children }: { children: React.ReactNode }) {
  const [era, setEraState] = useState<TimeEra>(() => {
    try {
      const saved = localStorage.getItem(ERA_STORAGE_KEY) as TimeEra | null;
      if (saved === '1999' || saved === '2010' || saved === '2077' || saved === 'now') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'now';
  });

  useEffect(() => {
    const body = document.body;
    body.classList.remove('era-1999', 'era-2010', 'era-2077');
    if (era === '1999') body.classList.add('era-1999');
    else if (era === '2010') body.classList.add('era-2010');
    else if (era === '2077') body.classList.add('era-2077');

    try {
      localStorage.setItem(ERA_STORAGE_KEY, era);
    } catch {
      // ignore
    }
  }, [era]);

  const setEra = useCallback((next: TimeEra) => {
    setEraState(next);
  }, []);

  return (
    <TimeMachineContext.Provider value={{ era, setEra }}>
      {children}
    </TimeMachineContext.Provider>
  );
}

export function useTimeMachine() {
  const ctx = useContext(TimeMachineContext);
  if (!ctx) {
    throw new Error('useTimeMachine must be used inside TimeMachineProvider');
  }
  return ctx;
}
