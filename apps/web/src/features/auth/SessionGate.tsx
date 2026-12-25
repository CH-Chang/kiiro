import { useEffect, type ReactNode } from 'react';
import { serverGateway } from '../../app/server-gateway.js';
import { isStandalone } from '../../platform/runtime.js';
import { useConnection } from '../../stores/connection.js';
import { useSession } from '../../stores/session.js';
import { ConnectionSetup } from '../connection/ConnectionSetup.js';
import { LoginPage } from './LoginPage.js';

export function SessionGate({ children }: { children: ReactNode }) {
  const status = useSession((state) => state.session.status);
  const mode = useConnection((state) => state.mode);
  const usesServer = !isStandalone || mode === 'server';

  useEffect(() => {
    const { open, close } = useSession.getState();
    if (!usesServer) return close();
    let active = true;
    serverGateway.users.profile().then(
      (user) => active && open(user, serverGateway, 'server'),
      () => active && close(),
    );
    return () => {
      active = false;
    };
  }, [usesServer]);

  if (isStandalone && !mode) return <ConnectionSetup />;
  if (status === 'signed-in') return children;
  if (status === 'signed-out') return <LoginPage />;
  return <div role="status" aria-label="載入中" className="min-h-dvh" />;
}
