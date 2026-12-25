import { BiometricAuth, BiometryError, BiometryErrorType } from '@aparajita/capacitor-biometric-auth';

export class ScreenLockMissingError extends Error {
  constructor() {
    super('請先在手機設定指紋、臉部辨識或螢幕鎖定');
  }
}

export async function authenticate() {
  const { deviceIsSecure } = await BiometricAuth.checkBiometry();
  if (!deviceIsSecure) throw new ScreenLockMissingError();
  try {
    await BiometricAuth.authenticate({
      androidTitle: '解鎖 KIIRO',
      allowDeviceCredential: true,
      androidConfirmationRequired: false,
    });
  } catch (error) {
    const lockedOut = error instanceof BiometryError && error.code === BiometryErrorType.biometryLockout;
    throw new Error(lockedOut ? '嘗試次數過多,請稍後再試' : '尚未解鎖,請再試一次', { cause: error });
  }
}
