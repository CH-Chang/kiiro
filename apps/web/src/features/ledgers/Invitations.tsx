import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAction } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { useSignedIn } from '../../stores/session.js';

export function Invitations() {
  const { gateway, source } = useSignedIn();
  const client = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ['invitations'],
    queryFn: () => gateway.ledgers.invitations(),
    enabled: source === 'server',
    retry: false,
  });
  const answering = useAction((api, { ledgerId, accepted }: { ledgerId: string; accepted: boolean }) =>
    api.ledgers.answerInvitation(ledgerId, accepted),
  );
  const answer = (ledgerId: string, accepted: boolean) =>
    answering.mutate({ ledgerId, accepted }, { onError: () => client.invalidateQueries({ queryKey: ['invitations'] }) });
  if (!data.length && !answering.error) return null;
  return (
    <section aria-label="帳本邀請" className="mx-auto max-w-6xl space-y-3 px-4 pt-4 sm:px-6 lg:px-8">
      {data.map(({ ledgerId, ledgerName, inviter }) => (
        <div key={ledgerId} className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-marker py-2 pl-4 text-sm">
          <p className="min-w-0 wrap-anywhere">
            {inviter} 邀請你加入「{ledgerName}」
          </p>
          <div className="flex gap-2">
            <Button variant="primary" disabled={answering.isPending} onClick={() => answer(ledgerId, true)}>
              加入
            </Button>
            <Button variant="quiet" disabled={answering.isPending} onClick={() => answer(ledgerId, false)}>
              拒絕
            </Button>
          </div>
        </div>
      ))}
      {answering.error && (
        <div className="flex items-center gap-2">
          <ErrorNote error={answering.error} />
          <Button variant="quiet" onClick={() => answering.reset()}>
            關閉
          </Button>
        </div>
      )}
    </section>
  );
}
