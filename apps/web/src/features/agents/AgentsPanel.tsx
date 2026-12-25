import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isNative } from '../../platform/native-plugins.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { ErrorNote, QueryView } from '../../shared/ui/Feedback.js';
import { Check, Copy, Trash2 } from '../../shared/ui/icons.js';
import { Panel } from '../../shared/ui/Page.js';
import { useSignedIn } from '../../stores/session.js';
import { createPrompt, listAgents, revokeAgent } from './agents.js';

const dateFormat = new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium' });

const copyPrompt = () =>
  navigator.clipboard.writeText(createPrompt()).catch(() => Promise.reject(new Error('無法複製,請允許使用剪貼簿')));

export function AgentsPanel() {
  const { source } = useSignedIn();
  const client = useQueryClient();
  const available = source === 'server' && !isNative;
  const agents = useQuery({ queryKey: ['agents'], queryFn: listAgents, enabled: available });
  const copying = useMutation({ mutationFn: copyPrompt });
  const revoking = useMutation({
    mutationFn: revokeAgent,
    onSuccess: () => client.invalidateQueries({ queryKey: ['agents'] }),
  });
  if (!available) return null;
  return (
    <Panel title="AI 助理">
      <div className="space-y-4 text-sm">
        <p>把提示詞貼給能執行指令的 AI,例如 Claude Code。AI 會打開瀏覽器,請你核對代碼並同意連線。</p>
        <p className="text-muted">AI 可以上網查活動後替你設定卡片回饋,也可以查帳、比較刷哪張卡和記帳。不能刪除帳目與卡片。</p>
        <Button variant="primary" onClick={() => copying.mutate()}>
          {copying.isSuccess ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
          {copying.isSuccess ? '已複製' : '複製給 AI 的提示詞'}
        </Button>
        <ErrorNote error={copying.error ?? revoking.error} />
        <QueryView query={agents}>
          {(items) =>
            items.length > 0 && (
              <ul className="divide-y divide-line">
                {items.map(({ id, name, createdAt }) => (
                  <li key={id} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{name}</p>
                      <p className="text-xs text-muted">{dateFormat.format(createdAt)} 連線</p>
                    </div>
                    <IconButton label={`中斷 ${name}`} onClick={() => revoking.mutate(id)} disabled={revoking.isPending}>
                      <Trash2 size={18} aria-hidden />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryView>
      </div>
    </Panel>
  );
}
