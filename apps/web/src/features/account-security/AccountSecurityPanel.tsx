import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchConfig, serverHost } from '../../app/server-gateway.js';
import { signOut } from '../../app/sign-out.js';
import { supportsPasskeys } from '../../platform/passkeys.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ErrorNote, QueryView } from '../../shared/ui/Feedback.js';
import { TextField } from '../../shared/ui/Field.js';
import { Trash2 } from '../../shared/ui/icons.js';
import { Panel } from '../../shared/ui/Page.js';
import { useSignedIn } from '../../stores/session.js';
import { addPasskey, disableTotp, disableTotpWithPasskey, fetchStatus, removePasskey, renewRecoveryCodes, signOutEverywhere } from './account-security.js';
import { RecoveryCodesDialog } from './RecoveryCodesDialog.js';
import { SetupDialog } from './SetupDialog.js';

type CodeAction = 'disable' | 'renew' | 'passkey';

const actions: Record<CodeAction, { title: string; submitLabel: string; description: string }> = {
  disable: { title: '關閉兩步驟驗證', submitLabel: '關閉', description: '備用碼和 Passkey 會一併移除,之後只用 Google 帳號登入。' },
  renew: { title: '更換備用碼', submitLabel: '更換', description: '舊的備用碼會立即失效。' },
  passkey: { title: '新增 Passkey', submitLabel: '新增', description: '登入時可用這台裝置的指紋、臉部或安全金鑰代替驗證碼。' },
};

const dateFormat = new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium' });

export function AccountSecurityPanel() {
  const { source } = useSignedIn();
  const client = useQueryClient();
  const isServer = source === 'server';
  const { data: config } = useQuery({ queryKey: ['server-config'], queryFn: () => fetchConfig(), enabled: isServer, staleTime: Infinity });
  const available = isServer && Boolean(config?.accountSecurity);
  const status = useQuery({ queryKey: ['account-security'], queryFn: fetchStatus, enabled: available });
  const [settingUp, setSettingUp] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [action, setAction] = useState<CodeAction | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');

  const refresh = () => client.invalidateQueries({ queryKey: ['account-security'] });
  const showCodes = async (codes: string[]) => {
    setSettingUp(false);
    setRecoveryCodes(codes);
    await refresh();
  };
  const confirming = useMutation({
    mutationFn: async (kind: CodeAction) => {
      if (kind === 'disable') await disableTotp(code);
      else if (kind === 'passkey') await addPasskey(name, code);
      else return (await renewRecoveryCodes(code)).recoveryCodes;
    },
    onSuccess: async (codes) => {
      setAction(null);
      if (codes) await showCodes(codes);
      else await refresh();
    },
  });
  const disablingWithPasskey = useMutation({
    mutationFn: disableTotpWithPasskey,
    onSuccess: async () => {
      setAction(null);
      await refresh();
    },
  });
  const removing = useMutation({ mutationFn: removePasskey, onSuccess: refresh });
  const signingOut = useMutation({
    mutationFn: async () => {
      await signOutEverywhere();
      await signOut();
    },
  });
  if (!available) return null;

  const open = (kind: CodeAction) => {
    confirming.reset();
    disablingWithPasskey.reset();
    setCode('');
    setName('');
    setAction(kind);
  };

  return (
    <Panel title="帳號安全">
      <div className="space-y-4 text-sm">
        <QueryView query={status}>
          {({ enabled, recoveryCodes: left, passkeys, canAddPasskey }) =>
            enabled ? (
              <>
                <p>
                  兩步驟驗證已開啟。備用碼還有 <strong>{left}</strong> 組。
                </p>
                {passkeys.length > 0 && (
                  <ul aria-label="Passkey" className="divide-y divide-line">
                    {passkeys.map((passkey) => (
                      <li key={passkey.id} className="flex items-center justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{passkey.name}</p>
                          <p className="truncate text-xs text-muted">
                            {passkey.rpId} · {dateFormat.format(passkey.createdAt)}
                          </p>
                        </div>
                        <IconButton label={`移除 ${passkey.name}`} onClick={() => removing.mutate(passkey.id)} disabled={removing.isPending}>
                          <Trash2 size={18} aria-hidden />
                        </IconButton>
                      </li>
                    ))}
                  </ul>
                )}
                {!supportsPasskeys && <p className="text-muted">這裡不能使用 Passkey,請改用 KIIRO App 或直接打開伺服器網址。</p>}
                <div className="flex flex-wrap gap-2">
                  {canAddPasskey && supportsPasskeys && <Button onClick={() => open('passkey')}>新增 Passkey</Button>}
                  <Button onClick={() => open('renew')}>更換備用碼</Button>
                  <Button variant="danger" onClick={() => open('disable')}>
                    關閉兩步驟驗證
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p>登入時除了 Google 帳號,還要輸入手機驗證器的驗證碼。開啟後可以再加 Passkey,用指紋或臉部代替驗證碼。</p>
                <Button variant="primary" onClick={() => setSettingUp(true)}>
                  開啟兩步驟驗證
                </Button>
              </>
            )
          }
        </QueryView>
        <ErrorNote error={removing.error} />
        <div className="space-y-3 border-t border-line pt-4">
          <p>裝置遺失或懷疑帳號被盜用時,登出所有裝置並中斷所有 AI 助理。</p>
          <Button variant="danger" onClick={() => setLeaving(true)}>
            登出所有裝置
          </Button>
        </div>
      </div>

      {settingUp && <SetupDialog onClose={() => setSettingUp(false)} onEnabled={showCodes} />}
      {recoveryCodes && <RecoveryCodesDialog codes={recoveryCodes} onClose={() => setRecoveryCodes(null)} />}
      {action && (
        <FormDialog
          title={actions[action].title}
          submitLabel={actions[action].submitLabel}
          danger={action === 'disable'}
          busy={confirming.isPending}
          error={confirming.error ?? disablingWithPasskey.error}
          onClose={() => setAction(null)}
          onSubmit={() => {
            disablingWithPasskey.reset();
            confirming.mutate(action);
          }}
        >
          <p className="text-sm">{actions[action].description}</p>
          {action === 'disable' && supportsPasskeys && status.data?.passkeys.some(({ rpId }) => rpId === serverHost()) && (
            <Button
              onClick={() => {
                confirming.reset();
                disablingWithPasskey.mutate();
              }}
              busy={disablingWithPasskey.isPending}
            >
              改用 Passkey 驗證
            </Button>
          )}
          {action === 'passkey' && (
            <TextField label="名稱" hint="例如:我的筆電" required maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
          )}
          <TextField
            label="驗證碼"
            hint="驗證器 App 的 6 位數,或一組備用碼"
            autoComplete="one-time-code"
            required
            maxLength={40}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </FormDialog>
      )}
      {leaving && (
        <FormDialog
          title="登出所有裝置"
          submitLabel="全部登出"
          danger
          busy={signingOut.isPending}
          error={signingOut.error}
          onClose={() => setLeaving(false)}
          onSubmit={() => signingOut.mutate()}
        >
          <p>包含這台裝置。AI 助理也要重新連線。</p>
        </FormDialog>
      )}
    </Panel>
  );
}
