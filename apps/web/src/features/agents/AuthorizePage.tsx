import { useMutation, useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { RequestError } from '../../app/server-gateway.js';
import { useSignedIn } from '../../stores/session.js';
import { Button } from '../../shared/ui/Button.js';
import { EmptyState, ErrorNote, QueryView } from '../../shared/ui/Feedback.js';
import { Page } from '../../shared/ui/Page.js';
import { decideAuthorization, inspectAuthorization } from './agents.js';

const route = getRouteApi('/authorize');

export function AuthorizePage() {
  const { request = '' } = route.useSearch();
  const { source, user } = useSignedIn();
  const usable = Boolean(request) && source === 'server';
  const inspection = useQuery({
    queryKey: ['authorization', request],
    queryFn: () => inspectAuthorization(request),
    enabled: usable,
    retry: false,
  });
  const isExpired = inspection.error instanceof RequestError && inspection.error.status === 400;
  const deciding = useMutation({
    mutationFn: (approved: boolean) => decideAuthorization(request, approved),
    onSuccess: ({ redirectTo }) => location.assign(redirectTo),
  });

  if (deciding.isSuccess) {
    return (
      <Page title="連接 AI 助理">
        <EmptyState title="已完成,請回到 AI。這個頁面可以關閉" />
      </Page>
    );
  }

  return (
    <Page title="連接 AI 助理">
      {isExpired ? (
        <EmptyState title={inspection.error!.message} />
      ) : usable ? (
        <QueryView query={inspection}>
          {({ name, destination }) => (
            <div className="max-w-md space-y-5">
              <p className="text-2xl font-bold">
                <span className="marked">{name}</span> 想要連接你的 KIIRO
              </p>
              <p className="text-sm">
                同意後會回到 <strong className="wrap-anywhere">{destination}</strong>。名稱由對方提供,請確認這個網址是你正在使用的 AI。
              </p>
              <div className="space-y-2 text-sm">
                <p>這個 AI 可以用 {user.email} 查看帳目與卡片,並新增或修改帳目、卡片回饋、通路、類別、付款方式與帳本設定。不能刪除任何資料。</p>
                <p className="text-muted">30 天沒有使用會自動失效,也可以隨時在設定中斷。</p>
                <p className="font-medium">如果不是你要求連線,請按不同意。</p>
              </div>
              <ErrorNote error={deciding.error} />
              <div className="flex gap-3">
                <Button variant="primary" busy={deciding.isPending && deciding.variables} disabled={deciding.isPending} onClick={() => deciding.mutate(true)}>
                  同意連線
                </Button>
                <Button variant="quiet" disabled={deciding.isPending} onClick={() => deciding.mutate(false)}>
                  不同意
                </Button>
              </div>
            </div>
          )}
        </QueryView>
      ) : (
        <EmptyState title={request ? 'Google Drive 模式不支援 AI 助理,請先登出並改用伺服器登入,再從 AI 重新連線' : '缺少連線請求,請從 AI 重新連線'} />
      )}
    </Page>
  );
}
