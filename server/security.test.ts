import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { createApp } from './app';
import { createDatabase, seedMarketplaceData } from './db';
import { generateRandomToken, hashToken } from './crypto';
import { requestOtpChallenge, verifyOtpChallenge } from './otp-service';

function startTestServer() {
  const db = createDatabase(':memory:');
  seedMarketplaceData(db);
  const app = createApp(db);
  const server = http.createServer(app);
  return new Promise<{ db: ReturnType<typeof createDatabase>; baseUrl: string; close: () => Promise<void> }>(
    (resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        resolve({
          db,
          baseUrl: `http://127.0.0.1:${addr.port}`,
          close: () => new Promise((r) => server.close(() => r())),
        });
      });
    },
  );
}

function extractCookies(res: Response): Record<string, string> {
  const map: Record<string, string> = {};
  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const line of setCookie) {
    const first = line.split(';')[0] ?? '';
    const idx = first.indexOf('=');
    if (idx > 0) {
      map[first.slice(0, idx).trim()] = first.slice(idx + 1).trim();
    }
  }
  return map;
}

test('OTP lifecycle enforces expiry, wrong code, 5-attempt lockout, 60s resend cooldown, and rate limit', async () => {
  const db = createDatabase(':memory:');
  process.env.DEV_TEST_OTP = '654321';

  const t0 = 1_700_000_000_000;
  const req1 = await requestOtpChallenge(db, {
    identifier: 'ali@gcuf.edu.pk',
    identifierType: 'email',
    userId: null,
    purpose: 'signup',
    ipAddress: '10.0.0.1',
    deviceId: 'dev1',
    now: t0,
  });
  assert.equal(req1.ok, true);

  // Resend cooldown (<60s)
  const cooldownRes = await requestOtpChallenge(db, {
    identifier: 'ali@gcuf.edu.pk',
    identifierType: 'email',
    userId: null,
    purpose: 'signup',
    ipAddress: '10.0.0.1',
    deviceId: 'dev1',
    now: t0 + 15_000,
  });
  assert.equal(cooldownRes.ok, false);
  if (!cooldownRes.ok) assert.equal(cooldownRes.status, 429);

  // Wrong OTP & brute-force lockout after 5 attempts
  for (let i = 1; i <= 4; i++) {
    const wrong = verifyOtpChallenge(db, {
      identifier: 'ali@gcuf.edu.pk',
      purpose: 'signup',
      code: '111111',
      now: t0 + 20_000 + i,
    });
    assert.equal(wrong.ok, false);
    if (!wrong.ok) assert.equal(wrong.status, 400);
  }

  const fifthWrong = verifyOtpChallenge(db, {
    identifier: 'ali@gcuf.edu.pk',
    purpose: 'signup',
    code: '111111',
    now: t0 + 25_000,
  });
  assert.equal(fifthWrong.ok, false);
  if (!fifthWrong.ok) assert.equal(fifthWrong.status, 429);

  // Even the real OTP is now rejected because challenge was invalidated on 5th attempt
  const afterLock = verifyOtpChallenge(db, {
    identifier: 'ali@gcuf.edu.pk',
    purpose: 'signup',
    code: '654321',
    now: t0 + 26_000,
  });
  assert.equal(afterLock.ok, false);

  // Request new OTP after cooldown (61s) and test expiry (>10 mins)
  const req2 = await requestOtpChallenge(db, {
    identifier: 'ali@gcuf.edu.pk',
    identifierType: 'email',
    userId: null,
    purpose: 'signup',
    ipAddress: '10.0.0.1',
    deviceId: 'dev1',
    now: t0 + 65_000,
  });
  assert.equal(req2.ok, true);

  const expired = verifyOtpChallenge(db, {
    identifier: 'ali@gcuf.edu.pk',
    purpose: 'signup',
    code: '654321',
    now: t0 + 65_000 + 11 * 60 * 1000,
  });
  assert.equal(expired.ok, false);
  delete process.env.DEV_TEST_OTP;
});

test('End-to-end API security: no OTP leak, IDOR blocked, private group blocked, phone protected, CSRF & XSS & SQLi & uploads enforced', async () => {
  const { db, baseUrl, close } = await startTestServer();
  try {
    // 1. Register user A (non-GCUF, non-UET gmail) -> ensure OTP never returned in API
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'NevxStoreClient',
      },
      body: JSON.stringify({
        name: 'Saad<script>alert(1)</script> Raza',
        identifier: 'saad.student@gmail.com',
        password: 'StudentPass2026',
        city: 'Lahore',
        area: 'Johar Town',
      }),
    });
    assert.equal(regRes.status, 201);
    const regJson = (await regRes.json()) as any;
    const regText = JSON.stringify(regJson);
    assert.equal('otp' in regJson, false);
    assert.equal('code' in regJson, false);
    assert.equal('verificationCode' in regJson, false);
    assert.equal(regText.includes('<script>'), false);

    const cookiesA = extractCookies(regRes);
    const cookieHeaderA = `nevx_session=${cookiesA.nevx_session}; nevx_csrf=${cookiesA.nevx_csrf}`;
    const csrfA = decodeURIComponent(cookiesA.nevx_csrf || regJson.csrfToken);

    // 2. Public listings API must NOT expose seller phone numbers or private UET group listing
    const listRes = await fetch(`${baseUrl}/api/listings`);
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()) as any;
    assert.equal(JSON.stringify(listData).includes('+923001122334'), false);
    assert.equal(listData.listings.some((l: any) => l.id === 'lst_uet_private'), false);

    // 3. Unauthorized access to private UET Campus Group returns 403
    const grpRes = await fetch(`${baseUrl}/api/groups/grp_uet`, {
      headers: { Cookie: cookieHeaderA },
    });
    assert.equal(grpRes.status, 403);

    // 4. Unauthorized listing edit/delete (IDOR) returns 403
    const idorEdit = await fetch(`${baseUrl}/api/listings/lst_algo`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeaderA,
        'X-CSRF-Token': csrfA,
      },
      body: JSON.stringify({ title: 'Hacked Title' }),
    });
    assert.equal(idorEdit.status, 403);

    // 5. CSRF protection blocks cookie-authenticated POST without CSRF token/header
    const csrfBlocked = await fetch(`${baseUrl}/api/listings/lst_algo/save`, {
      method: 'POST',
      headers: {
        Cookie: cookieHeaderA,
      },
    });
    assert.equal(csrfBlocked.status, 403);

    // 6. Admin route protection returns 403 for student
    const adminBlocked = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: cookieHeaderA },
    });
    assert.equal(adminBlocked.status, 403);

    // 7. Protected Contact Seller requires auth (401 without session) and returns phone only on POST contact with session
    const unauthContact = await fetch(`${baseUrl}/api/listings/lst_algo/contact`, {
      method: 'POST',
      headers: { 'X-Requested-With': 'NevxStoreClient' },
    });
    assert.equal(unauthContact.status, 401);

    const authContact = await fetch(`${baseUrl}/api/listings/lst_algo/contact`, {
      method: 'POST',
      headers: {
        Cookie: cookieHeaderA,
        'X-CSRF-Token': csrfA,
      },
    });
    assert.equal(authContact.status, 200);
    const contactData = (await authContact.json()) as any;
    assert.equal(contactData.phone, '+923001122334');

    // 8. SQL injection payload in search query is safely parameterized
    const sqliRes = await fetch(`${baseUrl}/api/listings?q=${encodeURIComponent("' OR '1'='1; DROP TABLE listings;--")}`);
    assert.equal(sqliRes.status, 200);
    const afterSqli = await fetch(`${baseUrl}/api/listings`);
    const afterData = (await afterSqli.json()) as any;
    assert.equal(afterData.listings.length > 0, true);

    // 9. Dangerous file upload rejected with 400
    const badUpload = await fetch(`${baseUrl}/api/uploads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeaderA,
        'X-CSRF-Token': csrfA,
      },
      body: JSON.stringify({
        purpose: 'listing',
        fileBase64: Buffer.from('<script>alert("pwn")</script><html></html>').toString('base64'),
      }),
    });
    assert.equal(badUpload.status, 400);

    // 10. Password reset token: expiry & one-time reuse prevention
    const userA = db.prepare('SELECT id FROM users WHERE email = ?').get('saad.student@gmail.com') as { id: string };
    const rawReset = generateRandomToken(32);
    db.prepare(
      'INSERT INTO password_resets (id, user_id, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)',
    ).run(`rst_${crypto.randomUUID()}`, userA.id, hashToken(rawReset), Date.now() + 60_000, new Date().toISOString());

    const confirm1 = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'NevxStoreClient' },
      body: JSON.stringify({ token: rawReset, newPassword: 'NewPassword2026' }),
    });
    assert.equal(confirm1.status, 200);

    // Reuse same reset token -> must fail
    const confirmReuse = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'NevxStoreClient' },
      body: JSON.stringify({ token: rawReset, newPassword: 'AnotherPassword2026' }),
    });
    assert.equal(confirmReuse.status, 400);

    // 11. Login CAPTCHA triggered after 3 failed login attempts
    for (let i = 0; i < 3; i++) {
      await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'NevxStoreClient' },
        body: JSON.stringify({ identifier: 'saad.student@gmail.com', password: 'WrongPassword99' }),
      });
    }
    const fourthLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'NevxStoreClient' },
      body: JSON.stringify({ identifier: 'saad.student@gmail.com', password: 'NewPassword2026' }),
    });
    assert.equal(fourthLogin.status, 400);
    const fourthJson = (await fourthLogin.json()) as any;
    assert.equal(fourthJson.captchaRequired, true);

    // 12. Firebase auth endpoint rejects missing/malformed or invalid ID tokens
    const missingFbToken = await fetch(`${baseUrl}/api/auth/firebase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'NevxStoreClient' },
      body: JSON.stringify({ idToken: '' }),
    });
    assert.equal(missingFbToken.status, 400);

    const invalidFbToken = await fetch(`${baseUrl}/api/auth/firebase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'NevxStoreClient' },
      body: JSON.stringify({ idToken: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.invalid_payload.invalid_sig' }),
    });
    assert.equal(invalidFbToken.status, 401);
  } finally {
    await close();
  }
});
