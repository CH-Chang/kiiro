import { App } from '@capacitor/app';
import { useEffect, useState } from 'react';
import { router } from '../../app/router.js';
import { isNative } from '../../platform/native-plugins.js';
import { Button } from '../../shared/ui/Button.js';
import { Dialog } from '../../shared/ui/Dialog.js';
import { useSession } from '../../stores/session.js';

const home = '/calendar';

function closeTopLayer() {
  const popover = document.querySelector<HTMLElement>(':popover-open');
  if (popover) {
    popover.hidePopover();
    return true;
  }
  const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
  dialog?.dispatchEvent(new Event('cancel', { cancelable: true }));
  return Boolean(dialog);
}

function leavePage() {
  if (useSession.getState().session.status !== 'signed-in') return false;
  if (router.state.location.pathname === home) return false;
  if (router.history.canGoBack()) router.history.back();
  else void router.navigate({ to: home, replace: true });
  return true;
}

export function BackButton() {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (!isNative) return;
    const listener = App.addListener('backButton', () => {
      if (!closeTopLayer() && !leavePage()) setLeaving(true);
    });
    return () => void listener.then((handle) => handle.remove());
  }, []);
  if (!leaving) return null;
  return (
    <Dialog title="離開 KIIRO?" onClose={() => setLeaving(false)}>
      <div className="flex justify-end gap-2">
        <Button onClick={() => setLeaving(false)}>取消</Button>
        <Button variant="primary" onClick={() => App.exitApp()}>
          離開
        </Button>
      </div>
    </Dialog>
  );
}
