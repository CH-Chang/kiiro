import { AppInterface, isNative } from '../../platform/native-plugins.js';
import { Button } from '../../shared/ui/Button.js';
import { Choice } from '../../shared/ui/Choice.js';
import { SwitchField } from '../../shared/ui/Field.js';
import { useAppLock } from '../../stores/app-lock.js';
import { useTheme, type ThemeChoice } from '../../stores/theme.js';

const themes = [
  { id: 'system', name: '跟隨系統' },
  { id: 'light', name: '淺色' },
  { id: 'dark', name: '深色' },
];

export function AppearancePanel() {
  const { choice, idleMotion, setChoice, setIdleMotion } = useTheme();
  const isLocked = useAppLock((state) => state.enabled);
  return (
    <div className="space-y-5">
      <Choice legend="主題" options={themes} value={[choice]} onChange={([value]) => setChoice(value as ThemeChoice)} />
      <SwitchField
        label="停下來時也有動畫"
        hint="關閉後,沒有操作時畫面會保持靜止。"
        checked={idleMotion}
        onChange={(event) => setIdleMotion(event.target.checked)}
      />
      {isNative && (
        <div className="space-y-3">
          <p className="text-sm">
            {isLocked
              ? '原生版還不支援 App 鎖,請先關閉 App 鎖再切換。'
              : '目前使用網頁版。原生版更流暢,登入狀態會保留;帳目存在 Google 雲端硬碟時,請繼續使用網頁版。'}
          </p>
          <Button variant="secondary" disabled={isLocked} onClick={() => void AppInterface.useNative()}>
            切換到原生版
          </Button>
        </div>
      )}
    </div>
  );
}
