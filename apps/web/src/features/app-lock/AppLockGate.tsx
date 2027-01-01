import { App } from '@capacitor/app';
import { PrivacyScreen } from '@capacitor/privacy-screen';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { changeConnection } from '../../app/sign-out.js';
import { isNative } from '../../platform/native-plugins.js';
import { BrandMark } from '../../shared/ui/BrandMark.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { useAppLock } from '../../stores/app-lock.js';
import { secretStore } from '../cards/use-card-secrets.js';
import { authenticate, ScreenLockMissingError } from './authenticate.js';
import { shareLock } from './share-lock.js';

const graceTime = 60_000;

async function signOutAndDisable() {
  await secretStore.clear();
  await changeConnection();
  useAppLock.getState().setEnabled(false);
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const unlocking = useMutation({ mutationFn: authenticate, onSuccess: onUnlock });
  const leaving = useMutation({ mutationFn: signOutAndDisable, onSuccess: onUnlock });
  const { mutate } = unlocking;
  const screenRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    screenRef.current?.showModal();
    mutate();
  }, [mutate]);
  return (
    <dialog
      ref={screenRef}
      aria-label="KIIRO 已鎖定"
      onCancel={(event) => {
        event.preventDefault();
        void App.minimizeApp();
      }}
      onClose={(event) => event.currentTarget.showModal()}
      className="m-0 size-full max-h-none max-w-none bg-paper text-ink"
    >
      <div className="mx-auto grid min-h-full max-w-xs content-center justify-items-center gap-6 px-6 text-center">
        <BrandMark />
        <h1 className="text-xl font-bold">KIIRO 已鎖定</h1>
        <ErrorNote error={leaving.error ?? unlocking.error} />
        <Button variant="primary" onClick={() => mutate()} busy={unlocking.isPending} className="w-full">
          解鎖
        </Button>
        {unlocking.error instanceof ScreenLockMissingError && (
          <Button onClick={() => leaving.mutate()} busy={leaving.isPending} className="w-full">
            登出並關閉 App 鎖
          </Button>
        )}
      </div>
    </dialog>
  );
}

function LockedContent({ children }: { children: ReactNode }) {
  const enabled = useAppLock((state) => state.enabled) && isNative;
  const blocksScreenshots = useAppLock((state) => !state.allowScreenshots) && isNative;
  const [locked, setLocked] = useState(enabled);
  const [opened, setOpened] = useState(!enabled);
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    if (!blocksScreenshots) return;
    void PrivacyScreen.enable();
    return () => void PrivacyScreen.disable();
  }, [blocksScreenshots]);

  useEffect(() => {
    if (!enabled) return;
    let hiddenAt = Infinity;
    const onVisibilityChange = () => {
      setCovered(document.hidden);
      if (document.hidden) hiddenAt = Date.now();
      else if (Date.now() - hiddenAt >= graceTime) setLocked(true);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [enabled]);

  const unlock = () => {
    setLocked(false);
    setOpened(true);
  };

  return (
    <>
      {opened && <div className={locked || covered ? 'invisible' : undefined}>{children}</div>}
      {locked && <LockScreen onUnlock={unlock} />}
    </>
  );
}

export function AppLockGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!isNative);
  useEffect(() => {
    if (isNative) void shareLock().then(() => setReady(true));
  }, []);
  return ready && <LockedContent>{children}</LockedContent>;
}
