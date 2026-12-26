import { useMutation } from '@tanstack/react-query';
import { signOut } from '../../app/sign-out.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { LogOut } from '../../shared/ui/icons.js';
import { Panel } from '../../shared/ui/Page.js';
import { useSignedIn } from '../../stores/session.js';

export function SignOutPanel() {
  const { source } = useSignedIn();
  const leaving = useMutation({ mutationFn: signOut });
  return (
    <Panel title="帳目與登入">
      <div className="space-y-4 text-sm">
        <p>{source === 'drive' ? '帳目存在你的 Google Drive,檔名是「KIIRO 帳本」。' : '帳目存在 KIIRO 伺服器。'}</p>
        <p>
          <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer" className="underline">
            到 Google 帳號中斷 KIIRO 的連結
          </a>
        </p>
        <ErrorNote error={leaving.error} />
        <Button onClick={() => leaving.mutate()} busy={leaving.isPending}>
          <LogOut size={18} aria-hidden />
          登出
        </Button>
      </div>
    </Panel>
  );
}
