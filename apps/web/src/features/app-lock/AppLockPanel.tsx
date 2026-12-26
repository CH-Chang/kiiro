import { useMutation } from '@tanstack/react-query';
import { isNative } from '../../platform/native-plugins.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { SwitchField } from '../../shared/ui/Field.js';
import { Panel } from '../../shared/ui/Page.js';
import { useAppLock } from '../../stores/app-lock.js';
import { authenticate } from './authenticate.js';

export function AppLockPanel() {
  const { enabled, allowScreenshots, setEnabled, setAllowScreenshots } = useAppLock();
  const switching = useMutation({
    mutationFn: async (next: boolean) => {
      await authenticate();
      setEnabled(next);
    },
  });
  if (!isNative) return null;
  return (
    <Panel title="App 鎖與截圖">
      <div className="space-y-3 text-sm">
        <SwitchField
          label="用指紋解鎖"
          hint="開啟 App 或離開超過 1 分鐘後需要解鎖,也可以用臉部辨識或手機的螢幕鎖定。"
          checked={enabled}
          disabled={switching.isPending}
          onChange={(event) => switching.mutate(event.target.checked)}
        />
        <ErrorNote error={switching.error} />
        <SwitchField
          label="允許螢幕截圖"
          hint="關閉後無法截圖或錄製畫面,最近使用的 App 也不會顯示內容。"
          checked={allowScreenshots}
          onChange={(event) => setAllowScreenshots(event.target.checked)}
        />
      </div>
    </Panel>
  );
}
