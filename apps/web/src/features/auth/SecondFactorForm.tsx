import type { User } from '@kiiro/core';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { verifySecondFactor, type SecondFactor } from '../../app/server-gateway.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { TextField } from '../../shared/ui/Field.js';

interface SecondFactorFormProps {
  secondFactor: SecondFactor;
  onVerified: (user: User) => void;
  onCancel: () => void;
}

export function SecondFactorForm({ secondFactor: { token, passkey }, onVerified, onCancel }: SecondFactorFormProps) {
  const [code, setCode] = useState('');
  const verifying = useMutation({ mutationFn: () => verifySecondFactor({ token, code }), onSuccess: onVerified });
  const usingPasskey = useMutation({
    mutationFn: async () => {
      const { startAuthentication } = await import('@simplewebauthn/browser');
      const response = await startAuthentication({ optionsJSON: passkey! }).catch(() => {
        throw new Error('沒有完成 Passkey 驗證,請重試或改用驗證碼');
      });
      return verifySecondFactor({ token, passkey: response });
    },
    onSuccess: onVerified,
  });
  const busy = verifying.isPending || usingPasskey.isPending;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    usingPasskey.reset();
    verifying.mutate();
  };

  return (
    <section className="space-y-4">
      <h2 className="font-bold">兩步驟驗證</h2>
      {passkey && (
        <Button
          variant="primary"
          busy={usingPasskey.isPending}
          disabled={busy}
          onClick={() => {
            verifying.reset();
            usingPasskey.mutate();
          }}
        >
          使用 Passkey
        </Button>
      )}
      <form onSubmit={submit} className="space-y-4">
        <TextField
          label="驗證碼"
          hint="驗證器 App 的 6 位數,或一組備用碼"
          autoComplete="one-time-code"
          autoFocus={!passkey}
          required
          maxLength={40}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <ErrorNote error={verifying.error ?? usingPasskey.error} />
        <div className="flex gap-2">
          <Button type="submit" variant={passkey ? 'secondary' : 'primary'} busy={verifying.isPending} disabled={busy}>
            驗證
          </Button>
          <Button variant="quiet" onClick={onCancel} disabled={busy}>
            返回
          </Button>
        </div>
      </form>
    </section>
  );
}
