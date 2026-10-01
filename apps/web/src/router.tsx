import React, { useState, useEffect } from 'react';
import {
  createRouter,
  createRoute,
  createRootRoute,
  RouterProvider,
  Outlet,
  useNavigate,
  useLocation,
  redirect,
} from '@tanstack/react-router';
import { DynamicIslandNavbar, NavTab } from './components/DynamicIslandNavbar.js';
import { WalletOption } from './components/Header.js';
import { LandingPage } from './pages/LandingPage.js';
import { CalendarPage } from './pages/CalendarPage.js';
import { HoldingsPage } from './pages/HoldingsPage.js';
import { CardCatalogPage } from './pages/CardCatalogPage.js';
import { RecordPage } from './pages/RecordPage.js';
import { ChannelsPage } from './pages/ChannelsPage.js';
import { WalletsPage } from './pages/WalletsPage.js';
import { SettingsPage } from './pages/SettingsPage.js';
import { api } from './services/api.js';

// Root Layout Component
const RootLayout: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('kiiro_logged_in') === 'true';
  });

  // 暗黑模式持久化至 localStorage
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('kiiro_dark_mode');
    if (saved !== null) {
      return saved === 'true';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [wallets, setWallets] = useState<WalletOption[]>([]);
  const [currentWalletId, setCurrentWalletId] = useState<string>(() => {
    return localStorage.getItem('kiiro_current_wallet_id') || 'w-personal';
  });

  const navigate = useNavigate();
  const location = useLocation();

  // 根據當前路由路徑映射至 NavTab
  const currentTab: NavTab = (() => {
    const path = location.pathname.replace(/^\//, '');
    if (
      path === 'calendar' ||
      path === 'cards' ||
      path === 'catalog' ||
      path === 'record' ||
      path === 'channels' ||
      path === 'wallets' ||
      path === 'settings'
    ) {
      return path as NavTab;
    }
    return 'calendar';
  })();

  // 監聽並持久化暗黑模式
  useEffect(() => {
    localStorage.setItem('kiiro_dark_mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // 載入帳本清單
  useEffect(() => {
    if (isLoggedIn) {
      api.getWallets().then((data) => {
        setWallets(data);
        if (data.length > 0 && !data.some((w) => w.id === currentWalletId)) {
          const defaultId = data[0].id;
          setCurrentWalletId(defaultId);
          localStorage.setItem('kiiro_current_wallet_id', defaultId);
        }
      });
    }
  }, [isLoggedIn, currentWalletId]);

  const handleSelectWallet = (id: string) => {
    setCurrentWalletId(id);
    localStorage.setItem('kiiro_current_wallet_id', id);
  };

  const handleSelectTab = (tab: NavTab) => {
    navigate({ to: `/${tab}` });
  };

  const handleLogin = () => {
    localStorage.setItem('kiiro_logged_in', 'true');
    const savedWalletId = localStorage.getItem('kiiro_current_wallet_id') || '';
    if (savedWalletId) {
      setCurrentWalletId(savedWalletId);
    }
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('kiiro_logged_in');
    localStorage.removeItem('kiiro_user_id');
    localStorage.removeItem('kiiro_user_profile');
    localStorage.removeItem('kiiro_current_wallet_id');
    setCurrentWalletId('');
    setIsLoggedIn(false);
  };

  if (!isLoggedIn) {
    return <LandingPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-kinari text-neutral-900 dark:bg-charcoal dark:text-neutral-100 flex flex-col font-sans transition-colors duration-200 relative overflow-x-hidden">
      {/* 背景柔和氛圍漫射光暈 */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute bottom-4 right-4 w-[380px] h-[380px] bg-acid/20 dark:bg-acid/12 rounded-full blur-[110px]" />
        <div className="absolute top-12 left-1/4 w-[320px] h-[320px] bg-amber-200/25 dark:bg-neutral-800/40 rounded-full blur-[100px]" />
      </div>

      {/* 頂部/右下角 iOS 動態島導覽列 */}
      <DynamicIslandNavbar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        wallets={wallets}
        currentWalletId={currentWalletId}
        onSelectWallet={handleSelectWallet}
      />

      {/* 主視圖內容 (帳本頁、設定頁、通路頁、卡夾與卡片資料庫專屬滿版左上開闊佈局，其餘頁面維持標準置中) */}
      <main
        className={`w-full flex-1 ${
          currentTab === 'wallets' ||
          currentTab === 'settings' ||
          currentTab === 'channels' ||
          currentTab === 'cards' ||
          currentTab === 'catalog'
            ? 'p-0'
            : 'max-w-6xl mx-auto px-4 sm:px-6 pt-16 md:pt-8 pb-16'
        }`}
      >
        <Outlet />
      </main>
    </div>
  );
};

// 建立 Root Route
const rootRoute = createRootRoute({
  component: RootLayout,
});

// 各路由頁面包裝組件
const CalendarRouteComponent = () => {
  const navigate = useNavigate();
  const currentWalletId = localStorage.getItem('kiiro_current_wallet_id') || 'w-personal';
  return (
    <CalendarPage
      walletId={currentWalletId}
      onNavigateToRecord={() => navigate({ to: '/record' })}
    />
  );
};

const CardsRouteComponent = () => <HoldingsPage />;

const CardCatalogRouteComponent = () => <CardCatalogPage />;

const ChannelsRouteComponent = () => <ChannelsPage />;

const WalletsRouteComponent = () => {
  const navigate = useNavigate();
  const currentWalletId = localStorage.getItem('kiiro_current_wallet_id') || 'w-personal';
  return (
    <WalletsPage
      currentWalletId={currentWalletId}
      onSelectWallet={(id) => {
        localStorage.setItem('kiiro_current_wallet_id', id);
      }}
      onNavigateToRecord={(walletId) => {
        if (walletId) localStorage.setItem('kiiro_current_wallet_id', walletId);
        navigate({ to: '/record' });
      }}
    />
  );
};

const RecordRouteComponent = () => {
  const navigate = useNavigate();
  const currentWalletId = localStorage.getItem('kiiro_current_wallet_id') || 'w-personal';
  return (
    <RecordPage
      currentWalletId={currentWalletId}
      onSuccess={() => navigate({ to: '/calendar' })}
    />
  );
};

const SettingsRouteComponent = () => {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('kiiro_dark_mode') === 'true';
  });

  const handleToggle = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem('kiiro_dark_mode', String(next));
    if (next) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('kiiro_logged_in');
    window.location.reload();
  };

  return (
    <SettingsPage
      darkMode={darkMode}
      onToggleDarkMode={handleToggle}
      onLogout={handleLogout}
    />
  );
};

// 定義子路由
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
  component: CalendarRouteComponent,
});

const cardsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cards',
  component: CardsRouteComponent,
});

const catalogRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/catalog',
  component: CardCatalogRouteComponent,
});

const channelsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/channels',
  component: ChannelsRouteComponent,
});

const walletsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/wallets',
  component: WalletsRouteComponent,
});

const recordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/record',
  component: RecordRouteComponent,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: SettingsRouteComponent,
});

// 組裝路由樹
const routeTree = rootRoute.addChildren([
  indexRoute,
  calendarRoute,
  cardsRoute,
  catalogRoute,
  channelsRoute,
  walletsRoute,
  recordRoute,
  settingsRoute,
]);

// 建立 Router 實例
export const router = createRouter({ routeTree });

// 型別聲明註冊
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

// App Router Provider 入口組件
export const AppRouter: React.FC = () => {
  return <RouterProvider router={router} />;
};
