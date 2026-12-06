import type { NextFunction, Request, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import { hashToken } from './crypto';

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: 'student' | 'teacher' | 'moderator' | 'admin';
  city: string;
  area: string;
  institution: string;
  verified_student: number;
  verified_teacher: number;
  verification_method: string;
  otp_verified: number;
  is_banned: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  csrfToken?: string;
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0]?.trim().toLowerCase();
  return proto === 'https';
}

export function setSessionCookies(
  req: Request,
  res: Response,
  rawSessionToken: string,
  csrfToken: string,
  maxAgeSeconds = 7 * 24 * 3600,
): void {
  const https = isHttpsRequest(req);
  const sessionCookie = [
    `nevx_session=${encodeURIComponent(rawSessionToken)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
    ...(https ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ].join('; ');

  const csrfCookie = [
    `nevx_csrf=${encodeURIComponent(csrfToken)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    ...(https ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ].join('; ');

  res.setHeader('Set-Cookie', [sessionCookie, csrfCookie]);
}

export function clearSessionCookies(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const flags = https ? 'Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned' : 'Path=/; Max-Age=0; HttpOnly; SameSite=Lax';
  const csrfFlags = https ? 'Path=/; Max-Age=0; Secure; SameSite=None; Partitioned' : 'Path=/; Max-Age=0; SameSite=Lax';
  res.setHeader('Set-Cookie', [`nevx_session=; ${flags}`, `nevx_csrf=; ${csrfFlags}`]);
}

export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  if (isHttpsRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  const isProd = process.env.NODE_ENV === 'production';
  const scriptSrc = isProd
    ? "'self' https://apis.google.com https://accounts.google.com"
    : "'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com";
  const connectSrc = isProd
    ? "'self' https://*.googleapis.com https://*.firebaseapp.com https://securetoken.googleapis.com https://identitytoolkit.googleapis.com https://firestore.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com"
    : "'self' ws: wss: https://*.googleapis.com https://*.firebaseapp.com https://securetoken.googleapis.com https://identitytoolkit.googleapis.com https://firestore.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com";
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https://*.googleusercontent.com",
      `connect-src ${connectSrc}`,
      "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; '),
  );
  next();
}

export function strictCorsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'https://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }
  if (process.env.ALLOWED_ORIGINS) {
    for (const entry of process.env.ALLOWED_ORIGINS.split(',')) {
      const trimmed = entry.trim();
      if (trimmed) allowedOrigins.add(trimmed);
    }
  }

  // Also allow matching forwarded host / same host
  const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0]?.trim() || '';
  let sameHost = false;
  try {
    sameHost = Boolean(hostHeader && new URL(origin).host === hostHeader);
  } catch {
    sameHost = false;
  }

  if (allowedOrigins.has(origin) || sameHost) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-CSRF-Token, X-Requested-With, X-Device-Id',
    );
    res.setHeader('Vary', 'Origin');
  } else {
    if (req.method === 'OPTIONS') {
      res.status(403).json({ error: 'Origin not allowed.' });
      return;
    }
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}

export function csrfProtectionMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.path.startsWith('/api/')) {
    next();
    return;
  }
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0]?.trim() || '';
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        res.status(403).json({ error: 'Cross-site request blocked.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }

  const cookies = parseCookies(req.headers.cookie);
  const hasSessionCookie = Boolean(cookies.nevx_session);
  const headerCsrf = String(req.headers['x-csrf-token'] ?? '');
  const cookieCsrf = String(cookies.nevx_csrf ?? '');
  const requestedWith = String(req.headers['x-requested-with'] ?? '');

  if (hasSessionCookie) {
    const validDoubleSubmit = Boolean(cookieCsrf && headerCsrf && cookieCsrf === headerCsrf);
    const validSessionCsrf = Boolean(req.csrfToken && headerCsrf && req.csrfToken === headerCsrf);
    const validCustomHeader = requestedWith === 'NevxStoreClient' && (!cookieCsrf || !headerCsrf || cookieCsrf === headerCsrf);

    if (!validDoubleSubmit && !validSessionCsrf && !validCustomHeader) {
      res.status(403).json({ error: 'Invalid or missing CSRF token.' });
      return;
    }
  } else if (requestedWith !== 'NevxStoreClient' && !origin) {
    // Allow same-origin form/test requests only when custom header or valid origin matches
    if (req.headers.referer && host) {
      try {
        if (new URL(req.headers.referer).host !== host) {
          res.status(403).json({ error: 'Cross-site request blocked.' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid referer header.' });
        return;
      }
    }
  }

  next();
}

export function attachSessionMiddleware(db: DatabaseSync) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies.nevx_session;
    if (!rawToken) {
      next();
      return;
    }

    const tokenHash = hashToken(rawToken);
    const now = Date.now();
    const row = db
      .prepare(
        `SELECT s.csrf_token, s.expires_at,
                u.id, u.name, u.email, u.phone, u.role, u.city, u.area, u.institution,
                u.verified_student, u.verified_teacher, u.verification_method, u.otp_verified, u.is_banned
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`,
      )
      .get(tokenHash, now) as (AuthUser & { csrf_token: string; expires_at: number }) | undefined;

    if (!row || row.is_banned) {
      if (row?.is_banned) {
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
      }
      clearSessionCookies(req, res);
      next();
      return;
    }

    req.user = {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      city: row.city,
      area: row.area,
      institution: row.institution,
      verified_student: row.verified_student,
      verified_teacher: row.verified_teacher,
      verification_method: row.verification_method,
      otp_verified: row.otp_verified,
      is_banned: row.is_banned,
    };
    req.csrfToken = row.csrf_token;
    next();
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Platform administrator privileges required.' });
    return;
  }
  next();
}

export function checkRateLimit(
  db: DatabaseSync,
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const row = db.prepare('SELECT count, window_start FROM rate_limits WHERE key = ?').get(key) as
    | { count: number; window_start: number }
    | undefined;

  if (!row || now - row.window_start >= windowMs) {
    db.prepare('INSERT OR REPLACE INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)').run(key, now);
    return { allowed: true, retryAfterSec: 0 };
  }

  if (row.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((row.window_start + windowMs - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  db.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').run(key);
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(req: Request): string {
  const forwarded = String(req.headers['x-forwarded-for'] ?? '').split(',')[0]?.trim();
  return forwarded || req.socket.remoteAddress || '127.0.0.1';
}

export function issueNewSession(
  db: DatabaseSync,
  req: Request,
  res: Response,
  userId: string,
): { csrfToken: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = hashToken(rawToken);
  const id = `ses_${crypto.randomUUID()}`;
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  db.prepare(
    'INSERT INTO sessions (id, user_id, token_hash, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, userId, tokenHash, csrfToken, expiresAt, new Date().toISOString());

  setSessionCookies(req, res, rawToken, csrfToken);
  return { csrfToken };
}
