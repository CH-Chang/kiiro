import React, { useState, useEffect } from 'react';
import { Header, WalletOption } from './components/Header.js';
import { Navbar, NavTab } from './components/Navbar.js';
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
    <div className="min-h-screen bg-kinari text-neutral-900 dark:bg-charcoal dark:text-neutral-100 flex flex-col font-sans transition-colors duration-200">
      {/* 頂部導覽列 */}
      <Header
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        wallets={wallets}
        currentWalletId={currentWalletId}
        onSelectWallet={setCurrentWalletId}
      />

      {/* 主視圖內容 */}
      <main className="flex-1 w-full max-w-2xl mx-auto">
        {currentTab === 'calendar' && <CalendarPage walletId={currentWalletId} />}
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

      {/* 底部導覽列 */}
      <Navbar currentTab={currentTab} onSelectTab={setCurrentTab} />
    </div>
  );
};
