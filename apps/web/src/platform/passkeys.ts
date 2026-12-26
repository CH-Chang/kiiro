import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/browser';
import { isNative, Passkey } from './native-plugins.js';
import { isStandalone } from './runtime.js';

export const supportsPasskeys = isNative || (!isStandalone && 'PublicKeyCredential' in globalThis);

export async function createPasskey(options: PublicKeyCredentialCreationOptionsJSON): Promise<RegistrationResponseJSON> {
  if (isNative) return JSON.parse((await Passkey.create({ options: JSON.stringify(options) })).response);
  const { startRegistration } = await import('@simplewebauthn/browser');
  return startRegistration({ optionsJSON: options });
}

export async function answerWithPasskey(options: PublicKeyCredentialRequestOptionsJSON): Promise<AuthenticationResponseJSON> {
  if (isNative) return JSON.parse((await Passkey.get({ options: JSON.stringify(options) })).response);
  const { startAuthentication } = await import('@simplewebauthn/browser');
  return startAuthentication({ optionsJSON: options });
}
