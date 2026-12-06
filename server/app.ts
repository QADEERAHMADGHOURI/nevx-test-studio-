import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { DatabaseSync } from 'node:sqlite';
import {
  APPROVED_INSTITUTION_DOMAINS,
  BOOK_CONDITIONS,
  PAKISTAN_LOCATIONS,
} from '../src/lib/pakistanData';
import {
  detectImageMimeFromMagicBytes,
  isSafeImageUrl,
  matchApprovedDomain,
  normalizeIdentifier,
  sanitizeText,
  validateListingInput,
  validatePakistaniPhone,
  validatePasswordStrength,
} from '../src/lib/security';
import {
  createCaptchaChallenge,
  decryptBuffer,
  decryptText,
  encryptBuffer,
  encryptText,
  generateRandomToken,
  hashPassword,
  hashToken,
  verifyCaptchaChallenge,
  verifyPassword,
} from './crypto';
import {
  DATA_DIR,
  PRIVATE_ID_DIR,
  UPLOAD_DIR,
  ensureDataDirectories,
  hasAnyAdmin,
  writeAuditLog,
} from './db';
import { requestOtpChallenge, verifyOtpChallenge } from './otp-service';
import {
  type AuthenticatedRequest,
  attachSessionMiddleware,
  checkRateLimit,
  clearSessionCookies,
  csrfProtectionMiddleware,
  getClientIp,
  issueNewSession,
  requireAdmin,
  requireAuth,
  securityHeadersMiddleware,
  strictCorsMiddleware,
} from './security-middleware';
import { verifyFirebaseIdToken } from '../src/lib/firebase-admin';

const RESERVATION_EXPIRY_MS = 48 * 60 * 60 * 1000; // 48 hours
const ID_DOC_RETENTION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days max retention

function expireStaleReservations(db: DatabaseSync): void {
  const now = Date.now();
  const stale = db
    .prepare("SELECT id, listing_id FROM reservations WHERE status = 'pending' AND expires_at <= ?")
    .all(now) as Array<{ id: string; listing_id: string }>;

  for (const row of stale) {
    db.prepare("UPDATE reservations SET status = 'expired' WHERE id = ?").run(row.id);
    db.prepare("UPDATE listings SET status = 'active' WHERE id = ? AND status = 'reserved'").run(row.listing_id);
  }
}

function purgeExpiredVerificationDocs(db: DatabaseSync): void {
  const now = Date.now();
  const expired = db
    .prepare("SELECT id, doc_filename FROM verification_submissions WHERE retain_until <= ? AND doc_filename != ''")
    .all(now) as Array<{ id: string; doc_filename: string }>;
  for (const row of expired) {
    const resolved = path.resolve(PRIVATE_ID_DIR, row.doc_filename);
    if (resolved.startsWith(PRIVATE_ID_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    db.prepare("UPDATE verification_submissions SET doc_filename = '' WHERE id = ?").run(row.id);
  }
}

function isApprovedGroupMember(db: DatabaseSync, groupId: string, userId: string | undefined, role?: string): boolean {
  if (role === 'admin') return true;
  if (!userId) return false;
  const row = db
    .prepare("SELECT status FROM group_memberships WHERE group_id = ? AND user_id = ? AND status = 'approved'")
    .get(groupId, userId) as { status: string } | undefined;
  return Boolean(row);
}

function isGroupModerator(db: DatabaseSync, groupId: string, userId: string, userRole: string): boolean {
  if (userRole === 'admin') return true;
  const row = db
    .prepare(
      "SELECT role FROM group_memberships WHERE group_id = ? AND user_id = ? AND status = 'approved' AND role = 'moderator'",
    )
    .get(groupId, userId) as { role: string } | undefined;
  return Boolean(row);
}

export function createApp(db: DatabaseSync) {
  ensureDataDirectories();
  const app = express();

  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);
  app.use(strictCorsMiddleware);
  app.use(express.json({ limit: '8mb' }));
  app.use(attachSessionMiddleware(db));
  app.use(csrfProtectionMiddleware);

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Safe image serving from .data/uploads (outside public executable dirs)
  app.get('/api/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename ?? '');
    if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, filename);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    fs.createReadStream(resolved).pipe(res);
  });

  // Upload endpoint with magic-byte verification
  app.post('/api/uploads', requireAuth, (req: AuthenticatedRequest, res) => {
    const ip = getClientIp(req);
    const limit = checkRateLimit(db, `upload:${req.user!.id}:${ip}`, 20, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: `Upload limit reached. Try again in ${limit.retryAfterSec}s.` });
      return;
    }

    const { fileBase64, purpose } = req.body ?? {};
    if (typeof fileBase64 !== 'string' || !fileBase64.length) {
      res.status(400).json({ error: 'No image payload provided.' });
      return;
    }

    const stripped = fileBase64.includes(',') ? fileBase64.split(',')[1] ?? '' : fileBase64;
    let buffer: Buffer;
    try {
      buffer = Buffer.from(stripped, 'base64');
    } catch {
      res.status(400).json({ error: 'Invalid image encoding.' });
      return;
    }

    const maxBytes = purpose === 'id_doc' ? 5 * 1024 * 1024 : 2.5 * 1024 * 1024;
    if (buffer.length < 32 || buffer.length > maxBytes) {
      res.status(400).json({ error: `Image must be under ${purpose === 'id_doc' ? '5 MB' : '2.5 MB'}.` });
      return;
    }

    const magic = detectImageMimeFromMagicBytes(new Uint8Array(buffer));
    if (!magic.valid || !magic.ext || !magic.mime) {
      res.status(400).json({ error: 'Only valid JPG, PNG, and WebP images are permitted.' });
      return;
    }

    if (purpose === 'id_doc') {
      const docName = `id_${crypto.randomUUID()}.enc`;
      const encrypted = encryptBuffer(buffer);
      fs.writeFileSync(path.join(PRIVATE_ID_DIR, docName), encrypted);
      res.json({ docToken: docName, mime: magic.mime });
      return;
    }

    const fileName = `bk_${crypto.randomUUID()}.${magic.ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, fileName), buffer);
    res.json({ url: `/api/uploads/${fileName}` });
  });

  // Auth & Session Routes
  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    const adminExists = hasAnyAdmin(db);
    const bootPasscodeConfigured = Boolean(process.env.ADMIN_BOOT_PASSCODE && process.env.ADMIN_BOOT_PASSCODE.trim());
    res.json({
      user: req.user ?? null,
      csrfToken: req.csrfToken ?? null,
      adminClaimAvailable: !adminExists || bootPasscodeConfigured,
      adminExists,
      otpProviderConfigured: Boolean(
        (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) || process.env.RESEND_API_KEY,
      ),
    });
  });

  app.get('/api/auth/captcha', (_req, res) => {
    res.json(createCaptchaChallenge());
  });

  app.post('/api/auth/register', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(db, `reg:${ip}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Too many sign-up attempts. Try again in ${rate.retryAfterSec}s.` });
      return;
    }

    const { name, identifier, password, city, area, accountType } = req.body ?? {};
    const cleanName = sanitizeText(name, 80);
    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }

    const idInfo = normalizeIdentifier(identifier);
    if (!idInfo.valid || !idInfo.type) {
      res.status(400).json({ error: 'Enter a valid email address or Pakistani mobile number (03XXXXXXXXX).' });
      return;
    }

    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      res.status(400).json({ error: pwCheck.error });
      return;
    }

    const cleanCity = sanitizeText(city, 60) || 'Faisalabad';
    const cleanArea = sanitizeText(area, 80) || 'Peoples Colony';
    // Never trust client-supplied privileged roles (moderator/admin)
    const safeRole = accountType === 'teacher' ? 'teacher' : 'student';

    // Check duplicate without enumerating whether email/phone belongs to another user
    const existing =
      idInfo.type === 'email'
        ? db.prepare('SELECT id FROM users WHERE email = ?').get(idInfo.normalized)
        : db.prepare('SELECT id FROM users WHERE phone = ?').get(idInfo.normalized);

    if (existing) {
      // Prevent account enumeration: still send generic message
      res.status(200).json({
        ok: true,
        verificationRequired: true,
        message: 'If this number or email is valid, a 6-digit code has been sent.',
        resendAvailableInSec: 60,
      });
      return;
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);

    let verifiedStudent = 0;
    let verifiedTeacher = 0;
    let institution = '';
    let verificationMethod = '';

    if (idInfo.type === 'email') {
      const matched = matchApprovedDomain(idInfo.normalized);
      if (matched) {
        institution = matched.institutionName;
        verifiedStudent = 1;
        verificationMethod = 'edu_domain';
        if (safeRole === 'teacher') {
          verifiedTeacher = 1;
        }
      }
    }

    db.prepare(
      `INSERT INTO users
       (id, name, email, phone, password_hash, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    ).run(
      userId,
      cleanName,
      idInfo.type === 'email' ? idInfo.normalized : null,
      idInfo.type === 'phone' ? idInfo.normalized : null,
      passwordHash,
      safeRole,
      cleanCity,
      cleanArea,
      institution,
      verifiedStudent,
      verifiedTeacher,
      verificationMethod,
      new Date().toISOString(),
    );

    const deviceId = sanitizeText(req.headers['x-device-id'] ?? ip, 80) || ip;
    await requestOtpChallenge(db, {
      identifier: idInfo.normalized,
      identifierType: idInfo.type,
      userId,
      purpose: 'signup',
      ipAddress: ip,
      deviceId,
    });

    const { csrfToken } = issueNewSession(db, req, res, userId);
    const createdUser = db
      .prepare(
        `SELECT id, name, email, phone, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, is_banned
         FROM users WHERE id = ?`,
      )
      .get(userId);

    res.status(201).json({
      ok: true,
      verificationRequired: true,
      message: 'If this number or email is valid, a 6-digit code has been sent.',
      resendAvailableInSec: 60,
      user: createdUser,
      csrfToken,
    });
  });

  app.post('/api/auth/otp/request', async (req: AuthenticatedRequest, res) => {
    const ip = getClientIp(req);
    const { identifier, purpose } = req.body ?? {};
    const idInfo = normalizeIdentifier(identifier ?? req.user?.email ?? req.user?.phone);
    if (!idInfo.valid || !idInfo.type) {
      res.status(400).json({ error: 'Enter a valid email address or Pakistani mobile number.' });
      return;
    }

    const cleanPurpose = purpose === 'login' || purpose === 'verify' ? purpose : 'signup';
    const userRow =
      idInfo.type === 'email'
        ? (db.prepare('SELECT id FROM users WHERE email = ?').get(idInfo.normalized) as { id: string } | undefined)
        : (db.prepare('SELECT id FROM users WHERE phone = ?').get(idInfo.normalized) as { id: string } | undefined);

    const deviceId = sanitizeText(req.headers['x-device-id'] ?? ip, 80) || ip;
    const result = await requestOtpChallenge(db, {
      identifier: idInfo.normalized,
      identifierType: idInfo.type,
      userId: userRow?.id ?? req.user?.id ?? null,
      purpose: cleanPurpose,
      ipAddress: ip,
      deviceId,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error, retryAfterSec: result.retryAfterSec });
      return;
    }

    // NEVER return OTP code in response
    res.json({
      ok: true,
      message: 'If this number or email is valid, a 6-digit code has been sent.',
      resendAvailableInSec: result.resendAvailableInSec,
    });
  });

  app.post('/api/auth/otp/verify', (req: AuthenticatedRequest, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(db, `otpverify:${ip}`, 15, 10 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Too many verification attempts. Try again in ${rate.retryAfterSec}s.` });
      return;
    }

    const { identifier, purpose, code } = req.body ?? {};
    const idInfo = normalizeIdentifier(identifier ?? req.user?.email ?? req.user?.phone);
    if (!idInfo.valid) {
      res.status(400).json({ error: 'Invalid verification identifier.' });
      return;
    }

    const cleanPurpose = purpose === 'login' || purpose === 'verify' ? purpose : 'signup';
    const result = verifyOtpChallenge(db, {
      identifier: idInfo.normalized,
      purpose: cleanPurpose,
      code: String(code ?? ''),
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    const userId = result.userId ?? req.user?.id;
    let user = null;
    let csrfToken = req.csrfToken ?? null;
    if (userId) {
      if (!req.user) {
        csrfToken = issueNewSession(db, req, res, userId).csrfToken;
      }
      user = db
        .prepare(
          `SELECT id, name, email, phone, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, is_banned
           FROM users WHERE id = ?`,
        )
        .get(userId);
    }

    res.json({ ok: true, verified: true, user, csrfToken });
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(db, `login:${ip}`, 20, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Too many login attempts. Please wait ${rate.retryAfterSec}s.` });
      return;
    }

    const { identifier, password, captchaToken, captchaAnswer } = req.body ?? {};
    const idInfo = normalizeIdentifier(identifier);
    if (!idInfo.valid || typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Invalid credentials.' });
      return;
    }

    const userRow =
      idInfo.type === 'email'
        ? (db.prepare('SELECT * FROM users WHERE email = ?').get(idInfo.normalized) as any)
        : (db.prepare('SELECT * FROM users WHERE phone = ?').get(idInfo.normalized) as any);

    if (!userRow || userRow.password_hash === 'seeded_no_password_login') {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    if (userRow.is_banned) {
      res.status(403).json({ error: 'This account has been suspended by moderation.' });
      return;
    }

    if (userRow.locked_until && Date.now() < userRow.locked_until) {
      const wait = Math.ceil((userRow.locked_until - Date.now()) / 1000);
      res.status(429).json({ error: `Account temporarily locked due to failed attempts. Retry in ${wait}s.` });
      return;
    }

    // Require CAPTCHA after 3 failed attempts
    if (userRow.failed_login_count >= 3) {
      if (!captchaToken || !captchaAnswer || !verifyCaptchaChallenge(String(captchaToken), String(captchaAnswer))) {
        res.status(400).json({
          error: 'Please complete the security CAPTCHA check.',
          captchaRequired: true,
          captcha: createCaptchaChallenge(),
        });
        return;
      }
    }

    const validPw = verifyPassword(password, userRow.password_hash);
    if (!validPw) {
      const nextFails = (userRow.failed_login_count || 0) + 1;
      const lockedUntil = nextFails >= 8 ? Date.now() + 10 * 60 * 1000 : null;
      db.prepare('UPDATE users SET failed_login_count = ?, locked_until = ? WHERE id = ?').run(
        nextFails,
        lockedUntil,
        userRow.id,
      );
      const needsCaptcha = nextFails >= 3;
      res.status(401).json({
        error: 'Invalid credentials.',
        captchaRequired: needsCaptcha,
        captcha: needsCaptcha ? createCaptchaChallenge() : undefined,
      });
      return;
    }

    db.prepare('UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE id = ?').run(userRow.id);
    const { csrfToken } = issueNewSession(db, req, res, userRow.id);
    res.json({
      ok: true,
      csrfToken,
      user: {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        phone: userRow.phone,
        role: userRow.role,
        city: userRow.city,
        area: userRow.area,
        institution: userRow.institution,
        verified_student: userRow.verified_student,
        verified_teacher: userRow.verified_teacher,
        verification_method: userRow.verification_method,
        otp_verified: userRow.otp_verified,
        is_banned: userRow.is_banned,
      },
    });
  });

  app.post('/api/auth/firebase', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(db, `fb_auth:${ip}`, 20, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Too many sign-in attempts. Please wait ${rate.retryAfterSec}s.` });
      return;
    }

    const rawToken = req.body?.idToken;
    if (typeof rawToken !== 'string' || rawToken.trim().length < 20 || rawToken.length > 4096) {
      res.status(400).json({ error: 'Valid Firebase authentication token is required.' });
      return;
    }

    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(rawToken.trim());
    } catch {
      res.status(401).json({ error: 'Invalid or expired Google sign-in token.' });
      return;
    }

    const email = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';
    if (!email || decoded.email_verified !== true) {
      res.status(403).json({ error: 'A verified Google email address is required.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
    let userId: string;

    if (existing) {
      if (existing.is_banned) {
        res.status(403).json({ error: 'This account has been suspended by moderation.' });
        return;
      }
      userId = existing.id;
      const matched = matchApprovedDomain(email);
      if (matched && !existing.verified_student) {
        db.prepare(
          "UPDATE users SET otp_verified = 1, institution = ?, verified_student = 1, verification_method = 'edu_domain' WHERE id = ?",
        ).run(matched.institutionName, userId);
      } else if (!existing.otp_verified) {
        db.prepare('UPDATE users SET otp_verified = 1 WHERE id = ?').run(userId);
      }
    } else {
      userId = `usr_${crypto.randomUUID()}`;
      const cleanName = sanitizeText(decoded.name || email.split('@')[0] || 'Student', 80) || 'Student';
      const matched = matchApprovedDomain(email);
      const institution = matched ? matched.institutionName : '';
      const verifiedStudent = matched ? 1 : 0;
      const verificationMethod = matched ? 'edu_domain' : 'firebase_google';
      const defaultCity = matched ? matched.city : 'Faisalabad';
      const defaultArea = defaultCity === 'Lahore' ? 'Gulberg III' : defaultCity === 'Islamabad' ? 'F-8' : 'Peoples Colony';

      db.prepare(
        `INSERT INTO users
         (id, name, email, phone, password_hash, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, created_at)
         VALUES (?, ?, ?, NULL, 'firebase_google_auth', 'student', ?, ?, ?, ?, 0, ?, 1, ?)`,
      ).run(
        userId,
        cleanName,
        email,
        defaultCity,
        defaultArea,
        institution,
        verifiedStudent,
        verificationMethod,
        new Date().toISOString(),
      );
    }

    const { csrfToken } = issueNewSession(db, req, res, userId);
    const user = db
      .prepare(
        `SELECT id, name, email, phone, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, is_banned
         FROM users WHERE id = ?`,
      )
      .get(userId);

    res.json({ ok: true, csrfToken, user });
  });

  app.post('/api/auth/logout', (req: AuthenticatedRequest, res) => {
    const rawCookie = req.headers.cookie ?? '';
    const match = rawCookie.match(/(?:^|;\s*)nevx_session=([^;]+)/);
    if (match?.[1]) {
      try {
        const rawToken = decodeURIComponent(match[1]);
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
      } catch {
        // ignore
      }
    }
    clearSessionCookies(req, res);
    res.json({ ok: true });
  });

  app.post('/api/auth/password-reset/request', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(db, `pwreset:${ip}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Too many reset requests. Try again in ${rate.retryAfterSec}s.` });
      return;
    }

    const { identifier } = req.body ?? {};
    const idInfo = normalizeIdentifier(identifier);
    if (idInfo.valid && idInfo.type) {
      const user =
        idInfo.type === 'email'
          ? (db.prepare('SELECT id, email FROM users WHERE email = ?').get(idInfo.normalized) as any)
          : (db.prepare('SELECT id, email FROM users WHERE phone = ?').get(idInfo.normalized) as any);

      if (user && user.password_hash !== 'seeded_no_password_login') {
        const rawToken = generateRandomToken(32);
        const tokenHash = hashToken(rawToken);
        const resetId = `rst_${crypto.randomUUID()}`;
        const expiresAt = Date.now() + 15 * 60 * 1000;
        db.prepare(
          'INSERT INTO password_resets (id, user_id, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)',
        ).run(resetId, user.id, tokenHash, expiresAt, new Date().toISOString());

        if (user.email && process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
          const baseUrl = process.env.APP_URL || 'http://localhost:3000';
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: process.env.EMAIL_FROM,
              to: [user.email],
              subject: 'Nevx Store Password Reset',
              text: `Use this one-time reset token within 15 minutes: ${rawToken}\nOr visit ${baseUrl}?resetToken=${rawToken}`,
            }),
          }).catch(() => undefined);
        }
      }
    }

    // Generic response prevents account enumeration; NEVER return reset token
    res.json({
      ok: true,
      message: 'If an account matches that contact, a password reset instruction has been sent.',
    });
  });

  app.post('/api/auth/password-reset/confirm', (req, res) => {
    const { token, newPassword } = req.body ?? {};
    if (typeof token !== 'string' || token.length < 32) {
      res.status(400).json({ error: 'Invalid or expired reset token.' });
      return;
    }
    const pwCheck = validatePasswordStrength(newPassword);
    if (!pwCheck.valid) {
      res.status(400).json({ error: pwCheck.error });
      return;
    }

    const tokenHash = hashToken(token);
    const now = Date.now();
    const row = db
      .prepare('SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?')
      .get(tokenHash, now) as { id: string; user_id: string } | undefined;

    if (!row) {
      res.status(400).json({ error: 'Invalid or expired reset token.' });
      return;
    }

    const newHash = hashPassword(newPassword);
    db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').run(now, row.id);
    db.prepare('UPDATE users SET password_hash = ?, failed_login_count = 0, locked_until = NULL WHERE id = ?').run(
      newHash,
      row.user_id,
    );
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);

    res.json({ ok: true, message: 'Password updated. Please sign in with your new password.' });
  });

  // First-run Admin Setup / Claim route (locks once claimed unless ADMIN_BOOT_PASSCODE env var is verified)
  app.post('/api/auth/admin-claim', (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(db, `adminclaim:${ip}`, 8, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Too many requests. Try again in ${rate.retryAfterSec}s.` });
      return;
    }

    const { name, email, password, bootPasscode } = req.body ?? {};
    const configuredBoot = process.env.ADMIN_BOOT_PASSCODE?.trim();
    const adminExists = hasAnyAdmin(db);

    if (configuredBoot) {
      if (typeof bootPasscode !== 'string' || bootPasscode !== configuredBoot) {
        res.status(403).json({ error: 'Invalid administrator setup passcode.' });
        return;
      }
    } else if (adminExists) {
      res.status(403).json({ error: 'Platform administrator account has already been claimed.' });
      return;
    }

    const cleanName = sanitizeText(name, 80) || 'Platform Admin';
    const idInfo = normalizeIdentifier(email);
    if (!idInfo.valid || idInfo.type !== 'email') {
      res.status(400).json({ error: 'Provide a valid administrator email address.' });
      return;
    }
    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      res.status(400).json({ error: pwCheck.error });
      return;
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(idInfo.normalized) as
      | { id: string }
      | undefined;

    const adminId = existingUser?.id ?? `usr_admin_${crypto.randomUUID()}`;
    const pwHash = hashPassword(password);
    if (existingUser) {
      db.prepare(
        "UPDATE users SET name = ?, password_hash = ?, role = 'admin', verified_student = 1, otp_verified = 1 WHERE id = ?",
      ).run(cleanName, pwHash, adminId);
    } else {
      db.prepare(
        `INSERT INTO users
         (id, name, email, phone, password_hash, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, created_at)
         VALUES (?, ?, ?, NULL, ?, 'admin', 'Islamabad', 'F-8', 'Nevx Store Administration', 1, 0, 'admin_claim', 1, ?)`,
      ).run(adminId, cleanName, idInfo.normalized, pwHash, new Date().toISOString());
    }

    writeAuditLog(db, adminId, 'admin_claimed', 'user', adminId, 'Platform administrator account initialized');
    const { csrfToken } = issueNewSession(db, req, res, adminId);
    const adminUser = db
      .prepare(
        'SELECT id, name, email, phone, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, is_banned FROM users WHERE id = ?',
      )
      .get(adminId);

    res.status(201).json({ ok: true, user: adminUser, csrfToken });
  });

  // Listings API
  app.get('/api/listings', (req: AuthenticatedRequest, res) => {
    expireStaleReservations(db);

    const q = sanitizeText(req.query.q ?? '', 100).toLowerCase();
    const category = sanitizeText(req.query.category ?? '', 60);
    const condition = sanitizeText(req.query.condition ?? '', 40);
    const listingType = sanitizeText(req.query.listingType ?? '', 40);
    const province = sanitizeText(req.query.province ?? '', 60);
    const city = sanitizeText(req.query.city ?? '', 60);
    const area = sanitizeText(req.query.area ?? '', 60);
    const campusGroupId = sanitizeText(req.query.campusGroupId ?? '', 64);
    const freeOnly = req.query.freeOnly === '1' || req.query.freeOnly === 'true';
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : null;
    const sort = String(req.query.sort ?? 'latest');
    const limit = Math.min(Math.max(Number(req.query.limit ?? 48) || 48, 1), 100);
    const offset = Math.max(Number(req.query.offset ?? 0) || 0, 0);

    // If querying a specific private group, enforce membership server-side
    if (campusGroupId) {
      const grp = db.prepare('SELECT id, is_private, approval_status FROM campus_groups WHERE id = ?').get(campusGroupId) as
        | { id: string; is_private: number; approval_status: string }
        | undefined;
      if (!grp || (grp.approval_status !== 'approved' && req.user?.role !== 'admin')) {
        res.status(404).json({ error: 'Campus Group not found.' });
        return;
      }
      if (grp.is_private && !isApprovedGroupMember(db, grp.id, req.user?.id, req.user?.role)) {
        res.status(403).json({ error: 'Verified membership in this private Campus Group is required.' });
        return;
      }
    }

    let sql = `
      SELECT l.id, l.seller_id, l.title, l.author, l.category, l.description, l.price_pkr,
             l.condition, l.listing_type, l.visibility, l.campus_group_id, l.province, l.city, l.area,
             l.photos_json, l.status, l.created_at, l.updated_at,
             u.name as seller_name, u.verified_student as seller_verified_student,
             u.verified_teacher as seller_verified_teacher, u.institution as seller_institution,
             g.name as group_name, g.institution_name as group_institution
      FROM listings l
      JOIN users u ON u.id = l.seller_id
      LEFT JOIN campus_groups g ON g.id = l.campus_group_id
      WHERE l.status IN ('active', 'reserved')
        AND u.is_banned = 0
    `;
    const params: any[] = [];

    if (req.user) {
      sql += ` AND l.seller_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?)`;
      params.push(req.user.id);
    }

    if (campusGroupId) {
      sql += ` AND l.campus_group_id = ?`;
      params.push(campusGroupId);
    } else if (!req.user || req.user.role !== 'admin') {
      if (req.user) {
        sql += ` AND (l.visibility = 'public' OR l.campus_group_id IN (SELECT group_id FROM group_memberships WHERE user_id = ? AND status = 'approved'))`;
        params.push(req.user.id);
      } else {
        sql += ` AND l.visibility = 'public'`;
      }
    }

    if (q) {
      sql += ` AND (LOWER(l.title) LIKE ? OR LOWER(l.author) LIKE ? OR LOWER(l.description) LIKE ? OR LOWER(l.category) LIKE ? OR LOWER(l.city) LIKE ? OR LOWER(COALESCE(g.name, '')) LIKE ? OR LOWER(COALESCE(u.institution, '')) LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, like, like, like, like, like);
    }
    if (category) {
      sql += ` AND l.category = ?`;
      params.push(category);
    }
    if (condition) {
      sql += ` AND l.condition = ?`;
      params.push(condition);
    }
    if (listingType) {
      sql += ` AND l.listing_type = ?`;
      params.push(listingType);
    }
    if (freeOnly) {
      sql += ` AND (l.listing_type = 'Free/Donate' OR l.price_pkr = 0)`;
    }
    if (province) {
      sql += ` AND l.province = ?`;
      params.push(province);
    }
    if (city) {
      sql += ` AND l.city = ?`;
      params.push(city);
    }
    if (area) {
      sql += ` AND l.area = ?`;
      params.push(area);
    }
    if (minPrice !== null && Number.isFinite(minPrice)) {
      sql += ` AND l.price_pkr >= ?`;
      params.push(minPrice);
    }
    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      sql += ` AND l.price_pkr <= ?`;
      params.push(maxPrice);
    }

    if (sort === 'price_asc') {
      sql += ` ORDER BY l.price_pkr ASC, l.created_at DESC`;
    } else if (sort === 'price_desc') {
      sql += ` ORDER BY l.price_pkr DESC, l.created_at DESC`;
    } else {
      sql += ` ORDER BY l.created_at DESC`;
    }

    sql += ` LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const rows = db.prepare(sql).all(...params) as any[];
    const savedSet = new Set<string>();
    if (req.user) {
      const savedRows = db.prepare('SELECT listing_id FROM saved_listings WHERE user_id = ?').all(req.user.id) as Array<{
        listing_id: string;
      }>;
      for (const s of savedRows) savedSet.add(s.listing_id);
    }

    const items = rows.map((r) => ({
      id: r.id,
      sellerId: r.seller_id,
      title: r.title,
      author: r.author,
      category: r.category,
      description: r.description,
      pricePkr: r.price_pkr,
      condition: r.condition,
      listingType: r.listing_type,
      visibility: r.visibility,
      campusGroupId: r.campus_group_id,
      groupName: r.group_name,
      groupInstitution: r.group_institution,
      province: r.province,
      city: r.city,
      area: r.area,
      photos: JSON.parse(r.photos_json || '[]'),
      status: r.status,
      createdAt: r.created_at,
      sellerName: r.seller_name,
      sellerVerifiedStudent: Boolean(r.seller_verified_student),
      sellerVerifiedTeacher: Boolean(r.seller_verified_teacher),
      sellerInstitution: r.seller_institution,
      isSaved: savedSet.has(r.id),
      // seller_phone_encrypted intentionally omitted
    }));

    res.json({ listings: items });
  });

  app.get('/api/listings/:id', (req: AuthenticatedRequest, res) => {
    expireStaleReservations(db);
    const id = sanitizeText(req.params.id, 64);

    const r = db
      .prepare(
        `SELECT l.id, l.seller_id, l.title, l.author, l.category, l.description, l.price_pkr,
                l.condition, l.listing_type, l.visibility, l.campus_group_id, l.province, l.city, l.area,
                l.photos_json, l.status, l.created_at, l.updated_at,
                u.name as seller_name, u.verified_student as seller_verified_student,
                u.verified_teacher as seller_verified_teacher, u.institution as seller_institution,
                u.city as seller_city, u.area as seller_area,
                g.name as group_name, g.institution_name as group_institution, g.is_private as group_is_private
         FROM listings l
         JOIN users u ON u.id = l.seller_id
         LEFT JOIN campus_groups g ON g.id = l.campus_group_id
         WHERE l.id = ? AND l.status != 'deleted'`,
      )
      .get(id) as any;

    if (!r) {
      res.status(404).json({ error: 'Book listing not found.' });
      return;
    }

    if (r.visibility === 'group' && r.campus_group_id) {
      if (!isApprovedGroupMember(db, r.campus_group_id, req.user?.id, req.user?.role)) {
        res.status(403).json({ error: 'This listing is restricted to verified members of its Campus Group.' });
        return;
      }
    }

    const isSaved = req.user
      ? Boolean(
          db.prepare('SELECT 1 FROM saved_listings WHERE user_id = ? AND listing_id = ?').get(req.user.id, id),
        )
      : false;

    const activeReservation = db
      .prepare("SELECT id, buyer_id, status, expires_at FROM reservations WHERE listing_id = ? AND status IN ('pending', 'approved')")
      .get(id) as { id: string; buyer_id: string; status: string; expires_at: number } | undefined;

    const relatedRows = db
      .prepare(
        `SELECT l.id, l.title, l.author, l.category, l.price_pkr, l.condition, l.listing_type,
                l.city, l.area, l.photos_json, l.created_at, u.name as seller_name
         FROM listings l
         JOIN users u ON u.id = l.seller_id
         WHERE l.id != ? AND l.status = 'active' AND l.visibility = 'public' AND (l.category = ? OR l.city = ?)
         ORDER BY l.created_at DESC
         LIMIT 4`,
      )
      .all(id, r.category, r.city) as any[];

    res.json({
      listing: {
        id: r.id,
        sellerId: r.seller_id,
        title: r.title,
        author: r.author,
        category: r.category,
        description: r.description,
        pricePkr: r.price_pkr,
        condition: r.condition,
        listingType: r.listing_type,
        visibility: r.visibility,
        campusGroupId: r.campus_group_id,
        groupName: r.group_name,
        groupInstitution: r.group_institution,
        province: r.province,
        city: r.city,
        area: r.area,
        photos: JSON.parse(r.photos_json || '[]'),
        status: r.status,
        createdAt: r.created_at,
        sellerName: r.seller_name,
        sellerVerifiedStudent: Boolean(r.seller_verified_student),
        sellerVerifiedTeacher: Boolean(r.seller_verified_teacher),
        sellerInstitution: r.seller_institution,
        sellerCity: r.seller_city,
        sellerArea: r.seller_area,
        isSaved,
        activeReservation: activeReservation
          ? {
              status: activeReservation.status,
              isMine: req.user?.id === activeReservation.buyer_id,
              expiresAt: activeReservation.expires_at,
            }
          : null,
        // Never include seller phone number in initial detail response
      },
      related: relatedRows.map((rel) => ({
        id: rel.id,
        title: rel.title,
        author: rel.author,
        category: rel.category,
        pricePkr: rel.price_pkr,
        condition: rel.condition,
        listingType: rel.listing_type,
        city: rel.city,
        area: rel.area,
        photos: JSON.parse(rel.photos_json || '[]'),
        createdAt: rel.created_at,
        sellerName: rel.seller_name,
      })),
    });
  });

  app.post('/api/listings', requireAuth, (req: AuthenticatedRequest, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(db, `post_listing:${req.user!.id}:${ip}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Listing creation limit reached. Wait ${rate.retryAfterSec}s.` });
      return;
    }

    const validation = validateListingInput(req.body ?? {});
    if (!validation.ok) {
      res.status(400).json({ error: 'Please fix the highlighted fields.', fieldErrors: validation.errors });
      return;
    }

    const data = validation.data;
    if (data.campusGroupId) {
      const grp = db.prepare('SELECT id, is_private, approval_status FROM campus_groups WHERE id = ?').get(data.campusGroupId) as
        | { id: string; is_private: number; approval_status: string }
        | undefined;
      if (!grp || (grp.approval_status !== 'approved' && req.user!.role !== 'admin')) {
        res.status(404).json({ error: 'Selected Campus Group does not exist or is not approved yet.' });
        return;
      }
      if (data.visibility === 'group' && !isApprovedGroupMember(db, grp.id, req.user!.id, req.user!.role)) {
        res.status(403).json({ error: 'You must be an approved member of this Campus Group to post group-only books.' });
        return;
      }
    }

    const id = `lst_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const encryptedPhone = encryptText(data.phone);

    db.prepare(
      `INSERT INTO listings
       (id, seller_id, title, author, category, description, price_pkr, condition, listing_type, visibility, campus_group_id, province, city, area, seller_phone_encrypted, photos_json, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`,
    ).run(
      id,
      req.user!.id,
      data.title,
      data.author,
      data.category,
      data.description,
      data.pricePkr,
      data.condition,
      data.listingType,
      data.visibility,
      data.campusGroupId,
      data.province,
      data.city,
      data.area,
      encryptedPhone,
      JSON.stringify(data.photos),
      now,
      now,
    );

    res.status(201).json({ ok: true, id });
  });

  app.patch('/api/listings/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const existing = db.prepare('SELECT * FROM listings WHERE id = ? AND status != ?').get(id, 'deleted') as any;
    if (!existing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }

    if (existing.seller_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only modify your own listings.' });
      return;
    }

    const allowedStatuses = new Set(['active', 'sold', 'given', 'exchanged', 'paused', 'deleted']);
    const nextStatus = req.body?.status ? String(req.body.status) : existing.status;
    if (!allowedStatuses.has(nextStatus)) {
      res.status(400).json({ error: 'Invalid listing status.' });
      return;
    }

    const nextTitle = req.body?.title !== undefined ? sanitizeText(req.body.title, 120) : existing.title;
    const nextDesc = req.body?.description !== undefined ? sanitizeText(req.body.description, 1500) : existing.description;
    let nextPrice = existing.price_pkr;
    if (existing.listing_type === 'Free/Donate') {
      nextPrice = 0;
    } else if (req.body?.pricePkr !== undefined) {
      const parsed = Number(req.body.pricePkr);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 200000) {
        res.status(400).json({ error: 'Invalid price value.' });
        return;
      }
      nextPrice = Math.round(parsed);
    }

    db.prepare('UPDATE listings SET title = ?, description = ?, price_pkr = ?, status = ?, updated_at = ? WHERE id = ?').run(
      nextTitle,
      nextDesc,
      nextPrice,
      nextStatus,
      new Date().toISOString(),
      id,
    );

    if (req.user!.role === 'admin' && existing.seller_id !== req.user!.id) {
      writeAuditLog(db, req.user!.id, 'admin_listing_update', 'listing', id, `Admin changed listing status to ${nextStatus}`);
    }

    res.json({ ok: true, status: nextStatus });
  });

  app.delete('/api/listings/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const existing = db.prepare('SELECT id, seller_id, title FROM listings WHERE id = ?').get(id) as
      | { id: string; seller_id: string; title: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }

    if (existing.seller_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only delete your own listings.' });
      return;
    }

    db.prepare("UPDATE listings SET status = 'deleted', updated_at = ? WHERE id = ?").run(new Date().toISOString(), id);
    if (req.user!.role === 'admin' && existing.seller_id !== req.user!.id) {
      writeAuditLog(db, req.user!.id, 'listing_deleted', 'listing', id, `Admin removed listing "${existing.title}"`);
    }
    res.json({ ok: true });
  });

  // Protected Contact Seller action (only reveals phone number after auth + rate limit + logging)
  app.post('/api/listings/:id/contact', requireAuth, (req: AuthenticatedRequest, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(db, `contact:${req.user!.id}:${ip}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Contact reveal rate limit reached. Wait ${rate.retryAfterSec}s.` });
      return;
    }

    const id = sanitizeText(req.params.id, 64);
    const row = db
      .prepare("SELECT id, seller_id, visibility, campus_group_id, seller_phone_encrypted FROM listings WHERE id = ? AND status != 'deleted'")
      .get(id) as any;

    if (!row) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }

    if (row.visibility === 'group' && row.campus_group_id) {
      if (!isApprovedGroupMember(db, row.campus_group_id, req.user!.id, req.user!.role)) {
        res.status(403).json({ error: 'Join and verify membership in this Campus Group first.' });
        return;
      }
    }

    const isBlocked = db
      .prepare(
        'SELECT 1 FROM blocked_users WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)',
      )
      .get(row.seller_id, req.user!.id, req.user!.id, row.seller_id);
    if (isBlocked) {
      res.status(403).json({ error: 'Contact unavailable due to user block settings.' });
      return;
    }

    const phone = decryptText(row.seller_phone_encrypted);
    db.prepare('INSERT INTO contact_logs (id, listing_id, viewer_id, ip_address, created_at) VALUES (?, ?, ?, ?, ?)').run(
      `cnt_${crypto.randomUUID()}`,
      id,
      req.user!.id,
      ip,
      new Date().toISOString(),
    );

    res.json({
      ok: true,
      phone,
      safetyNotice: 'Meet in a public place. Never share OTP, password, bank PIN, or unnecessary personal information.',
    });
  });

  app.post('/api/listings/:id/save', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const exists = db.prepare("SELECT id FROM listings WHERE id = ? AND status != 'deleted'").get(id);
    if (!exists) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }

    const saved = db.prepare('SELECT 1 FROM saved_listings WHERE user_id = ? AND listing_id = ?').get(req.user!.id, id);
    if (saved) {
      db.prepare('DELETE FROM saved_listings WHERE user_id = ? AND listing_id = ?').run(req.user!.id, id);
      res.json({ ok: true, saved: false });
    } else {
      db.prepare('INSERT INTO saved_listings (user_id, listing_id, created_at) VALUES (?, ?, ?)').run(
        req.user!.id,
        id,
        new Date().toISOString(),
      );
      res.json({ ok: true, saved: true });
    }
  });

  // Free Book Reservations
  app.post('/api/listings/:id/reserve', requireAuth, (req: AuthenticatedRequest, res) => {
    expireStaleReservations(db);
    const rate = checkRateLimit(db, `reserve:${req.user!.id}`, 8, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Reservation rate limit reached. Try again in ${rate.retryAfterSec}s.` });
      return;
    }

    const id = sanitizeText(req.params.id, 64);
    const listing = db.prepare("SELECT * FROM listings WHERE id = ? AND status != 'deleted'").get(id) as any;
    if (!listing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    if (listing.listing_type !== 'Free/Donate' && listing.price_pkr !== 0) {
      res.status(400).json({ error: 'Only Free/Donate books can be reserved.' });
      return;
    }
    if (listing.seller_id === req.user!.id) {
      res.status(400).json({ error: 'You cannot reserve your own donated book.' });
      return;
    }
    if (listing.visibility === 'group' && listing.campus_group_id) {
      if (!isApprovedGroupMember(db, listing.campus_group_id, req.user!.id, req.user!.role)) {
        res.status(403).json({ error: 'Verify membership in this Campus Group to reserve this book.' });
        return;
      }
    }

    const active = db
      .prepare("SELECT id FROM reservations WHERE listing_id = ? AND status IN ('pending', 'approved')")
      .get(id);
    if (active) {
      res.status(409).json({ error: 'Only one active reservation is allowed per free book.' });
      return;
    }

    const meetupSpot = sanitizeText(req.body?.meetupSpot || 'Main Campus Library Gate', 120);
    const note = sanitizeText(req.body?.note || '', 300);
    const resId = `rsv_${crypto.randomUUID()}`;
    const expiresAt = Date.now() + RESERVATION_EXPIRY_MS;

    db.prepare(
      `INSERT INTO reservations (id, listing_id, buyer_id, seller_id, meetup_spot, note, status, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    ).run(resId, id, req.user!.id, listing.seller_id, meetupSpot, note, expiresAt, new Date().toISOString());

    db.prepare("UPDATE listings SET status = 'reserved', updated_at = ? WHERE id = ?").run(new Date().toISOString(), id);

    res.status(201).json({ ok: true, id: resId, expiresAt });
  });

  app.get('/api/reservations', requireAuth, (req: AuthenticatedRequest, res) => {
    expireStaleReservations(db);
    const rows = db
      .prepare(
        `SELECT r.*, l.title as listing_title, l.city as listing_city, l.area as listing_area,
                b.name as buyer_name, s.name as seller_name
         FROM reservations r
         JOIN listings l ON l.id = r.listing_id
         JOIN users b ON b.id = r.buyer_id
         JOIN users s ON s.id = r.seller_id
         WHERE r.buyer_id = ? OR r.seller_id = ?
         ORDER BY r.created_at DESC`,
      )
      .all(req.user!.id, req.user!.id) as any[];

    res.json({ reservations: rows });
  });

  app.patch('/api/reservations/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    expireStaleReservations(db);
    const id = sanitizeText(req.params.id, 64);
    const action = String(req.body?.action ?? '');
    const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as any;
    if (!row) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    const isSeller = row.seller_id === req.user!.id;
    const isBuyer = row.buyer_id === req.user!.id;
    if (!isSeller && !isBuyer && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You cannot modify this reservation.' });
      return;
    }

    if (action === 'cancel' && isBuyer) {
      db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").run(id);
      db.prepare("UPDATE listings SET status = 'active' WHERE id = ? AND status = 'reserved'").run(row.listing_id);
      res.json({ ok: true, status: 'cancelled' });
      return;
    }

    if (isSeller || req.user!.role === 'admin') {
      if (action === 'approve') {
        db.prepare("UPDATE reservations SET status = 'approved' WHERE id = ?").run(id);
        res.json({ ok: true, status: 'approved' });
        return;
      }
      if (action === 'decline') {
        db.prepare("UPDATE reservations SET status = 'declined' WHERE id = ?").run(id);
        db.prepare("UPDATE listings SET status = 'active' WHERE id = ? AND status = 'reserved'").run(row.listing_id);
        res.json({ ok: true, status: 'declined' });
        return;
      }
      if (action === 'given') {
        db.prepare("UPDATE reservations SET status = 'given' WHERE id = ?").run(id);
        db.prepare("UPDATE listings SET status = 'given', updated_at = ? WHERE id = ?").run(
          new Date().toISOString(),
          row.listing_id,
        );
        res.json({ ok: true, status: 'given' });
        return;
      }
    }

    res.status(400).json({ error: 'Invalid reservation action.' });
  });

  // Campus Groups
  app.get('/api/groups', (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT g.*,
                (SELECT COUNT(*) FROM group_memberships m WHERE m.group_id = g.id AND m.status = 'approved') as member_count,
                (SELECT COUNT(*) FROM listings l WHERE l.campus_group_id = g.id AND l.status = 'active') as listing_count
         FROM campus_groups g
         WHERE g.approval_status = 'approved' OR g.creator_id = ? OR ? = 'admin'
         ORDER BY member_count DESC, g.created_at DESC`,
      )
      .all(req.user?.id ?? '', req.user?.role ?? '') as any[];

    const myMemberships = new Map<string, { status: string; role: string }>();
    if (req.user) {
      const mRows = db
        .prepare('SELECT group_id, status, role FROM group_memberships WHERE user_id = ?')
        .all(req.user.id) as Array<{ group_id: string; status: string; role: string }>;
      for (const m of mRows) {
        myMemberships.set(m.group_id, { status: m.status, role: m.role });
      }
    }

    res.json({
      groups: rows.map((g) => ({
        id: g.id,
        name: g.name,
        slug: g.slug,
        institutionName: g.institution_name,
        approvedDomain: g.approved_domain,
        city: g.city,
        province: g.province,
        description: g.description,
        bannerUrl: g.banner_url,
        isPrivate: Boolean(g.is_private),
        approvalStatus: g.approval_status,
        memberCount: g.member_count,
        listingCount: g.listing_count,
        myMembership: myMemberships.get(g.id) ?? null,
      })),
    });
  });

  app.post('/api/groups', requireAuth, (req: AuthenticatedRequest, res) => {
    const rate = checkRateLimit(db, `create_grp:${req.user!.id}`, 4, 60 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Group creation limit reached. Try again later.` });
      return;
    }

    const name = sanitizeText(req.body?.name, 80);
    const institutionName = sanitizeText(req.body?.institutionName, 120);
    const city = sanitizeText(req.body?.city, 60);
    const province = sanitizeText(req.body?.province, 60);
    const description = sanitizeText(req.body?.description, 600);
    const isPrivate = req.body?.isPrivate ? 1 : 0;

    if (name.length < 4 || institutionName.length < 4 || description.length < 15) {
      res.status(400).json({ error: 'Provide group name, institution name, and a clear description (min 15 chars).' });
      return;
    }

    const domainMatch = APPROVED_INSTITUTION_DOMAINS.find(
      (d) =>
        d.institutionName.toLowerCase() === institutionName.toLowerCase() ||
        institutionName.toLowerCase().includes(d.domain.split('.')[0]!),
    );

    const id = `grp_${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${id.slice(-4)}`;
    const bannerUrl = isSafeImageUrl(req.body?.bannerUrl)
      ? req.body.bannerUrl
      : '/src/assets/images/campus_gcuf_banner_1796541511265.jpg';

    // New Campus Groups always require platform-admin approval before becoming public
    db.prepare(
      `INSERT INTO campus_groups
       (id, name, slug, institution_name, approved_domain, city, province, description, banner_url, is_private, approval_status, creator_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    ).run(
      id,
      name,
      slug,
      institutionName,
      domainMatch?.domain ?? '',
      city || 'Faisalabad',
      province || 'Punjab',
      description,
      bannerUrl,
      isPrivate,
      req.user!.id,
      new Date().toISOString(),
    );

    db.prepare(
      "INSERT INTO group_memberships (id, group_id, user_id, role, status, created_at) VALUES (?, ?, ?, 'moderator', 'approved', ?)",
    ).run(`mem_${crypto.randomUUID()}`, id, req.user!.id, new Date().toISOString());

    res.status(201).json({
      ok: true,
      id,
      approvalStatus: 'pending',
      message: 'Campus Group submitted for platform admin approval.',
    });
  });

  app.get('/api/groups/:id', (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const grp = db.prepare('SELECT * FROM campus_groups WHERE id = ?').get(id) as any;
    if (!grp) {
      res.status(404).json({ error: 'Campus Group not found.' });
      return;
    }

    if (grp.approval_status !== 'approved' && grp.creator_id !== req.user?.id && req.user?.role !== 'admin') {
      res.status(403).json({ error: 'This Campus Group is awaiting platform admin approval.' });
      return;
    }

    const membership = req.user
      ? (db
          .prepare('SELECT status, role FROM group_memberships WHERE group_id = ? AND user_id = ?')
          .get(id, req.user.id) as { status: string; role: string } | undefined)
      : undefined;

    const isMember = membership?.status === 'approved' || req.user?.role === 'admin';

    if (grp.is_private && !isMember) {
      res.status(403).json({
        error: 'Private Campus Group: verify your official institution email or upload your Student/Teacher ID to access.',
        requiresVerification: true,
        groupPreview: {
          id: grp.id,
          name: grp.name,
          institutionName: grp.institution_name,
          approvedDomain: grp.approved_domain,
          city: grp.city,
          isPrivate: true,
        },
      });
      return;
    }

    const listings = db
      .prepare(
        `SELECT l.id, l.seller_id, l.title, l.author, l.category, l.description, l.price_pkr,
                l.condition, l.listing_type, l.visibility, l.campus_group_id, l.province, l.city, l.area,
                l.photos_json, l.status, l.created_at,
                u.name as seller_name, u.verified_student as seller_verified_student, u.verified_teacher as seller_verified_teacher
         FROM listings l
         JOIN users u ON u.id = l.seller_id
         WHERE l.campus_group_id = ? AND l.status IN ('active', 'reserved')
         ORDER BY l.created_at DESC`,
      )
      .all(id) as any[];

    const requests = db
      .prepare(
        `SELECT r.*, u.name as requester_name
         FROM book_requests r
         JOIN users u ON u.id = r.requester_id
         WHERE r.campus_group_id = ?
         ORDER BY r.created_at DESC`,
      )
      .all(id) as any[];

    const members = isMember
      ? (db
          .prepare(
            `SELECT m.user_id, m.role, m.status, u.name, u.verified_student, u.verified_teacher, u.institution
             FROM group_memberships m
             JOIN users u ON u.id = m.user_id
             WHERE m.group_id = ? AND (m.status = 'approved' OR ? = 1)
             ORDER BY m.role DESC, u.name ASC`,
          )
          .all(id, membership?.role === 'moderator' || req.user?.role === 'admin' ? 1 : 0) as any[])
      : [];

    res.json({
      group: {
        id: grp.id,
        name: grp.name,
        slug: grp.slug,
        institutionName: grp.institution_name,
        approvedDomain: grp.approved_domain,
        city: grp.city,
        province: grp.province,
        description: grp.description,
        bannerUrl: grp.banner_url,
        isPrivate: Boolean(grp.is_private),
        approvalStatus: grp.approval_status,
        myMembership: membership ?? null,
      },
      listings: listings.map((r) => ({
        id: r.id,
        sellerId: r.seller_id,
        title: r.title,
        author: r.author,
        category: r.category,
        description: r.description,
        pricePkr: r.price_pkr,
        condition: r.condition,
        listingType: r.listing_type,
        visibility: r.visibility,
        campusGroupId: r.campus_group_id,
        province: r.province,
        city: r.city,
        area: r.area,
        photos: JSON.parse(r.photos_json || '[]'),
        status: r.status,
        createdAt: r.created_at,
        sellerName: r.seller_name,
        sellerVerifiedStudent: Boolean(r.seller_verified_student),
        sellerVerifiedTeacher: Boolean(r.seller_verified_teacher),
      })),
      requests,
      members,
    });
  });

  app.post('/api/groups/:id/join', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const grp = db.prepare("SELECT * FROM campus_groups WHERE id = ? AND approval_status = 'approved'").get(id) as any;
    if (!grp) {
      res.status(404).json({ error: 'Approved Campus Group not found.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, status FROM group_memberships WHERE group_id = ? AND user_id = ?')
      .get(id, req.user!.id) as { id: string; status: string } | undefined;

    if (existing?.status === 'blocked') {
      res.status(403).json({ error: 'You are blocked from this Campus Group.' });
      return;
    }
    if (existing?.status === 'approved') {
      res.json({ ok: true, status: 'approved' });
      return;
    }

    // Never allow joining a private group merely by typing institution name: require domain match or verified ID
    const userEmail = req.user!.email ?? '';
    const domainMatches = Boolean(
      grp.approved_domain && userEmail.toLowerCase().endsWith(`@${grp.approved_domain.toLowerCase()}`),
    );
    const verifiedForInst = Boolean(
      req.user!.verified_student &&
        req.user!.institution &&
        req.user!.institution.toLowerCase() === grp.institution_name.toLowerCase(),
    );

    if (grp.is_private && !domainMatches && !verifiedForInst) {
      if (!existing) {
        db.prepare(
          "INSERT INTO group_memberships (id, group_id, user_id, role, status, created_at) VALUES (?, ?, ?, 'member', 'pending', ?)",
        ).run(`mem_${crypto.randomUUID()}`, id, req.user!.id, new Date().toISOString());
      }
      res.status(202).json({
        ok: true,
        status: 'pending',
        message: `Private group requires @${grp.approved_domain || 'official'} email or Student/Teacher ID verification. Request queued for moderator/admin review.`,
      });
      return;
    }

    if (existing) {
      db.prepare("UPDATE group_memberships SET status = 'approved' WHERE id = ?").run(existing.id);
    } else {
      db.prepare(
        "INSERT INTO group_memberships (id, group_id, user_id, role, status, created_at) VALUES (?, ?, ?, 'member', 'approved', ?)",
      ).run(`mem_${crypto.randomUUID()}`, id, req.user!.id, new Date().toISOString());
    }

    res.json({ ok: true, status: 'approved' });
  });

  app.patch('/api/groups/:id/members/:memberUserId', requireAuth, (req: AuthenticatedRequest, res) => {
    const groupId = sanitizeText(req.params.id, 64);
    const targetUserId = sanitizeText(req.params.memberUserId, 64);
    const action = String(req.body?.action ?? '');

    if (!isGroupModerator(db, groupId, req.user!.id, req.user!.role)) {
      res.status(403).json({ error: 'Only Campus Group moderators or platform admins can manage members.' });
      return;
    }

    const membership = db
      .prepare('SELECT id, role FROM group_memberships WHERE group_id = ? AND user_id = ?')
      .get(groupId, targetUserId) as { id: string; role: string } | undefined;

    if (!membership) {
      res.status(404).json({ error: 'Membership record not found.' });
      return;
    }

    if (action === 'approve') {
      db.prepare("UPDATE group_memberships SET status = 'approved' WHERE id = ?").run(membership.id);
    } else if (action === 'mute') {
      db.prepare("UPDATE group_memberships SET status = 'muted' WHERE id = ?").run(membership.id);
    } else if (action === 'block') {
      db.prepare("UPDATE group_memberships SET status = 'blocked' WHERE id = ?").run(membership.id);
    } else if (action === 'remove') {
      db.prepare('DELETE FROM group_memberships WHERE id = ?').run(membership.id);
    } else if (action === 'promote_moderator') {
      db.prepare("UPDATE group_memberships SET role = 'moderator', status = 'approved' WHERE id = ?").run(membership.id);
    } else {
      res.status(400).json({ error: 'Invalid member moderation action.' });
      return;
    }

    writeAuditLog(
      db,
      req.user!.id,
      `group_member_${action}`,
      'group_membership',
      `${groupId}:${targetUserId}`,
      `Moderator performed ${action} on member ${targetUserId}`,
    );

    res.json({ ok: true });
  });

  // Campus / Teacher Verification
  app.post('/api/verifications', requireAuth, (req: AuthenticatedRequest, res) => {
    purgeExpiredVerificationDocs(db);
    const rate = checkRateLimit(db, `verify:${req.user!.id}`, 6, 60 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Verification limit reached. Try again later.' });
      return;
    }

    const { officialEmail, docToken, docMime, institutionName, roleRequested, campusGroupId } = req.body ?? {};
    const requestedRole = roleRequested === 'teacher' ? 'teacher' : 'student';

    if (officialEmail) {
      const idInfo = normalizeIdentifier(officialEmail);
      if (!idInfo.valid || idInfo.type !== 'email') {
        res.status(400).json({ error: 'Enter a valid official university email.' });
        return;
      }
      const matched = matchApprovedDomain(idInfo.normalized);
      if (!matched) {
        res.status(400).json({
          error: 'Email domain is not in our approved Pakistani institution list. Upload your Student/Teacher ID card for manual review.',
        });
        return;
      }

      db.prepare(
        `UPDATE users
         SET institution = ?, verified_student = 1, verified_teacher = ?, verification_method = 'edu_domain'
         WHERE id = ?`,
      ).run(matched.institutionName, requestedRole === 'teacher' ? 1 : req.user!.verified_teacher, req.user!.id);

      res.json({ ok: true, status: 'approved', institution: matched.institutionName });
      return;
    }

    // Encrypted ID upload path
    const cleanDoc = sanitizeText(docToken, 120);
    if (!/^id_[a-zA-Z0-9-]+\.enc$/.test(cleanDoc)) {
      res.status(400).json({ error: 'Please upload a valid Student or Teacher ID card image.' });
      return;
    }
    const cleanInst = sanitizeText(institutionName, 120);
    if (cleanInst.length < 3) {
      res.status(400).json({ error: 'Enter your school, college, or university name.' });
      return;
    }

    const subId = `ver_${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO verification_submissions
       (id, user_id, institution_name, role_requested, campus_group_id, doc_filename, doc_mime, status, retain_until, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    ).run(
      subId,
      req.user!.id,
      cleanInst,
      requestedRole,
      campusGroupId ? sanitizeText(campusGroupId, 64) : null,
      cleanDoc,
      sanitizeText(docMime || 'image/jpeg', 40),
      Date.now() + ID_DOC_RETENTION_MS,
      new Date().toISOString(),
    );

    res.status(201).json({
      ok: true,
      id: subId,
      status: 'pending',
      message: 'Encrypted ID submitted for private admin verification. Document is deleted automatically once reviewed.',
    });
  });

  // Book Requests
  app.get('/api/requests', (req: AuthenticatedRequest, res) => {
    let sql = `
      SELECT r.*, u.name as requester_name, u.verified_student, u.verified_teacher, g.name as group_name
      FROM book_requests r
      JOIN users u ON u.id = r.requester_id
      LEFT JOIN campus_groups g ON g.id = r.campus_group_id
      WHERE u.is_banned = 0
    `;
    const params: any[] = [];
    if (!req.user || req.user.role !== 'admin') {
      if (req.user) {
        sql += ` AND (r.campus_group_id IS NULL OR g.is_private = 0 OR r.campus_group_id IN (SELECT group_id FROM group_memberships WHERE user_id = ? AND status = 'approved'))`;
        params.push(req.user.id);
      } else {
        sql += ` AND (r.campus_group_id IS NULL OR g.is_private = 0)`;
      }
    }
    sql += ` ORDER BY r.created_at DESC LIMIT 80`;

    const rows = db.prepare(sql).all(...params) as any[];
    res.json({ requests: rows });
  });

  app.post('/api/requests', requireAuth, (req: AuthenticatedRequest, res) => {
    const rate = checkRateLimit(db, `req:${req.user!.id}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Book request rate limit reached. Try again in ${rate.retryAfterSec}s.` });
      return;
    }

    const bookName = sanitizeText(req.body?.bookName, 120);
    const subject = sanitizeText(req.body?.subject, 80);
    const courseInfo = sanitizeText(req.body?.courseInfo, 80);
    const preferredCondition = String(req.body?.preferredCondition ?? 'Good');
    const budgetPkr = Math.max(0, Math.min(200000, Math.round(Number(req.body?.budgetPkr ?? 0) || 0)));
    const city = sanitizeText(req.body?.city, 60);
    const campusGroupId = req.body?.campusGroupId ? sanitizeText(req.body.campusGroupId, 64) : null;

    if (bookName.length < 3 || subject.length < 2 || courseInfo.length < 2 || city.length < 2) {
      res.status(400).json({ error: 'Book name, subject, class/semester, and city are required.' });
      return;
    }
    if (!BOOK_CONDITIONS.includes(preferredCondition as any)) {
      res.status(400).json({ error: 'Select a valid preferred condition.' });
      return;
    }

    const id = `req_${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO book_requests
       (id, requester_id, book_name, subject, course_info, preferred_condition, budget_pkr, city, campus_group_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open', ?)`,
    ).run(id, req.user!.id, bookName, subject, courseInfo, preferredCondition, budgetPkr, city, campusGroupId, new Date().toISOString());

    res.status(201).json({ ok: true, id });
  });

  app.patch('/api/requests/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const row = db.prepare('SELECT id, requester_id FROM book_requests WHERE id = ?').get(id) as
      | { id: string; requester_id: string }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Book request not found.' });
      return;
    }
    if (row.requester_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only update your own book requests.' });
      return;
    }
    const status = String(req.body?.status ?? '');
    if (!['Open', 'Found', 'Closed'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    db.prepare('UPDATE book_requests SET status = ? WHERE id = ?').run(status, id);
    res.json({ ok: true, status });
  });

  // Messages (strictly private to sender & receiver)
  app.get('/api/messages', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT m.*,
                su.name as sender_name,
                ru.name as receiver_name,
                l.title as listing_title
         FROM messages m
         JOIN users su ON su.id = m.sender_id
         JOIN users ru ON ru.id = m.receiver_id
         LEFT JOIN listings l ON l.id = m.listing_id
         WHERE (m.sender_id = ? OR m.receiver_id = ?)
           AND m.sender_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?)
           AND m.receiver_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?)
         ORDER BY m.created_at ASC`,
      )
      .all(req.user!.id, req.user!.id, req.user!.id, req.user!.id) as any[];

    res.json({ messages: rows });
  });

  app.post('/api/messages', requireAuth, (req: AuthenticatedRequest, res) => {
    const rate = checkRateLimit(db, `msg:${req.user!.id}`, 30, 5 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: `Message rate limit reached. Wait ${rate.retryAfterSec}s.` });
      return;
    }

    const receiverId = sanitizeText(req.body?.receiverId, 64);
    const body = sanitizeText(req.body?.body, 1000);
    const listingId = req.body?.listingId ? sanitizeText(req.body.listingId, 64) : null;
    const requestId = req.body?.requestId ? sanitizeText(req.body.requestId, 64) : null;

    if (!receiverId || body.length < 1) {
      res.status(400).json({ error: 'Recipient and message text are required.' });
      return;
    }
    if (receiverId === req.user!.id) {
      res.status(400).json({ error: 'Cannot message yourself.' });
      return;
    }

    const receiver = db.prepare('SELECT id, is_banned FROM users WHERE id = ?').get(receiverId) as
      | { id: string; is_banned: number }
      | undefined;
    if (!receiver || receiver.is_banned) {
      res.status(404).json({ error: 'Recipient account not found.' });
      return;
    }

    const blocked = db
      .prepare('SELECT 1 FROM blocked_users WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)')
      .get(req.user!.id, receiverId, receiverId, req.user!.id);
    if (blocked) {
      res.status(403).json({ error: 'Messaging blocked between these accounts.' });
      return;
    }

    const id = `msg_${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();
    db.prepare(
      'INSERT INTO messages (id, sender_id, receiver_id, listing_id, request_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(id, req.user!.id, receiverId, listingId, requestId, body, createdAt);

    res.status(201).json({ ok: true, id, createdAt });
  });

  // Reports & Blocks
  app.post('/api/reports', requireAuth, (req: AuthenticatedRequest, res) => {
    const rate = checkRateLimit(db, `report:${req.user!.id}`, 8, 60 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Report limit reached. Try again later.' });
      return;
    }

    const targetType = String(req.body?.targetType ?? '');
    const targetId = sanitizeText(req.body?.targetId, 64);
    const reason = sanitizeText(req.body?.reason, 120);
    const details = sanitizeText(req.body?.details, 500);

    if (!['listing', 'user', 'group', 'request'].includes(targetType) || !targetId || reason.length < 3) {
      res.status(400).json({ error: 'Provide a valid target and reason for reporting.' });
      return;
    }

    const id = `rep_${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
    ).run(id, req.user!.id, targetType, targetId, reason, details, new Date().toISOString());

    res.status(201).json({ ok: true, id, message: 'Thank you. Our moderation team will review this report.' });
  });

  app.post('/api/blocks', requireAuth, (req: AuthenticatedRequest, res) => {
    const targetUserId = sanitizeText(req.body?.targetUserId, 64);
    if (!targetUserId || targetUserId === req.user!.id) {
      res.status(400).json({ error: 'Invalid user to block.' });
      return;
    }

    const existing = db
      .prepare('SELECT 1 FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?')
      .get(req.user!.id, targetUserId);
    if (existing) {
      db.prepare('DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?').run(req.user!.id, targetUserId);
      res.json({ ok: true, blocked: false });
    } else {
      db.prepare('INSERT INTO blocked_users (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)').run(
        req.user!.id,
        targetUserId,
        new Date().toISOString(),
      );
      res.json({ ok: true, blocked: true });
    }
  });

  // User Dashboard & Privacy Profile Control (strictly scoped to req.user.id)
  app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
    expireStaleReservations(db);
    const uid = req.user!.id;

    const myListings = db
      .prepare(
        `SELECT id, title, author, category, price_pkr, condition, listing_type, visibility, campus_group_id,
                province, city, area, photos_json, status, created_at
         FROM listings WHERE seller_id = ? AND status != 'deleted' ORDER BY created_at DESC`,
      )
      .all(uid) as any[];

    const savedBooks = db
      .prepare(
        `SELECT l.id, l.title, l.author, l.category, l.price_pkr, l.condition, l.listing_type, l.city, l.area,
                l.photos_json, l.status, l.created_at, u.name as seller_name
         FROM saved_listings s
         JOIN listings l ON l.id = s.listing_id
         JOIN users u ON u.id = l.seller_id
         WHERE s.user_id = ? AND l.status != 'deleted'
         ORDER BY s.created_at DESC`,
      )
      .all(uid) as any[];

    const myRequests = db
      .prepare('SELECT * FROM book_requests WHERE requester_id = ? ORDER BY created_at DESC')
      .all(uid) as any[];

    const myGroups = db
      .prepare(
        `SELECT g.id, g.name, g.institution_name, g.city, g.is_private, g.approval_status, m.role as member_role, m.status as member_status
         FROM group_memberships m
         JOIN campus_groups g ON g.id = m.group_id
         WHERE m.user_id = ?`,
      )
      .all(uid) as any[];

    const blockedUsers = db
      .prepare(
        `SELECT b.blocked_id, u.name, b.created_at
         FROM blocked_users b
         JOIN users u ON u.id = b.blocked_id
         WHERE b.blocker_id = ?`,
      )
      .all(uid) as any[];

    const myVerifications = db
      .prepare(
        'SELECT id, institution_name, role_requested, status, created_at FROM verification_submissions WHERE user_id = ? ORDER BY created_at DESC',
      )
      .all(uid) as any[];

    res.json({
      myListings: myListings.map((r) => ({ ...r, pricePkr: r.price_pkr, listingType: r.listing_type, photos: JSON.parse(r.photos_json || '[]') })),
      savedBooks: savedBooks.map((r) => ({ ...r, pricePkr: r.price_pkr, listingType: r.listing_type, photos: JSON.parse(r.photos_json || '[]'), sellerName: r.seller_name, isSaved: true })),
      myRequests,
      myGroups,
      blockedUsers,
      myVerifications,
    });
  });

  app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = sanitizeText(req.body?.name, 80);
    const city = sanitizeText(req.body?.city, 60);
    const area = sanitizeText(req.body?.area, 80);
    if (name.length < 2 || city.length < 2 || area.length < 2) {
      res.status(400).json({ error: 'Name, city, and area are required.' });
      return;
    }

    const provinceValid = PAKISTAN_LOCATIONS.some((p) => p.cities.some((c) => c.city === city));
    if (!provinceValid) {
      res.status(400).json({ error: 'Select a valid city in Pakistan.' });
      return;
    }

    db.prepare('UPDATE users SET name = ?, city = ?, area = ? WHERE id = ?').run(name, city, area, req.user!.id);
    const updated = db
      .prepare(
        'SELECT id, name, email, phone, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, is_banned FROM users WHERE id = ?',
      )
      .get(req.user!.id);
    res.json({ ok: true, user: updated });
  });

  // User data deletion process
  app.delete('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.user!.id;
    const docs = db.prepare('SELECT doc_filename FROM verification_submissions WHERE user_id = ?').all(uid) as Array<{
      doc_filename: string;
    }>;
    for (const d of docs) {
      if (d.doc_filename) {
        const resolved = path.resolve(PRIVATE_ID_DIR, d.doc_filename);
        if (resolved.startsWith(PRIVATE_ID_DIR + path.sep) && fs.existsSync(resolved)) {
          fs.unlinkSync(resolved);
        }
      }
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(uid);
    clearSessionCookies(req, res);
    res.json({ ok: true, message: 'Your account and personal data have been permanently deleted.' });
  });

  // Platform Admin Console (all routes strictly protected with requireAuth + requireAdmin)
  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    purgeExpiredVerificationDocs(db);
    const users = db
      .prepare(
        'SELECT id, name, email, phone, role, city, institution, verified_student, verified_teacher, otp_verified, is_banned, created_at FROM users ORDER BY created_at DESC LIMIT 100',
      )
      .all();
    const pendingGroups = db
      .prepare(
        `SELECT g.*, u.name as creator_name
         FROM campus_groups g
         JOIN users u ON u.id = g.creator_id
         ORDER BY CASE WHEN g.approval_status = 'pending' THEN 0 ELSE 1 END, g.created_at DESC`,
      )
      .all();
    const verifications = db
      .prepare(
        `SELECT v.id, v.user_id, v.institution_name, v.role_requested, v.doc_mime, v.status, v.created_at,
                (v.doc_filename != '') as has_document, u.name as user_name, u.email as user_email
         FROM verification_submissions v
         JOIN users u ON u.id = v.user_id
         ORDER BY CASE WHEN v.status = 'pending' THEN 0 ELSE 1 END, v.created_at DESC`,
      )
      .all();
    const reports = db
      .prepare(
        `SELECT r.*, u.name as reporter_name
         FROM reports r
         JOIN users u ON u.id = r.reporter_id
         ORDER BY CASE WHEN r.status = 'open' THEN 0 ELSE 1 END, r.created_at DESC`,
      )
      .all();
    const listings = db
      .prepare(
        `SELECT l.id, l.title, l.category, l.price_pkr, l.listing_type, l.city, l.status, l.created_at, u.name as seller_name
         FROM listings l
         JOIN users u ON u.id = l.seller_id
         WHERE l.status != 'deleted'
         ORDER BY l.created_at DESC LIMIT 60`,
      )
      .all();
    const auditLogs = db
      .prepare(
        `SELECT a.*, u.name as actor_name
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.actor_id
         ORDER BY a.created_at DESC LIMIT 80`,
      )
      .all();

    res.json({ users, pendingGroups, verifications, reports, listings, auditLogs });
  });

  app.get('/api/admin/verifications/:id/document', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const sub = db.prepare('SELECT doc_filename, doc_mime FROM verification_submissions WHERE id = ?').get(id) as
      | { doc_filename: string; doc_mime: string }
      | undefined;

    if (!sub || !sub.doc_filename) {
      res.status(404).json({ error: 'Verification document not found or already purged.' });
      return;
    }

    const resolved = path.resolve(PRIVATE_ID_DIR, sub.doc_filename);
    if (!resolved.startsWith(PRIVATE_ID_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Document unavailable.' });
      return;
    }

    const encrypted = fs.readFileSync(resolved);
    const plain = decryptBuffer(encrypted);
    res.setHeader('Content-Type', sub.doc_mime || 'image/jpeg');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.send(plain);
  });

  app.patch('/api/admin/verifications/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const decision = String(req.body?.decision ?? '');
    if (!['approved', 'rejected'].includes(decision)) {
      res.status(400).json({ error: 'Decision must be approved or rejected.' });
      return;
    }

    const sub = db.prepare('SELECT * FROM verification_submissions WHERE id = ?').get(id) as any;
    if (!sub) {
      res.status(404).json({ error: 'Verification submission not found.' });
      return;
    }

    db.prepare('UPDATE verification_submissions SET status = ?, reviewed_by = ? WHERE id = ?').run(
      decision,
      req.user!.id,
      id,
    );

    if (decision === 'approved') {
      db.prepare(
        `UPDATE users
         SET institution = ?, verified_student = 1, verified_teacher = ?, verification_method = 'id_review'
         WHERE id = ?`,
      ).run(sub.institution_name, sub.role_requested === 'teacher' ? 1 : 0, sub.user_id);

      if (sub.campus_group_id) {
        db.prepare(
          "INSERT OR REPLACE INTO group_memberships (id, group_id, user_id, role, status, created_at) VALUES (?, ?, ?, 'member', 'approved', ?)",
        ).run(`mem_${crypto.randomUUID()}`, sub.campus_group_id, sub.user_id, new Date().toISOString());
      }
    }

    // Immediately delete private ID document once reviewed
    if (sub.doc_filename) {
      const resolved = path.resolve(PRIVATE_ID_DIR, sub.doc_filename);
      if (resolved.startsWith(PRIVATE_ID_DIR + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
      db.prepare("UPDATE verification_submissions SET doc_filename = '' WHERE id = ?").run(id);
    }

    writeAuditLog(
      db,
      req.user!.id,
      `verification_${decision}`,
      'verification',
      id,
      `Admin ${decision} verification for user ${sub.user_id} (${sub.institution_name}) and purged document`,
    );

    res.json({ ok: true });
  });

  app.patch('/api/admin/groups/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const decision = String(req.body?.decision ?? '');
    if (!['approved', 'rejected'].includes(decision)) {
      res.status(400).json({ error: 'Invalid decision.' });
      return;
    }
    const grp = db.prepare('SELECT id, name FROM campus_groups WHERE id = ?').get(id) as { id: string; name: string } | undefined;
    if (!grp) {
      res.status(404).json({ error: 'Campus Group not found.' });
      return;
    }
    db.prepare('UPDATE campus_groups SET approval_status = ? WHERE id = ?').run(decision, id);
    writeAuditLog(db, req.user!.id, `group_${decision}`, 'campus_group', id, `Admin ${decision} Campus Group "${grp.name}"`);
    res.json({ ok: true });
  });

  app.patch('/api/admin/reports/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const status = String(req.body?.status ?? '');
    if (!['resolved', 'dismissed'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const rep = db.prepare('SELECT * FROM reports WHERE id = ?').get(id) as any;
    if (!rep) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    db.prepare('UPDATE reports SET status = ?, reviewed_by = ? WHERE id = ?').run(status, req.user!.id, id);

    if (status === 'resolved' && req.body?.removeTarget && rep.target_type === 'listing') {
      db.prepare("UPDATE listings SET status = 'deleted', updated_at = ? WHERE id = ?").run(
        new Date().toISOString(),
        rep.target_id,
      );
    }

    writeAuditLog(db, req.user!.id, `report_${status}`, 'report', id, `Admin marked report ${id} as ${status}`);
    res.json({ ok: true });
  });

  app.patch('/api/admin/users/:id/ban', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const ban = Boolean(req.body?.ban);
    if (id === req.user!.id) {
      res.status(400).json({ error: 'You cannot ban your own admin account.' });
      return;
    }
    const usr = db.prepare('SELECT id, name FROM users WHERE id = ?').get(id) as { id: string; name: string } | undefined;
    if (!usr) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    db.prepare('UPDATE users SET is_banned = ? WHERE id = ?').run(ban ? 1 : 0, id);
    if (ban) {
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
    }
    writeAuditLog(db, req.user!.id, ban ? 'user_banned' : 'user_unbanned', 'user', id, `Admin ${ban ? 'banned' : 'unbanned'} ${usr.name}`);
    res.json({ ok: true });
  });

  // Safe error handler (never leaks stack traces or DB internals)
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (process.env.NODE_ENV !== 'production') {
      console.error('Unhandled server error:', err instanceof Error ? err.message : 'unknown');
    }
    res.status(500).json({ error: 'Something went wrong while processing your request. Please try again.' });
  });

  return app;
}

export { DATA_DIR };
