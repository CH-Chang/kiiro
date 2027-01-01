import { useMutation, useQuery } from '@tanstack/react-query';
import { HardDrive } from '../../shared/ui/icons.js';
import { useEffect, useRef } from 'react';
import { serverGateway, startServerSession } from '../../app/server-gateway.js';
import { queryClient } from '../../app/query-client.js';
import { changeConnection } from '../../app/sign-out.js';
import { isStandalone } from '../../platform/runtime.js';
import { Button } from '../../shared/ui/Button.js';
import { DriftingPaper } from '../../shared/ui/DriftingPaper.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { useConnection } from '../../stores/connection.js';
import { clearReconnect } from '../../stores/drive-access.js';
import { useSession, type SessionState } from '../../stores/session.js';
import { AndroidDownloadLink } from '../app-update/AndroidDownloadLink.js';
import { LegalLink } from '../legal/LegalLink.js';
import { HeroCard } from './HeroCard.js';
import { SecondFactorForm } from './SecondFactorForm.js';
import { loadSignInMethods } from './sign-in-methods.js';

export function LoginPage() {
  const open: SessionState['open'] = (...session) => {
    queryClient.clear();
    clearReconnect();
    useConnection.getState().setDriveOpened(session[2] === 'drive');
    useSession.getState().open(...session);
  };
  const { mode, serverUrl } = useConnection();
  const buttonRef = useRef<HTMLDivElement>(null);
  const signIn = useQuery({ queryKey: ['sign-in', mode, serverUrl], queryFn: loadSignInMethods, staleTime: Infinity });

  const server = useMutation({
    mutationFn: startServerSession,
    onSuccess: (result) => {
      if ('user' in result) open(result.user, serverGateway, 'server');
    },
  });
  const secondFactor = server.data && 'secondFactor' in server.data ? server.data.secondFactor : null;
  const drive = useMutation({
    mutationFn: async () => {
      const { authorize, getToken } = signIn.data!.createDriveAccess!();
      await authorize();
      const { openDrive } = await import('../../app/drive-gateway.js');
      return openDrive(getToken);
    },
    onSuccess: ({ user, gateway }) => open(user, gateway, 'drive'),
  });

  const nativeSignIn = useMutation({
    mutationFn: async () => server.mutateAsync(await signIn.data!.requestCredential!()),
  });

  const changing = useMutation({ mutationFn: changeConnection });

  const { mutate } = server;
  useEffect(() => {
    if (signIn.data?.hasServer && buttonRef.current) signIn.data.renderButton?.(buttonRef.current, mutate);
  }, [signIn.data, mutate, secondFactor]);

  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl content-center gap-x-8 px-6 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-center">
      <DriftingPaper />
      <div className="min-w-0 md:order-2">
        <HeroCard ready={!signIn.isPending} />
      </div>
      <div className="rise min-w-0 space-y-8">
        <div>
          <p className="font-bold">KIIRO</p>
          <h1 className="mt-4 text-4xl font-bold leading-snug sm:text-5xl sm:leading-snug">
            留白生活,
            <br />
            <span className="marked">螢光標記。</span>
          </h1>
          <p className="mt-5 max-w-sm leading-relaxed text-muted">一起記帳,也看清楚每張卡替你省下多少。</p>
        </div>
        {secondFactor ? (
          <div className="max-w-sm">
            <SecondFactorForm
              key={secondFactor.token}
              secondFactor={secondFactor}
              onVerified={(user) => open(user, serverGateway, 'server')}
              onCancel={server.reset}
            />
          </div>
        ) : (
          <div className="max-w-sm space-y-6">
            {signIn.data?.hasServer && (
              <section className="space-y-3">
                <h2 className="font-bold">登入並同步</h2>
                <p className="text-sm text-muted">可和家人、室友共用帳本。</p>
                {signIn.data.requestCredential ? (
                  <Button variant="primary" onClick={() => nativeSignIn.mutate()} busy={nativeSignIn.isPending}>
                    使用 Google 登入
                  </Button>
                ) : (
                  <div ref={buttonRef} className="min-h-11" />
                )}
              </section>
            )}
            {(!isStandalone || mode === 'drive') && (
              <section className="space-y-3">
                <h2 className="font-bold">只存在我的 Google Drive</h2>
                <p className="text-sm text-muted">帳目存成你自己的試算表,適合個人使用。KIIRO 只能存取自己建立的檔案。</p>
                <Button onClick={() => drive.mutate()} busy={drive.isPending} disabled={!signIn.data}>
                  <HardDrive size={18} aria-hidden />
                  連接 Google Drive
                </Button>
              </section>
            )}
            <p className="text-xs text-muted">
              登入即表示你同意 <LegalLink id="terms" />,並已閱讀 <LegalLink id="privacy" />。
            </p>
            <ErrorNote error={signIn.error ?? nativeSignIn.error ?? server.error ?? drive.error ?? changing.error} />
            {signIn.error && (
              <Button onClick={() => signIn.refetch()} busy={signIn.isFetching}>
                重試
              </Button>
            )}
            <AndroidDownloadLink />
            {isStandalone && (
              <div className="text-xs text-muted">
                {mode === 'server' && <p className="break-all">{serverUrl}</p>}
                <button type="button" onClick={() => changing.mutate()} disabled={changing.isPending} className="min-h-11 underline">
                  更換連線方式
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
