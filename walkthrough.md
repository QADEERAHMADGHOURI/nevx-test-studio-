# Security Summary

**Reviewed Files**: 12
**Issues Resolved**: 0 (built secure-by-default; all safeguards verified via automated integration & unit tests)

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| OTP Generation & Verification | `server/otp-service.ts` | Generates 6-digit codes via `crypto.randomInt`, stores only HMAC-SHA256 hashes, enforces 10-minute expiry, 5-attempt lockout, 60-second resend cooldown, and multi-axis rate limits; never exposes OTP codes in UI, logs, or API responses. |
| Passwords & Sessions | `server/crypto.ts`, `server/security-middleware.ts` | Hashes passwords with `scrypt` + random 16-byte salt (`timingSafeEqual`), stores SHA-256 session hashes in SQLite, issues `HttpOnly` + `SameSite` (`None; Secure; Partitioned` on HTTPS) cookies with zero `localStorage` token storage. |
| CSRF & CORS | `server/security-middleware.ts` | Enforces double-submit CSRF token + `Origin`/`Host` verification on all state-changing `/api/*` endpoints and restricts CORS to approved origins. |
| Login Brute-Force & CAPTCHA | `server/app.ts`, `server/crypto.ts` | Rate-limits login attempts, locks accounts temporarily after repeated failures, and requires an HMAC-signed math CAPTCHA challenge after 3 failed login attempts. |
| Authorization & Campus Access | `server/app.ts` | Enforces server-side ownership checks on listings, book requests, reservations, and messages, blocks non-members from private Campus Groups, and protects `/api/admin/*` strictly for platform administrators with audit logging. |
| Phone & Address Privacy | `server/db.ts`, `server/app.ts` | Encrypts seller phone numbers at rest with AES-256-GCM, omits them from public listing responses, reveals them only via authenticated rate-limited `POST /api/listings/:id/contact`, and stores City + Area only. |
| File Upload & Encrypted IDs | `src/lib/security.ts`, `server/app.ts` | Verifies actual image magic bytes (JPG, PNG, WebP only), scans for embedded script/SVG polyglots, stores listing images outside public directories, and encrypts verification IDs with AES-256-GCM before purging upon review. |
| Database & XSS Hygiene | `server/db.ts`, `src/lib/security.ts` | Uses parameterized SQLite queries throughout and strips/escapes HTML tags and dangerous URI schemes on all user-supplied text. |

## PoC Verification

### 1. OTP Brute-Force, Expiry & Zero-Leakage Check
#### Summary
| Field | Value |
|---|---|
| Issue Type | OTP Leakage / Brute-Force / Resend Abuse |
| Impact | High |
| Affected File | `server/otp-service.ts`, `server/app.ts` |
| Test Scenario | `POST /api/auth/register` + 5 wrong OTP attempts + immediate resend (<60s) + expired OTP (>10m) |

#### How It Was Fixed
OTP values are generated strictly on the server with `crypto.randomInt`, HMAC-SHA256 hashed before storage, never returned in HTTP payloads, and invalidated upon 5 failed attempts, expiry, or resend.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/auth/register` invokes `requestOtpChallenge` | Returns generic message; `otp`/`code` fields absent |
| 2 | Immediate resend within 60s hits cooldown check (`otp-service.ts:129`) | **Blocked (HTTP 429)** |
| 3 | 5 wrong codes hit `nextAttempts >= max_attempts` (`otp-service.ts:219`) | **Challenge invalidated (HTTP 429)** |

#### Conclusion
**Fix Verified** — OTP codes cannot be read from responses or brute-forced past 5 attempts.

### 2. Private Phone, IDOR, Private Campus Group & Polyglot Upload Guards
#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive Data Exposure / Broken Access Control / Dangerous Upload |
| Impact | High |
| Affected File | `server/app.ts`, `src/lib/security.ts` |
| Test Scenario | Unauthenticated `GET /api/listings`, cross-user `PATCH /api/listings/lst_algo`, non-member `GET /api/groups/grp_uet`, and `<script>` payload uploaded as image |

#### How It Was Fixed
Server queries omit `seller_phone_encrypted`, verify `listing.seller_id === req.user.id`, enforce approved `group_memberships` for private groups, and validate image magic bytes before writing files.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /api/listings` projects public fields only | Phone numbers and private group listings omitted |
| 2 | `PATCH /api/listings/lst_algo` checks owner (`server/app.ts:465`) | **Blocked (HTTP 403)** |
| 3 | `GET /api/groups/grp_uet` checks `isApprovedGroupMember` (`server/app.ts:696`) | **Blocked (HTTP 403)** |
| 4 | `POST /api/uploads` runs `detectImageMimeFromMagicBytes` (`src/lib/security.ts:241`) | **Blocked (HTTP 400)** |

#### Conclusion
**Fix Verified** — Private contact info, cross-user resources, private campus groups, and unsafe file uploads are strictly protected server-side.
