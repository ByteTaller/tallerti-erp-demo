import crypto from 'crypto';
import { config } from '../config/index.js';

// Cifrado autenticado AES-256-GCM para secretos que el taller guarda de un equipo
// (p. ej. clave BIOS). La clave vive solo en DATA_ENCRYPTION_KEY (.env, fuera de git).
// Sin clave configurada NO se almacena el secreto: se devuelve null.
function key(): Buffer | null {
  const raw = config.dataEncryptionKey;
  if (!raw) return null;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, 'hex');
  try {
    const b = Buffer.from(raw, 'base64');
    if (b.length === 32) return b;
  } catch { /* sigue */ }
  return crypto.createHash('sha256').update(raw).digest();
}

export function encryptSecret(plain: string | undefined | null): string | null {
  if (!plain) return null;
  const k = key();
  if (!k) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', k, iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
}

export function isEncrypted(v: string | null | undefined): boolean {
  return !!v && v.startsWith('enc:v1:');
}
