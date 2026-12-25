import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { CheckField } from '../../shared/ui/Field.js';
import { Panel } from '../../shared/ui/Page.js';
import { usePreferences } from '../../stores/preferences.js';
import { useSignedIn } from '../../stores/session.js';
import { readPosition } from './position.js';

export function NearbyPanel() {
  const { source } = useSignedIn();
  const client = useQueryClient();
  const { locationEnabled, visits, setLocationEnabled, clearVisits } = usePreferences();
  const switching = useMutation({
    mutationFn: async (enabled: boolean) => {
      if (enabled) client.setQueryData(['position'], await readPosition());
      else client.removeQueries({ queryKey: ['position'] });
      setLocationEnabled(enabled);
    },
  });

  return (
    <Panel title="位置推薦">
      <div className="space-y-3 text-sm">
        <CheckField
          label="用位置推薦"
          checked={locationEnabled}
          disabled={switching.isPending}
          onChange={(event) => switching.mutate(event.target.checked)}
        />
        <p className="text-muted">
          在同一個地方記過兩次後,下次靠近就會問你要不要記。去過的位置只存在這台裝置,關閉或登出時會清除。
        </p>
        {source === 'server' && (
          <p className="text-muted">如果伺服器有開啟 Google 地圖,找不到去過的地方時,會把約略位置送到 Google 查詢附近商店。</p>
        )}
        {visits.length > 0 && <Button onClick={clearVisits}>清除 {visits.length} 筆位置</Button>}
        <ErrorNote error={switching.error} />
      </div>
    </Panel>
  );
}
