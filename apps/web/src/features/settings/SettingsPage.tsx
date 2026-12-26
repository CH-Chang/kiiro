import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ChevronRight, LogOut, RefreshCw } from '../../shared/ui/icons.js';
import { lazy, Suspense, useState, type FormEvent } from 'react';
import { signOut } from '../../app/sign-out.js';
import { isNative } from '../../platform/native-plugins.js';
import { useAction } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { Choice } from '../../shared/ui/Choice.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { CheckField, TextField } from '../../shared/ui/Field.js';
import { Page, Panel } from '../../shared/ui/Page.js';
import { useSession, useSignedIn } from '../../stores/session.js';
import { useTheme, type ThemeChoice } from '../../stores/theme.js';
import { AccountSecurityPanel } from '../account-security/AccountSecurityPanel.js';
import { AgentsPanel } from '../agents/AgentsPanel.js';
import { AppLockPanel } from '../app-lock/AppLockPanel.js';
import { checkForAppUpdate, formatVersion, getCurrentVersion } from '../app-update/app-update.js';
import { useAppUpdate } from '../app-update/update-store.js';
import { secretStore } from '../cards/use-card-secrets.js';
import { ConnectionPanel } from '../connection/ConnectionPanel.js';
import { NearbyPanel } from '../nearby/NearbyPanel.js';
import { PaymentToolsPanel } from './PaymentToolsPanel.js';

const PaymentNotificationsPanel = lazy(() => import('../payment-notifications/PaymentNotificationsPanel.js'));

const themes = [
  { id: 'system', name: '跟隨系統' },
  { id: 'light', name: '淺色' },
  { id: 'dark', name: '深色' },
];

export function SettingsPage() {
  const { user, source } = useSignedIn();
  const setUser = useSession((state) => state.setUser);
  const { choice, idleMotion, setChoice, setIdleMotion } = useTheme();
  const client = useQueryClient();
  const [name, setName] = useState(user.name);
  const [clearing, setClearing] = useState(false);
  const renaming = useAction((api) => api.users.rename(name), setUser);
  const leaving = useMutation({ mutationFn: signOut });
  const { data: version } = useQuery({
    queryKey: ['app-version'],
    queryFn: getCurrentVersion,
    staleTime: Infinity,
  });
  const [upToDate, setUpToDate] = useState(false);
  const checking = useMutation({
    mutationFn: async () => {
      const current = version ?? (await getCurrentVersion());
      const found = await checkForAppUpdate(current);
      if (found) useAppUpdate.getState().show(current, found);
      return found;
    },
    onMutate: () => setUpToDate(false),
    onSuccess: (found) => setUpToDate(!found),
  });
  const erasing = useMutation({
    mutationFn: () => secretStore.clear(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['card-secrets'] });
      setClearing(false);
    },
  });

  const rename = (event: FormEvent) => {
    event.preventDefault();
    renaming.mutate();
  };

  return (
    <Page title="設定">
      <div className="max-w-2xl space-y-5">
        <Link
          to="/channels"
          className="flex min-h-14 items-center justify-between rounded-xl border border-line bg-surface px-4 font-medium md:hidden"
        >
          通路與類別
          <ChevronRight size={18} aria-hidden />
        </Link>
        <Panel title="個人資料">
          <form onSubmit={rename} className="space-y-4">
            <p className="break-all text-sm text-muted">{user.email}</p>
            <TextField label="顯示名稱" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
            <ErrorNote error={renaming.error} />
            <Button type="submit" busy={renaming.isPending} disabled={name.trim() === user.name}>
              儲存名稱
            </Button>
          </form>
        </Panel>
        <Panel>
          <Choice legend="外觀" options={themes} value={[choice]} onChange={([value]) => setChoice(value as ThemeChoice)} />
          <CheckField label="停下來時也有動畫" checked={idleMotion} onChange={(event) => setIdleMotion(event.target.checked)} />
        </Panel>
        <PaymentToolsPanel />
        <NearbyPanel />
        <Suspense>
          <PaymentNotificationsPanel />
        </Suspense>
        <AgentsPanel />
        <AccountSecurityPanel />
        <AppLockPanel />
        <ConnectionPanel />
        <Panel title="資料與安全">
          <div className="space-y-4 text-sm">
            <p>{source === 'drive' ? '帳目存在你的 Google Drive,檔名是「KIIRO 帳本」。' : '帳目存在 KIIRO 伺服器。'}</p>
            <p>
              <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer" className="underline">
                到 Google 帳號中斷 KIIRO 的連結
              </a>
            </p>
            <p>卡號末四碼和到期日加密後只存在這台裝置,更換裝置時需要重新輸入。</p>
            <Button variant="danger" onClick={() => setClearing(true)}>
              清除這台裝置的卡片資料
            </Button>
          </div>
        </Panel>
        <ErrorNote error={leaving.error} />
        <Button onClick={() => leaving.mutate()} busy={leaving.isPending}>
          <LogOut size={18} aria-hidden />
          登出
        </Button>
        {version && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-figure text-xs text-muted">版本 {formatVersion(version)}</p>
              {isNative && (
                <Button variant="quiet" onClick={() => checking.mutate()} busy={checking.isPending}>
                  <RefreshCw size={16} aria-hidden />
                  檢查更新
                </Button>
              )}
              {upToDate && <span className="text-xs text-muted">已是最新版本</span>}
            </div>
            <ErrorNote error={checking.error} />
          </div>
        )}
      </div>
      {clearing && (
        <FormDialog
          title="清除卡片資料"
          submitLabel="清除"
          danger
          busy={erasing.isPending}
          error={erasing.error}
          onClose={() => setClearing(false)}
          onSubmit={() => erasing.mutate()}
        >
          <p>會刪除這台裝置上的所有末四碼和到期日,到期提醒也會停止。帳目不受影響。</p>
        </FormDialog>
      )}
    </Page>
  );
}
