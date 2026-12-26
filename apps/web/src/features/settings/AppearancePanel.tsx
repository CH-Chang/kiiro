import { Choice } from '../../shared/ui/Choice.js';
import { SwitchField } from '../../shared/ui/Field.js';
import { useTheme, type ThemeChoice } from '../../stores/theme.js';

const themes = [
  { id: 'system', name: '跟隨系統' },
  { id: 'light', name: '淺色' },
  { id: 'dark', name: '深色' },
];

export function AppearancePanel() {
  const { choice, idleMotion, setChoice, setIdleMotion } = useTheme();
  return (
    <div className="space-y-5">
      <Choice legend="主題" options={themes} value={[choice]} onChange={([value]) => setChoice(value as ThemeChoice)} />
      <SwitchField
        label="停下來時也有動畫"
        hint="關閉後,沒有操作時畫面會保持靜止。"
        checked={idleMotion}
        onChange={(event) => setIdleMotion(event.target.checked)}
      />
    </div>
  );
}
