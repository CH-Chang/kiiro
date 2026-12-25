import { useMutation } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { RequestError, serverGateway } from '../../app/server-gateway.js';
import { changeConnection } from '../../app/sign-out.js';
import { isStandalone } from '../../platform/runtime.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { useConnection } from '../../stores/connection.js';
import { useSession } from '../../stores/session.js';
import { ConnectionSetup } from '../connection/ConnectionSetup.js';
import { LoginPage } from './LoginPage.js';

export function SessionGate({ children }: { children: ReactNode }) {
  const status = useSession((state) => state.session.status);
  const { mode, serverUrl } = useConnection();
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const changing = useMutation({ mutationFn: changeConnection });
  const usesServer = !isStandalone || mode === 'server';

  useEffect(() => {
    const { open, close } = useSession.getState();
    setError(null);
    if (!usesServer) return close();
    let active = true;
    serverGateway.users.profile().then(
      (user) => active && open(user, serverGateway, 'server'),
      (failure) => {
        if (!active) return;
        if (failure instanceof RequestError && failure.status !== 401) setError(failure);
        else close();
      },
    );
    return () => {
      active = false;
    };
  }, [usesServer, serverUrl, attempt]);

  if (isStandalone && !mode) return <ConnectionSetup />;
  if (status === 'signed-in') return children;
  if (status === 'signed-out') return <LoginPage />;
  if (!error) return <div role="status" aria-label="載入中" className="min-h-dvh" />;
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 px-6">
      <ErrorNote error={changing.error ?? error} />
      <Button variant="primary" onClick={() => setAttempt(attempt + 1)}>
        重試
      </Button>
      {isStandalone && (
        <Button onClick={() => changing.mutate()} busy={changing.isPending}>
          更換連線方式
        </Button>
      )}
    </main>
  );
}
