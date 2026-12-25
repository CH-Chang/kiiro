import { useEffect, useState } from 'react';

export type ProgressPhase = 'idle' | 'running' | 'done';

const finishTime = 450;

export function useProgressPhase(active: boolean, delay: number): ProgressPhase {
  const [phase, setPhase] = useState<ProgressPhase>('idle');
  useEffect(() => {
    if (!active) setPhase((current) => (current === 'running' ? 'done' : current));
    const timer = setTimeout(() => setPhase(active ? 'running' : 'idle'), active ? delay : finishTime);
    return () => clearTimeout(timer);
  }, [active, delay]);
  return phase;
}
