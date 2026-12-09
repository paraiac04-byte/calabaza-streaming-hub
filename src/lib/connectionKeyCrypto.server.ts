import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const KEY_BYTES = 32;
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

function key() {
  const raw = process.env['APP_USER_CONNECTION_KEY_SECRET'];
  if (!raw || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
    throw new Error('La clave de cifrado de conexiones no está configurada correctamente.');
  }

  const decoded = Buffer.from(raw, 'base64');
  if (decoded.length !== KEY_BYTES || decoded.toString('base64') !== raw) {
    throw new Error('La clave de cifrado de conexiones debe ser una clave Base64 válida de 32 bytes.');
  }

  return decoded;
}

function decodeCiphertext(stored: string) {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(stored)) {
    throw new Error('El formato de la conexión cifrada no es válido.');
  }

  const decoded = Buffer.from(stored, 'base64');
  if (decoded.length < IV_BYTES + AUTH_TAG_BYTES || decoded.toString('base64') !== stored) {
    throw new Error('La conexión cifrada está incompleta o tiene un formato no válido.');
  }

  return decoded;
}

export function encryptConnectionKey(plaintext: string) {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64');
}

export function decryptConnectionKey(stored: string) {
  const buf = decodeCiphertext(stored);
  const decipher = createDecipheriv('aes-256-gcm', key(), buf.subarray(0, IV_BYTES));
  decipher.setAuthTag(buf.subarray(IV_BYTES, IV_BYTES + AUTH_TAG_BYTES));
  return Buffer.concat([
    decipher.update(buf.subarray(IV_BYTES + AUTH_TAG_BYTES)),
    decipher.final(),
  ]).toString('utf8');
}
