import { useMutation, useQuery } from '@tanstack/react-query';
import { isNative } from '../../platform/native-plugins.js';
import { Button, buttonClass } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { RefreshCw } from '../../shared/ui/icons.js';
import { AndroidDownloadLink } from '../app-update/AndroidDownloadLink.js';
import { checkForAppUpdate, formatVersion, getCurrentVersion } from '../app-update/app-update.js';
import { LegalLink } from '../legal/LegalLink.js';
import { useAppUpdate } from '../app-update/update-store.js';

export function AboutPanel() {
  const { data: version } = useQuery({ queryKey: ['app-version'], queryFn: getCurrentVersion, staleTime: Infinity });
  const checking = useMutation({
    mutationFn: async () => {
      const current = version ?? (await getCurrentVersion());
      const found = await checkForAppUpdate(current);
      if (found) useAppUpdate.getState().show(current, found);
      return found;
    },
  });
  return (
    <div className="space-y-4 text-sm">
      {version && <p className="font-figure">版本 {formatVersion(version)}</p>}
      <AndroidDownloadLink className={buttonClass()} />
      {isNative && (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => checking.mutate()} busy={checking.isPending}>
            <RefreshCw size={16} aria-hidden />
            檢查更新
          </Button>
          {checking.isSuccess && !checking.data && <span className="text-muted">已是最新版本</span>}
        </div>
      )}
      <ErrorNote error={checking.error} />
      <div className="flex gap-6 border-t border-line pt-2">
        <LegalLink id="terms" />
        <LegalLink id="privacy" />
      </div>
      <footer className="text-xs text-muted">
        <p>#比特反轉計畫</p>
        <p>Copyright © 2026 KIIRO. All rights reserved.</p>
      </footer>
    </div>
  );
}
