import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Button } from './Button.js';

export const ErrorNote = ({ error }: { error: Error | null }) =>
  error && (
    <p role="alert" className="rounded-lg border border-danger px-3 py-2 text-sm text-danger">
      {error.message}
    </p>
  );

export const EmptyState = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="flex flex-col items-start gap-3 border-l-4 border-marker py-3 pl-4">
    <p className="text-muted">{title}</p>
    {children}
  </div>
);

export const Loading = () => (
  <div role="status" aria-label="載入中" className="space-y-3">
    {[0, 1, 2].map((row) => (
      <div key={row} className="skeleton h-16 rounded-xl" />
    ))}
  </div>
);

export function QueryView<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data);
  if (query.error) {
    return (
      <EmptyState title={query.error.message}>
        <Button onClick={() => query.refetch()}>重試</Button>
      </EmptyState>
    );
  }
  return <Loading />;
}
