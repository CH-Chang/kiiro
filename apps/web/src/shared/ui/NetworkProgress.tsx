import { useIsFetching, useIsMutating } from '@tanstack/react-query';
import { useProgressPhase } from './use-progress-phase.js';

const quietQueries = new Set<unknown>(['position', 'nearby', 'nearby-place', 'suggestions']);

export function NetworkProgress() {
  const fetching = useIsFetching({ predicate: ({ queryKey }) => !quietQueries.has(queryKey[0]) }) > 0;
  const saving = useIsMutating() > 0;
  const phase = useProgressPhase(fetching || saving, saving ? 80 : 300);
  if (phase === 'idle') return null;
  return <div role="progressbar" aria-label="處理中" data-phase={phase} className="progress network-progress" />;
}
