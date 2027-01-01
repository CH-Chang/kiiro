import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Button, buttonClass } from '../../shared/ui/Button.js';
import { EmptyState, ErrorNote } from '../../shared/ui/Feedback.js';
import { TextField } from '../../shared/ui/Field.js';
import { Page } from '../../shared/ui/Page.js';
import { useSignedIn } from '../../stores/session.js';
import { approveAgent } from './agents.js';

const route = getRouteApi('/connect');

export function ConnectAgentPage() {
  const search = route.useSearch();
  const { source, user } = useSignedIn();
  const client = useQueryClient();
  const [name, setName] = useState(search.name ?? 'AI 助理');
  const approving = useMutation({
    mutationFn: () => approveAgent(search.code!, name),
    onSuccess: () => client.invalidateQueries({ queryKey: ['agents'] }),
  });

  const approve = (event: FormEvent) => {
    event.preventDefault();
    approving.mutate();
  };

  if (!search.code || source === 'drive') {
    return (
      <Page title="連接 AI 助理">
        <EmptyState title={search.code ? 'Google Drive 模式不支援 AI 助理,請先登出,再用伺服器登入' : '缺少連線代碼,請讓 AI 重新連線'} />
      </Page>
    );
  }
  if (approving.isSuccess) {
    return (
      <Page title="已同意連線">
        <EmptyState title="回到 AI 繼續,幾秒後就會完成。可以關閉這個頁面。">
          <Link to="/settings/$section" params={{ section: 'ai' }} className={buttonClass()}>
            管理 AI 助理
          </Link>
        </EmptyState>
      </Page>
    );
  }
  return (
    <Page title="連接 AI 助理">
      <form onSubmit={approve} className="max-w-md space-y-5">
        <div>
          <p className="text-sm text-muted">確認 AI 顯示的代碼相同</p>
          <p className="mt-2 text-4xl font-bold tracking-widest">
            <span className="marked">{search.code}</span>
          </p>
        </div>
        <TextField label="名稱" required maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
        <div className="space-y-2 text-sm">
          <p>同意後,這個 AI 可以用 {user.email} 查看帳目與卡片,並新增或修改帳目、卡片回饋、通路、類別、付款方式與帳本設定。不能刪除任何資料。30 天後自動失效。</p>
          <p className="font-medium">如果不是你要求 AI 連線,請直接關閉這個頁面。</p>
        </div>
        <ErrorNote error={approving.error} />
        <div className="flex gap-3">
          <Button type="submit" variant="primary" busy={approving.isPending}>
            同意連線
          </Button>
          <Link to="/calendar" className={buttonClass('quiet')}>
            不同意
          </Link>
        </div>
      </form>
    </Page>
  );
}
