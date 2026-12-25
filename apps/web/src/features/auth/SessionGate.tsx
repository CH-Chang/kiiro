import { useMutation } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { changeConnection } from '../../app/sign-out.js';
import { isStandalone } from '../../platform/runtime.js';
import { BrandMark } from '../../shared/ui/BrandMark.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { useConnection } from '../../stores/connection.js';
import { useSession } from '../../stores/session.js';
import { ConnectionSetup } from '../connection/ConnectionSetup.js';
import { LoginPage } from './LoginPage.js';
import { restoreSession } from './restore-session.js';

export function SessionGate({ children }: { children: ReactNode }) {
  const status = useSession((state) => state.session.status);
  const { mode, serverUrl } = useConnection();
  const restoring = useMutation({ mutationFn: restoreSession });
  const changing = useMutation({ mutationFn: changeConnection });
  const { mutate: restore } = restoring;

  useEffect(() => restore(), [restore, mode, serverUrl]);

  if (isStandalone && !mode) return <ConnectionSetup />;
  if (status === 'signed-in') return children;
  if (status === 'signed-out') return <LoginPage />;
  if (!restoring.error) {
    return (
      <div role="status" aria-label="載入中" className="appear-late grid min-h-dvh place-items-center">
        <BrandMark moving />
      </div>
    );
  }
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 px-6">
      <ErrorNote error={changing.error ?? restoring.error} />
      <Button variant="primary" onClick={() => restore()} busy={restoring.isPending}>
        重試
      </Button>
      <Button onClick={() => changing.mutate()} busy={changing.isPending}>
        {isStandalone ? '更換連線方式' : '重新登入'}
      </Button>
    </main>
  );
}
