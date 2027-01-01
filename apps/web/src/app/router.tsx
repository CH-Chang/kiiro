import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from '@tanstack/react-router';
import { toInviteCode } from '../features/ledgers/invite.js';
import type { RecordSearch } from '../features/record/quick-entry.js';
import { AppShell } from './AppShell.js';

const rootRoute = createRootRoute({ component: AppShell });
const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined);
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

const tabs = ['/calendar', '/cards', '/ledgers', '/channels', '/settings', '/record'];
const depthOf = (path: string) => tabs.findIndex((tab) => path.startsWith(tab)) * 10 + path.split('/').length;

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/calendar' });
  },
});

const calendarRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/calendar',
  component: lazyRouteComponent(() => import('../features/calendar/CalendarPage.js'), 'CalendarPage'),
});

const recordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/record',
  validateSearch: (search: Record<string, unknown>): RecordSearch => ({
    id: text(search.id),
    date: isoDate.test(String(search.date)) ? String(search.date) : undefined,
    amount: Number(search.amount) > 0 ? Number(search.amount) : undefined,
    note: text(search.note),
    cardId: text(search.cardId),
    channelId: text(search.channelId),
    paymentToolId: text(search.paymentToolId),
  }),
  component: lazyRouteComponent(() => import('../features/record/RecordPage.js'), 'RecordPage'),
});

const cardsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cards',
  component: lazyRouteComponent(() => import('../features/cards/CardsPage.js'), 'CardsPage'),
});

const rulesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cards/rules',
  component: lazyRouteComponent(() => import('../features/cards/RulesPage.js'), 'RulesPage'),
});

const ruleCardRoute = createRoute({ getParentRoute: () => rulesRoute, path: '$cardId' });

const cardRoute = createRoute({ getParentRoute: () => cardsRoute, path: '$cardId' });

const ledgersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/ledgers',
  validateSearch: (search: Record<string, unknown>): { invite?: string } => ({ invite: toInviteCode(search.invite) }),
  component: lazyRouteComponent(() => import('../features/ledgers/LedgersPage.js'), 'LedgersPage'),
});

const reportRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/ledgers/report',
  component: lazyRouteComponent(() => import('../features/ledgers/StatementPage.js'), 'StatementPage'),
});

const channelsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/channels',
  component: lazyRouteComponent(() => import('../features/channels/ChannelsPage.js'), 'ChannelsPage'),
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: lazyRouteComponent(() => import('../features/settings/SettingsPage.js'), 'SettingsPage'),
});

const settingsSectionRoute = createRoute({ getParentRoute: () => settingsRoute, path: '$section' });

const connectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/connect',
  validateSearch: (search: Record<string, unknown>): { code?: string; name?: string } => ({
    code: /^[A-Z2-9]{8}$/.test(String(search.code)) ? String(search.code) : undefined,
    name: text(search.name)?.slice(0, 50),
  }),
  component: lazyRouteComponent(() => import('../features/agents/ConnectAgentPage.js'), 'ConnectAgentPage'),
});

const authorizeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/authorize',
  validateSearch: (search: Record<string, unknown>): { request?: string } => ({ request: text(search.request) }),
  component: lazyRouteComponent(() => import('../features/agents/AuthorizePage.js'), 'AuthorizePage'),
});

export const router = createRouter({
  basepath: import.meta.env.BASE_URL,
  routeTree: rootRoute.addChildren([
    indexRoute,
    calendarRoute,
    recordRoute,
    cardsRoute.addChildren([cardRoute]),
    rulesRoute.addChildren([ruleCardRoute]),
    ledgersRoute,
    reportRoute,
    channelsRoute,
    settingsRoute.addChildren([settingsSectionRoute]),
    connectRoute,
    authorizeRoute,
  ]),
  defaultPreload: 'intent',
  defaultViewTransition: {
    types: ({ fromLocation, toLocation }) =>
      fromLocation ? [depthOf(toLocation.pathname) < depthOf(fromLocation.pathname) ? 'back' : 'forward'] : false,
  },
  scrollRestoration: true,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
