import { Link } from '@tanstack/react-router';

const tabs = [
  { to: '/cards', label: '我的卡片' },
  { to: '/cards/rules', label: '回饋規則' },
] as const;

export const CardTabs = ({ current }: { current: (typeof tabs)[number]['to'] }) => (
  <nav aria-label="卡片" className="flex gap-6">
    {tabs.map(({ to, label }) => (
      <Link
        key={to}
        to={to}
        activeOptions={{ exact: true }}
        aria-current={to === current ? 'page' : undefined}
        className="inline-flex min-h-11 items-center border-b-4 border-transparent text-muted transition-colors hover:text-ink aria-[current=page]:border-marker aria-[current=page]:font-bold aria-[current=page]:text-ink"
      >
        {label}
      </Link>
    ))}
  </nav>
);
