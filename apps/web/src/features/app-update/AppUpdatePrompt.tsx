import { useEffect, useState } from 'react';
import { AppUpdate, type AppUpdateProgress } from '../../platform/native-plugins.js';
import { Button } from '../../shared/ui/Button.js';
import { Dialog } from '../../shared/ui/Dialog.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { checkForAppUpdate, formatVersion, getCurrentVersion } from './app-update.js';
import { useAppUpdate } from './update-store.js';

export default function AppUpdatePrompt() {
  const { current, update, open, show, close: hide } = useAppUpdate();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<AppUpdateProgress | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const version = await getCurrentVersion();
        const found = await checkForAppUpdate(version);
        if (active && found) show(version, found);
      } catch {
        return;
      }
    })();
    return () => {
      active = false;
    };
  }, [show]);

  if (!open || !update || !current) return null;

  const percent = progress && progress.total > 0 ? Math.min(100, Math.round((progress.received / progress.total) * 100)) : null;

  const close = () => {
    if (busy) return;
    setError(null);
    hide();
  };

  const startUpdate = async () => {
    setBusy(true);
    setError(null);
    setProgress({ received: 0, total: 0 });
    let listener: Awaited<ReturnType<typeof AppUpdate.addListener>> | null = null;
    try {
      listener = await AppUpdate.addListener('progress', setProgress);
      await AppUpdate.install({ url: update.downloadUrl });
    } catch (caught) {
      setError(caught instanceof Error ? caught : new Error('更新失敗'));
    } finally {
      await listener?.remove();
      setBusy(false);
      setProgress(null);
    }
  };

  return (
    <Dialog title="有新版本" onClose={close}>
      <div className="space-y-4">
        <p className="text-sm">
          目前版本 <span className="font-figure">{formatVersion(current)}</span>，可更新至{' '}
          <span className="font-figure font-bold">{formatVersion(update.version)}</span>。
        </p>
        {update.notes && (
          <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-sunken p-3 font-sans text-xs text-muted">
            {update.notes}
          </pre>
        )}
        {busy && (
          <div className="space-y-1.5">
            <div className="h-2 overflow-hidden rounded-full bg-sunken">
              <div
                className="h-full bg-marker transition-[width] duration-150"
                style={{ width: `${percent ?? 0}%` }}
              />
            </div>
            <p className="font-figure text-xs text-muted">{percent !== null ? `下載中 ${percent}%` : '下載中…'}</p>
          </div>
        )}
        <ErrorNote error={error} />
        <div className="flex justify-end gap-2">
          <Button onClick={close} disabled={busy}>
            稍後
          </Button>
          <Button variant="primary" onClick={() => void startUpdate()} busy={busy}>
            {error ? '重試' : '立即更新'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
