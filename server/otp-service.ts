import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { generateSecureOtp, hashOtp, verifyOtpHash } from './crypto';
import { checkRateLimit } from './security-middleware';

export const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const OTP_MAX_ATTEMPTS = 5;

export interface OtpChallengeRecord {
  id: string;
  identifier: string;
  user_id: string | null;
  purpose: string;
  otp_hash: string;
  attempts: number;
  max_attempts: number;
  resend_count: number;
  last_sent_at: number;
  expires_at: number;
  invalidated_at: number | null;
  ip_address: string;
  device_id: string;
  created_at: string;
}

export async function deliverOtpViaConfiguredProvider(
  identifier: string,
  identifierType: 'email' | 'phone',
  otpCode: string,
): Promise<{ delivered: boolean; channel: 'twilio' | 'resend' | 'unconfigured' }> {
  // Never deliver or log OTP in plaintext to stdout or client responses.
  if (
    identifierType === 'phone' &&
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM_NUMBER
  ) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
    const body = new URLSearchParams({
      To: identifier,
      From: process.env.TWILIO_FROM_NUMBER,
      Body: `Your Nevx Store verification code is ${otpCode}. It expires in 10 minutes. Never share this code with anyone.`,
    });
    const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    if (resp.ok) {
      return { delivered: true, channel: 'twilio' };
    }
  }

  if (identifierType === 'email' && process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [identifier],
        subject: 'Nevx Store Verification Code',
        text: `Your Nevx Store 6-digit verification code is ${otpCode}. It expires in 10 minutes. Never share your OTP with anyone.`,
      }),
    });
    if (resp.ok) {
      return { delivered: true, channel: 'resend' };
    }
  }

  return { delivered: false, channel: 'unconfigured' };
}

export async function requestOtpChallenge(
  db: DatabaseSync,
  params: {
    identifier: string;
    identifierType: 'email' | 'phone';
    userId: string | null;
    purpose: 'signup' | 'login' | 'verify';
    ipAddress: string;
    deviceId: string;
    now?: number;
  },
): Promise<
  | { ok: true; resendAvailableInSec: number; challengeId: string }
  | { ok: false; status: number; error: string; retryAfterSec?: number }
> {
  const now = params.now ?? Date.now();

  // Multi-axis rate limits: IP, device, identifier, and account
  const ipLimit = checkRateLimit(db, `otp:ip:${params.ipAddress}`, 10, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Too many verification requests from this network. Try again in ${ipLimit.retryAfterSec}s.`,
      retryAfterSec: ipLimit.retryAfterSec,
    };
  }

  const devLimit = checkRateLimit(db, `otp:dev:${params.deviceId}`, 8, 15 * 60 * 1000);
  if (!devLimit.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Too many verification attempts on this device. Try again in ${devLimit.retryAfterSec}s.`,
      retryAfterSec: devLimit.retryAfterSec,
    };
  }

  const idLimit = checkRateLimit(db, `otp:id:${params.identifier}`, 5, 15 * 60 * 1000);
  if (!idLimit.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Too many codes requested for this contact. Try again in ${idLimit.retryAfterSec}s.`,
      retryAfterSec: idLimit.retryAfterSec,
    };
  }

  if (params.userId) {
    const acctLimit = checkRateLimit(db, `otp:usr:${params.userId}`, 5, 15 * 60 * 1000);
    if (!acctLimit.allowed) {
      return {
        ok: false,
        status: 429,
        error: `Verification limit reached for this account. Try again in ${acctLimit.retryAfterSec}s.`,
        retryAfterSec: acctLimit.retryAfterSec,
      };
    }
  }

  // Enforce 60-second resend cooldown against most recent challenge for identifier+purpose
  const latest = db
    .prepare(
      `SELECT id, last_sent_at, resend_count, invalidated_at, expires_at
       FROM otp_challenges
       WHERE identifier = ? AND purpose = ?
       ORDER BY last_sent_at DESC
       LIMIT 1`,
    )
    .get(params.identifier, params.purpose) as OtpChallengeRecord | undefined;

  if (latest && !latest.invalidated_at && now - latest.last_sent_at < OTP_RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - latest.last_sent_at)) / 1000);
    return {
      ok: false,
      status: 429,
      error: `Please wait ${waitSec} seconds before requesting another code.`,
      retryAfterSec: waitSec,
    };
  }

  // Invalidate any previous active OTPs for this identifier & purpose
  db.prepare(
    `UPDATE otp_challenges
     SET invalidated_at = ?
     WHERE identifier = ? AND purpose = ? AND invalidated_at IS NULL`,
  ).run(now, params.identifier, params.purpose);

  // Use local-only DEV_TEST_OTP strictly when NODE_ENV !== 'production' and explicitly configured
  const isLocalDev = process.env.NODE_ENV !== 'production';
  const configuredDevOtp =
    isLocalDev && process.env.DEV_TEST_OTP && /^\d{6}$/.test(process.env.DEV_TEST_OTP)
      ? process.env.DEV_TEST_OTP
      : null;

  const otpCode = configuredDevOtp ?? generateSecureOtp();
  const otpHash = hashOtp(params.identifier, params.purpose, otpCode);
  const challengeId = `otp_${crypto.randomUUID()}`;

  db.prepare(
    `INSERT INTO otp_challenges
     (id, identifier, user_id, purpose, otp_hash, attempts, max_attempts, resend_count, last_sent_at, expires_at, invalidated_at, ip_address, device_id, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, NULL, ?, ?, ?)`,
  ).run(
    challengeId,
    params.identifier,
    params.userId,
    params.purpose,
    otpHash,
    OTP_MAX_ATTEMPTS,
    latest ? latest.resend_count + 1 : 0,
    now,
    now + OTP_EXPIRY_MS,
    params.ipAddress,
    params.deviceId,
    new Date(now).toISOString(),
  );

  // Fire provider delivery if configured (never expose otpCode in response)
  await deliverOtpViaConfiguredProvider(params.identifier, params.identifierType, otpCode);

  return {
    ok: true,
    resendAvailableInSec: Math.ceil(OTP_RESEND_COOLDOWN_MS / 1000),
    challengeId,
  };
}

export function verifyOtpChallenge(
  db: DatabaseSync,
  params: {
    identifier: string;
    purpose: 'signup' | 'login' | 'verify';
    code: string;
    now?: number;
  },
): { ok: true; userId: string | null } | { ok: false; status: number; error: string } {
  const now = params.now ?? Date.now();
  const cleanCode = String(params.code ?? '').trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, status: 400, error: 'Enter a valid 6-digit verification code.' };
  }

  const challenge = db
    .prepare(
      `SELECT * FROM otp_challenges
       WHERE identifier = ? AND purpose = ? AND invalidated_at IS NULL
       ORDER BY last_sent_at DESC
       LIMIT 1`,
    )
    .get(params.identifier, params.purpose) as OtpChallengeRecord | undefined;

  if (!challenge) {
    return { ok: false, status: 400, error: 'Invalid or expired verification code.' };
  }

  if (now > challenge.expires_at) {
    db.prepare('UPDATE otp_challenges SET invalidated_at = ? WHERE id = ?').run(now, challenge.id);
    return { ok: false, status: 400, error: 'This verification code has expired. Please request a new code.' };
  }

  if (challenge.attempts >= challenge.max_attempts) {
    db.prepare('UPDATE otp_challenges SET invalidated_at = ? WHERE id = ?').run(now, challenge.id);
    return {
      ok: false,
      status: 429,
      error: 'Maximum verification attempts exceeded. Please request a new code.',
    };
  }

  const matched = verifyOtpHash(params.identifier, params.purpose, cleanCode, challenge.otp_hash);

  if (!matched) {
    const nextAttempts = challenge.attempts + 1;
    if (nextAttempts >= challenge.max_attempts) {
      db.prepare('UPDATE otp_challenges SET attempts = ?, invalidated_at = ? WHERE id = ?').run(
        nextAttempts,
        now,
        challenge.id,
      );
      return {
        ok: false,
        status: 429,
        error: 'Too many incorrect attempts. This code has been invalidated; request a new code.',
      };
    }
    db.prepare('UPDATE otp_challenges SET attempts = ? WHERE id = ?').run(nextAttempts, challenge.id);
    const remaining = challenge.max_attempts - nextAttempts;
    return {
      ok: false,
      status: 400,
      error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    };
  }

  // Success: immediately invalidate OTP and mark user verified if linked
  db.prepare('UPDATE otp_challenges SET invalidated_at = ? WHERE id = ?').run(now, challenge.id);
  if (challenge.user_id) {
    db.prepare('UPDATE users SET otp_verified = 1 WHERE id = ?').run(challenge.user_id);
  }

  return { ok: true, userId: challenge.user_id };
}
