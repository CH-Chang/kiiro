import { isoBase64URL, isoUint8Array } from '@simplewebauthn/server/helpers';

const packageName = 'app.kiiro.ledger';
const certificateSha256 = '027d0395c81c0aabebac5c3e26d3c8de90cdb44c1c9a205efc0e266cbaf0586a';

export const androidOrigin = `android:apk-key-hash:${isoBase64URL.fromBuffer(isoUint8Array.fromHex(certificateSha256))}`;

export const assetLinks = [
  {
    relation: ['delegate_permission/common.handle_all_urls', 'delegate_permission/common.get_login_creds'],
    target: {
      namespace: 'android_app',
      package_name: packageName,
      sha256_cert_fingerprints: [certificateSha256.toUpperCase().match(/../g)!.join(':')],
    },
  },
];
