import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { isNative, PaymentNotifications } from '../../platform/native-plugins.js';
import { Button } from '../../shared/ui/Button.js';
import { DriftingPaper } from '../../shared/ui/DriftingPaper.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { usePermissionsRequest } from '../../stores/permissions-request.js';
import { usePreferences } from '../../stores/preferences.js';
import { LocationDeniedError, readPosition } from '../nearby/position.js';

const permissions = [
  { name: '傳送通知', reason: '收到付款通知時,詢問你要不要記錄。' },
  { name: '位置', reason: '在常去的店家附近,提醒你記帳。去過的位置只存在這台裝置。' },
  { name: '讀取通知', reason: '辨識付款金額。只比對你啟用的 App,內容不會上傳。' },
];

async function requestPermissions() {
  await PaymentNotifications.allowPrompts();
  const locationAllowed = await readPosition().then(
    () => true,
    (error) => !(error instanceof LocationDeniedError),
  );
  usePreferences.getState().setLocationEnabled(locationAllowed);
  const { listening } = await PaymentNotifications.status();
  if (!listening) await PaymentNotifications.openListenerSettings();
}

function PermissionsPage() {
  const finish = usePermissionsRequest((state) => state.finish);
  const requesting = useMutation({ mutationFn: requestPermissions, onSuccess: finish });
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center px-6 py-8">
      <DriftingPaper />
      <div className="rise space-y-6">
        <div>
          <p className="font-bold">KIIRO</p>
          <h1 className="mt-3 text-3xl font-bold">
            <span className="marked">讓記帳更省事</span>
          </h1>
          <p className="mt-3 text-sm text-muted">KIIRO 會依序詢問這些權限,不允許也能記帳,之後可以在設定裡更改。</p>
        </div>
        <ul className="border-t-2 border-ink">
          {permissions.map(({ name, reason }) => (
            <li key={name} className="border-b border-line py-4">
              <p className="font-bold">{name}</p>
              <p className="mt-1 text-sm text-muted">{reason}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">
          最後會打開系統的通知存取設定,請開啟 KIIRO。如果無法開啟,先到 KIIRO 的應用程式資訊,在右上角選單選「允許受限制的設定」。
        </p>
        <ErrorNote error={requesting.error} />
        <div className="space-y-2">
          <Button variant="primary" onClick={() => requesting.mutate()} busy={requesting.isPending} className="w-full">
            開始設定
          </Button>
          <Button variant="quiet" onClick={finish} disabled={requesting.isPending} className="w-full">
            略過
          </Button>
        </div>
      </div>
    </main>
  );
}

export function PermissionsGate({ children }: { children: ReactNode }) {
  const finished = usePermissionsRequest((state) => state.finished);
  return isNative && !finished ? <PermissionsPage /> : children;
}
