import type { PublicKeyCredentialCreationOptionsJSON } from '@simplewebauthn/browser';
import { callServer, type SecondFactor } from '../../app/server-gateway.js';

export interface SecurityStatus {
  enabled: boolean;
  recoveryCodes: number;
  passkeys: { id: string; name: string; rpId: string; createdAt: number }[];
  canAddPasskey: boolean;
}

export interface TotpSetup {
  secret: string;
  uri: string;
  setup: string;
}

const call = <T>(path: string, input: unknown = null) => callServer<T>(`security/${path}`, JSON.stringify(input));

export const fetchStatus = () => call<SecurityStatus>('status');
export const beginTotp = () => call<TotpSetup>('totp/begin');
export const enableTotp = (setup: string, code: string) => call<{ recoveryCodes: string[] }>('totp/enable', { setup, code });
export const disableTotp = (code: string) => call<null>('totp/disable', { code });
export async function disableTotpWithPasskey() {
  const { token, passkey } = await call<SecondFactor>('challenge');
  if (!passkey) throw new Error('這個網址沒有可用的 Passkey');
  const { startAuthentication } = await import('@simplewebauthn/browser');
  const response = await startAuthentication({ optionsJSON: passkey }).catch(() => {
    throw new Error('沒有完成 Passkey 驗證,請重試');
  });
  await call<null>('totp/disable', { token, passkey: response });
}

export const renewRecoveryCodes = (code: string) => call<{ recoveryCodes: string[] }>('recovery-codes', { code });
export const removePasskey = (id: string) => call<null>('passkeys/remove', { id });
export const signOutEverywhere = () => call<null>('sign-out-everywhere');

export async function addPasskey(name: string, code: string) {
  const { options, setup } = await call<{ options: PublicKeyCredentialCreationOptionsJSON; setup: string }>('passkeys/begin', { code });
  const { startRegistration } = await import('@simplewebauthn/browser');
  const response = await startRegistration({ optionsJSON: options }).catch(() => {
    throw new Error('沒有完成 Passkey 設定,請等下一組驗證碼後重試');
  });
  await call<null>('passkeys/finish', { setup, name, response });
}
