import React, { useState, useEffect } from 'react';
import { DynamicIslandNavbar, NavTab } from './components/DynamicIslandNavbar.js';
import { WalletOption } from './components/Header.js';
import { LandingPage } from './pages/LandingPage.js';
import { CalendarPage } from './pages/CalendarPage.js';
import { CardsPage } from './pages/CardsPage.js';
import { RecordPage } from './pages/RecordPage.js';
import { ChannelsPage } from './pages/ChannelsPage.js';
import { WalletsPage } from './pages/WalletsPage.js';
import { SettingsPage } from './pages/SettingsPage.js';
import { api } from './services/api.js';

export const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('kiiro_logged_in') === 'true';
  });
  const [darkMode, setDarkMode] = useState(false);
  const [currentTab, setCurrentTab] = useState<NavTab>('calendar');
  const [wallets, setWallets] = useState<WalletOption[]>([]);
  const [currentWalletId, setCurrentWalletId] = useState<string>('w-personal');

  // 深色模式切換
  useEffect(() => {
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
          setCurrentWalletId(data[0].id);
        }
      });
    }
  }, [isLoggedIn, currentWalletId]);

  const handleLogin = () => {
    localStorage.setItem('kiiro_logged_in', 'true');
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('kiiro_logged_in');
    setIsLoggedIn(false);
  };

  if (!isLoggedIn) {
    return <LandingPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-kinari text-neutral-900 dark:bg-charcoal dark:text-neutral-100 flex flex-col font-sans transition-colors duration-200 relative overflow-x-hidden">
      {/* 背景柔和氛圍漫射光暈 (襯托極致毛玻璃光學折射與磨砂質感) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute bottom-4 right-4 w-[380px] h-[380px] bg-acid/20 dark:bg-acid/12 rounded-full blur-[110px]" />
        <div className="absolute top-12 left-1/4 w-[320px] h-[320px] bg-amber-200/25 dark:bg-neutral-800/40 rounded-full blur-[100px]" />
      </div>

      {/* 頂部/右下角 iOS 動態島導覽列 */}
      <DynamicIslandNavbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        wallets={wallets}
        currentWalletId={currentWalletId}
        onSelectWallet={setCurrentWalletId}
      />

      {/* 主視圖內容 (帳本頁專屬偏左上開闊佈局，其餘頁面維持標準置中) */}
      <main
        className={`w-full flex-1 ${
          currentTab === 'wallets'
            ? 'p-0'
            : 'max-w-6xl mx-auto px-4 sm:px-6 pt-16 md:pt-8 pb-16'
        }`}
      >
        {currentTab === 'calendar' && (
          <CalendarPage
            walletId={currentWalletId}
            onNavigateToRecord={() => setCurrentTab('record')}
          />
        )}
        {currentTab === 'cards' && <CardsPage />}
        {currentTab === 'record' && (
          <RecordPage
            currentWalletId={currentWalletId}
            onSuccess={() => setCurrentTab('calendar')}
          />
        )}
        {currentTab === 'channels' && <ChannelsPage />}
        {currentTab === 'wallets' && (
          <WalletsPage
            currentWalletId={currentWalletId}
            onSelectWallet={setCurrentWalletId}
            onNavigateToRecord={(walletId) => {
              if (walletId) setCurrentWalletId(walletId);
              setCurrentTab('record');
            }}
          />
        )}
        {currentTab === 'settings' && (
          <SettingsPage
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode(!darkMode)}
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
};

