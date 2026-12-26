import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { QueryView } from '../../shared/ui/Feedback.js';
import { TextField } from '../../shared/ui/Field.js';
import { beginTotp, enableTotp } from './account-security.js';
import { QrCode } from './QrCode.js';

interface SetupDialogProps {
  onClose: () => void;
  onEnabled: (recoveryCodes: string[]) => void;
}

export function SetupDialog({ onClose, onEnabled }: SetupDialogProps) {
  const [code, setCode] = useState('');
  const setup = useQuery({ queryKey: ['totp-setup'], queryFn: beginTotp, staleTime: Infinity, gcTime: 0 });
  const enabling = useMutation({
    mutationFn: () => enableTotp(setup.data!.setup, code),
    onSuccess: ({ recoveryCodes }) => onEnabled(recoveryCodes),
  });
  return (
    <FormDialog
      title="開啟兩步驟驗證"
      submitLabel="開啟"
      busy={enabling.isPending}
      error={enabling.error}
      onClose={onClose}
      onSubmit={() => setup.data && enabling.mutate()}
    >
      <QueryView query={setup}>
        {({ secret, uri }) => (
          <div className="space-y-4 text-sm">
            <p>用 Google Authenticator 等驗證器 App 掃描,再輸入畫面上的 6 位數。</p>
            <QrCode text={uri} label="驗證器設定條碼" />
            <p>
              <a href={uri} className="font-medium underline">
                在這台裝置的驗證器開啟
              </a>
            </p>
            <div>
              <p className="text-muted">無法掃描時,手動輸入金鑰:</p>
              <code className="select-all break-all font-sans font-bold tracking-wider">{secret.match(/.{4}/g)!.join(' ')}</code>
            </div>
          </div>
        )}
      </QueryView>
      <TextField
        label="驗證碼"
        required
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={10}
        value={code}
        onChange={(event) => setCode(event.target.value)}
      />
    </FormDialog>
  );
}
