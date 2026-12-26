import { useMutation } from '@tanstack/react-query';
import { Button } from '../../shared/ui/Button.js';
import { Dialog } from '../../shared/ui/Dialog.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { Check, Copy } from '../../shared/ui/icons.js';

export function RecoveryCodesDialog({ codes, onClose }: { codes: string[]; onClose: () => void }) {
  const copying = useMutation({
    mutationFn: () => navigator.clipboard.writeText(codes.join('\n')).catch(() => Promise.reject(new Error('無法複製,請手動抄下'))),
  });
  return (
    <Dialog title="備用碼" onClose={onClose}>
      <div className="space-y-4 text-sm">
        <p>手機遺失時,用備用碼登入。每組只能用一次,請存在安全的地方;關閉後就看不到了。</p>
        <ul aria-label="備用碼" className="grid select-all gap-x-6 gap-y-1 rounded-lg bg-sunken p-4 font-figure text-base sm:grid-cols-2">
          {codes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
        <ErrorNote error={copying.error} />
        <div className="flex justify-end gap-2">
          <Button onClick={() => copying.mutate()}>
            {copying.isSuccess ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
            {copying.isSuccess ? '已複製' : '複製'}
          </Button>
          <Button variant="primary" onClick={onClose}>
            我已存好
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
