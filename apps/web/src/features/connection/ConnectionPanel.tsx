import { useMutation } from '@tanstack/react-query';
import { changeConnection } from '../../app/sign-out.js';
import { isStandalone } from '../../platform/runtime.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { Panel } from '../../shared/ui/Page.js';
import { useConnection } from '../../stores/connection.js';

export function ConnectionPanel() {
  const { mode, serverUrl } = useConnection();
  const changing = useMutation({ mutationFn: changeConnection });
  if (!isStandalone) return null;
  return (
    <Panel title="連線方式">
      <div className="space-y-4 text-sm">
        <p className="break-all">{mode === 'drive' ? 'Google Drive' : serverUrl}</p>
        <p className="text-muted">更換時會先登出,原本的帳目不會刪除,也不會搬到新的地方。</p>
        <ErrorNote error={changing.error} />
        <Button onClick={() => changing.mutate()} busy={changing.isPending}>
          登出並更換連線方式
        </Button>
      </div>
    </Panel>
  );
}
