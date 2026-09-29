import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../services/api.js';
import { MaterialSpinner } from '../components/MaterialSpinner.js';

interface LandingPageProps {
  onLogin: () => void;
}

declare global {
  interface Window {
    google?: any;
  }
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  const [clientId, setClientId] = useState<string>('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isGsiLoaded, setIsGsiLoaded] = useState(false);
  const googleBtnContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;

    api
      .getGoogleAuthConfig()
      .then((cfg) => {
        if (isMounted) {
          setClientId(cfg.clientId);
        }
      })
      .catch(() => {
        if (isMounted) {
          setClientId(
            (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID ||
              '503795136913-qtboj48f54lhf02g177fsv76v69uuer6.apps.googleusercontent.com',
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCredentialResponse = async (response: any) => {
    if (!response?.credential) {
      setErrorMsg('未取得有效的 Google 授權憑證');
      return;
    }

    setIsLoggingIn(true);
    setErrorMsg(null);
    try {
      const res = await api.loginWithGoogle(response.credential);
      localStorage.setItem('kiiro_logged_in', 'true');
      localStorage.setItem('kiiro_user_id', res.user.id);
      localStorage.setItem('kiiro_user_profile', JSON.stringify(res.user));
      if (res.user.defaultWalletId) {
        localStorage.setItem('kiiro_current_wallet_id', res.user.defaultWalletId);
      }
      onLogin();
    } catch (err: any) {
      setErrorMsg(err.message || 'Google 驗證登入失敗，請稍後再試');
    } finally {
      setIsLoggingIn(false);
    }
  };

  useEffect(() => {
    if (!clientId) return;

    const initGsi = () => {
      if (!window.google?.accounts?.id) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      if (googleBtnContainerRef.current) {
        window.google.accounts.id.renderButton(googleBtnContainerRef.current, {
          theme: 'outline',
          size: 'large',
          width: 320,
          text: 'signin_with',
          locale: 'zh-TW',
        });
      }

      setIsGsiLoaded(true);
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      initGsi();
    };
    script.onerror = () => {
      setErrorMsg('無法載入 Google 登入模組，請確認網路連線');
    };
    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [clientId]);

  const handleTriggerLogin = () => {
    setErrorMsg(null);
    if (!clientId) {
      setErrorMsg('Google Client ID 尚未完成載入');
      return;
    }

    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt((notification: any) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          const btn = googleBtnContainerRef.current?.querySelector('div[role="button"]') as HTMLElement;
          if (btn) {
            btn.click();
          }
        }
      });
    } else {
      setErrorMsg('正在初始化 Google 登入模組，請稍候重試');
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-6 py-12 max-w-md mx-auto relative select-none">
      <div className="flex items-center gap-2 pt-4">
        <div className="w-3 h-3 rounded-full bg-acid shadow-[0_0_12px_#EAFF00]" />
        <span className="font-mono font-bold tracking-widest text-lg text-neutral-800 dark:text-neutral-200">
          KIIRO
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="my-auto py-12"
      >
        <h1 className="text-4xl md:text-5xl font-light tracking-wide leading-relaxed text-neutral-900 dark:text-neutral-50 whitespace-pre-line">
          留白生活，{'\n'}
          <span className="relative inline-block font-medium">
            <span className="relative z-10">螢光標記。</span>
            <span className="absolute bottom-1 left-0 w-full h-3 bg-acid/80 -rotate-1 rounded-sm -z-0" />
          </span>
        </h1>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="pb-6 space-y-3"
      >
        <AnimatePresence>
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800"
            >
              {errorMsg}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          disabled={isLoggingIn}
          onClick={handleTriggerLogin}
          className="w-full flex items-center justify-center gap-3 py-3.5 px-6 rounded-2xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium text-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-60"
        >
          {isLoggingIn ? (
            <>
              <MaterialSpinner size={18} />
              <span>驗證登入中...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>使用 Google 帳號開始</span>
            </>
          )}
        </button>

        {/* Google 官方隱藏渲染掛載點，作為原生彈窗降級相容 */}
        <div
          ref={googleBtnContainerRef}
          className="overflow-hidden h-0 w-0 opacity-0 pointer-events-none absolute"
          aria-hidden="true"
        />
      </motion.div>
    </div>
  );
};
