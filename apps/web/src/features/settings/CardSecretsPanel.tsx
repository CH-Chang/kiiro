import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../shared/ui/Button.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { Panel } from '../../shared/ui/Page.js';
import { secretStore } from '../cards/use-card-secrets.js';

export function CardSecretsPanel() {
  const client = useQueryClient();
  const [clearing, setClearing] = useState(false);
  const erasing = useMutation({
    mutationFn: () => secretStore.clear(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['card-secrets'] });
      setClearing(false);
    },
  });
  return (
    <Panel title="這台裝置的卡片資料">
      <div className="space-y-4 text-sm">
        <p>卡號末四碼和到期日加密後只存在這台裝置,更換裝置時需要重新輸入。</p>
        <Button variant="danger" onClick={() => setClearing(true)}>
          清除這台裝置的卡片資料
        </Button>
      </div>
      {clearing && (
        <FormDialog
          title="清除卡片資料"
          submitLabel="清除"
          danger
          busy={erasing.isPending}
          error={erasing.error}
          onClose={() => setClearing(false)}
          onSubmit={() => erasing.mutate()}
        >
          <p>會刪除這台裝置上的所有末四碼和到期日,到期提醒也會停止。帳目不受影響。</p>
        </FormDialog>
      )}
    </Panel>
  );
}
