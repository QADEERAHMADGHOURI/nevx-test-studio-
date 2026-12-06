import crypto from 'node:crypto';

// Runtime-ephemeral fallback secrets when env vars aren't configured yet (never hardcoded literals)
const FALLBACK_SESSION_SECRET = crypto.randomBytes(32);
const FALLBACK_OTP_SECRET = crypto.randomBytes(32);
const FALLBACK_ENC_KEY = crypto.randomBytes(32);

function getSessionSecret(): Buffer {
  const raw = process.env.SESSION_SECRET;
  if (raw && raw.length >= 16) {
    return crypto.createHash('sha256').update(raw).digest();
  }
  return FALLBACK_SESSION_SECRET;
}

function getOtpSecret(): Buffer {
  const raw = process.env.OTP_SECRET;
  if (raw && raw.length >= 16) {
    return crypto.createHash('sha256').update(raw).digest();
  }
  return FALLBACK_OTP_SECRET;
}

function getEncryptionKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY;
  if (raw && raw.length >= 16) {
    return crypto.createHash('sha256').update(raw).digest();
  }
  return FALLBACK_ENC_KEY;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function generateRandomToken(byteLen = 32): string {
  return crypto.randomBytes(byteLen).toString('hex');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateSecureOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(identifier: string, purpose: string, otpCode: string): string {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(`${identifier}:${purpose}:${otpCode}`)
    .digest('hex');
}

export function verifyOtpHash(identifier: string, purpose: string, otpCode: string, expectedHash: string): boolean {
  const candidate = Buffer.from(hashOtp(identifier, purpose, otpCode), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function encryptBuffer(plain: Buffer): Buffer {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]);
}

export function decryptBuffer(payload: Buffer): Buffer {
  if (payload.length < 28) {
    throw new Error('Encrypted payload invalid');
  }
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const encrypted = payload.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

export function encryptText(plainText: string): string {
  return encryptBuffer(Buffer.from(plainText, 'utf8')).toString('base64');
}

export function decryptText(cipherBase64: string): string {
  if (!cipherBase64) return '';
  try {
    return decryptBuffer(Buffer.from(cipherBase64, 'base64')).toString('utf8');
  } catch {
    return '';
  }
}

export function createCaptchaChallenge(): { prompt: string; token: string } {
  const a = crypto.randomInt(2, 19);
  const b = crypto.randomInt(2, 15);
  const answer = String(a + b);
  const exp = Date.now() + 5 * 60 * 1000;
  const nonce = crypto.randomBytes(8).toString('hex');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${nonce}:${exp}:${answer}`)
    .digest('hex');
  const token = Buffer.from(JSON.stringify({ nonce, exp, sig }), 'utf8').toString('base64url');
  return {
    prompt: `What is ${a} + ${b}?`,
    token,
  };
}

export function verifyCaptchaChallenge(token: string, userAnswer: string): boolean {
  try {
    const parsed = JSON.parse(Buffer.from(token, 'base64url').toString('utf8')) as {
      nonce: string;
      exp: number;
      sig: string;
    };
    if (!parsed.nonce || !parsed.exp || !parsed.sig) return false;
    if (Date.now() > parsed.exp) return false;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(`${parsed.nonce}:${parsed.exp}:${String(userAnswer).trim()}`)
      .digest('hex');
    const a = Buffer.from(parsed.sig, 'hex');
    const b = Buffer.from(expectedSig, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
