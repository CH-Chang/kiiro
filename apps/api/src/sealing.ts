import { importSigningKey, signText } from '@kiiro/core/signing';

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (character) => character.charCodeAt(0));

export function createSealer(secret: string, purpose: string) {
  const sealingKey = importSigningKey(secret)
    .then((root) => signText(root, purpose))
    .then((derived) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(derived)))
    .then((bytes) => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']));

  return {
    async seal(value: string) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sealingKey, new TextEncoder().encode(value));
      return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(data))}`;
    },

    async unseal(sealed: string) {
      const [iv, data] = sealed.split('.').map(fromBase64Url);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await sealingKey, data));
    },
  };
}
