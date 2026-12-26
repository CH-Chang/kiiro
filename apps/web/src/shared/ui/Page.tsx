import type { ReactNode } from 'react';

export const Page = ({ title, back, actions, children }: { title: string; back?: ReactNode; actions?: ReactNode; children: ReactNode }) => (
  <div className="page rise mx-auto w-full max-w-6xl space-y-6 px-4 py-4 sm:px-6 lg:px-8 lg:py-7">
    <header className="flex min-h-11 flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center">
        {back}
        <h1 className="text-xl font-bold">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
    {children}
  </div>
);

export const Panel = ({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) => (
  <section className="min-w-0">
    {title && (
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3 border-b-2 border-ink pb-1">
        <h2 className="font-bold">{title}</h2>
        {action}
      </div>
    )}
    {children}
  </section>
);
