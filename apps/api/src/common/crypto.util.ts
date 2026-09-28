import {
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from 'crypto';

// 預設密鑰（若環境變數未提供，則使用穩定的系統內部金鑰）
const RAW_SECRET =
  process.env.APP_ENCRYPTION_SECRET ||
  'kiiro-secure-vault-encryption-secret-key-32bytes!';

// 衍生 32-byte 密鑰
const SECRET_KEY = createHash('sha256').update(RAW_SECRET).digest();

/**
 * 加密敏感資料 (AES-256-GCM)
 * 輸出格式: iv:authTag:encryptedHex
 */
export function encryptSensitiveData(plainText?: string | null): string | null {
  if (!plainText || typeof plainText !== 'string' || !plainText.trim()) {
    return null;
  }
  try {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', SECRET_KEY, iv);
    let encrypted = cipher.update(plainText.trim(), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  } catch (err) {
    console.error('Encryption failed:', err);
    return null;
  }
}

/**
 * 解密敏感資料 (AES-256-GCM)
 */
export function decryptSensitiveData(cipherText?: string | null): string | null {
  if (!cipherText || typeof cipherText !== 'string') {
    return null;
  }
  const parts = cipherText.split(':');
  if (parts.length !== 3) {
    return cipherText;
  }
  try {
    const [ivHex, authTagHex, encryptedHex] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = createDecipheriv('aes-256-gcm', SECRET_KEY, iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Decryption failed, fallback to raw:', err);
    return null;
  }
}
