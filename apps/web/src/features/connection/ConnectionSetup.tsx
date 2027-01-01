import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { DriftingPaper } from '../../shared/ui/DriftingPaper.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { TextField } from '../../shared/ui/Field.js';
import { useConnection, type ConnectionMode } from '../../stores/connection.js';
import { AndroidDownloadLink } from '../app-update/AndroidDownloadLink.js';
import { findServer } from './server-address.js';

const modes: { id: ConnectionMode; name: string; description: string }[] = [
  { id: 'server', name: '連線到伺服器', description: '自己架設或部署在 Cloudflare 的 KIIRO,可以共用帳本。' },
  { id: 'drive', name: 'Google Drive', description: '不需要伺服器,帳目存成你自己的試算表,適合個人使用。' },
];

export function ConnectionSetup() {
  const { serverUrl, useServer: connectServer, useDrive: connectDrive } = useConnection();
  const [mode, setMode] = useState<ConnectionMode>('server');
  const [address, setAddress] = useState(serverUrl);
  const testing = useMutation({ mutationFn: findServer, onSuccess: connectServer });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === 'server') testing.mutate(address);
    else connectDrive();
  };

  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center px-6 py-8">
      <DriftingPaper />
      <form onSubmit={submit} className="rise space-y-6">
        <div>
          <p className="font-bold">KIIRO</p>
          <h1 className="mt-3 text-3xl font-bold">
            <span className="marked">帳要記在哪裡?</span>
          </h1>
          <p className="mt-3 text-sm text-muted">之後可以在設定裡更換。</p>
        </div>
        <fieldset className="border-t-2 border-ink">
          <legend className="sr-only">連線方式</legend>
          {modes.map(({ id, name, description }) => (
            <label
              key={id}
              className="flex cursor-pointer gap-3 border-b border-line px-3 py-4 transition-shadow duration-300 has-checked:shadow-[inset_4px_0_0_rgb(var(--marker))] has-focus-visible:outline-solid has-focus-visible:outline-2"
            >
              <input type="radio" name="connection" className="mt-1 accent-ink" checked={mode === id} onChange={() => setMode(id)} />
              <span>
                <span className="block font-bold">{name}</span>
                <span className="mt-1 block text-sm text-muted">{description}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {mode === 'server' && (
          <>
            <TextField
              label="伺服器網址"
              hint="只支援 https"
              required
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="kiiro.example.com"
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
                testing.reset();
              }}
            />
            <ErrorNote error={testing.error} />
          </>
        )}
        <Button type="submit" variant="primary" busy={testing.isPending} className="w-full">
          {mode === 'server' ? '測試並繼續' : '繼續'}
        </Button>
        <AndroidDownloadLink />
      </form>
    </main>
  );
}
