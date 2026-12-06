import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageMimeFromMagicBytes,
  escapeHtml,
  formatPricePkr,
  isSafeImageUrl,
  matchApprovedDomain,
  normalizeIdentifier,
  sanitizeText,
  validateListingInput,
  validatePasswordStrength,
} from './security';

test('Free/Donate listing automatically forces price to PKR 0', () => {
  const res = validateListingInput({
    title: 'FSc Chemistry Part 1',
    author: 'Punjab Textbook Board',
    category: 'College Books',
    description: 'Clean textbook donated for intermediate students in Faisalabad.',
    pricePkr: 1500,
    condition: 'Good',
    listingType: 'Free/Donate',
    visibility: 'public',
    province: 'Punjab',
    city: 'Faisalabad',
    area: 'Peoples Colony',
    phone: '03001234567',
    photos: ['/src/assets/images/book_fsc_physics_1796541510198.jpg'],
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.pricePkr, 0);
    assert.equal(formatPricePkr(res.data.pricePkr, res.data.listingType), 'FREE');
  }
});

test('XSS payloads are stripped and escaped cleanly', () => {
  const payload = '<img src=x onerror=alert(1)><script>fetch("evil")</script>Data Structures';
  const cleaned = sanitizeText(payload, 200);
  assert.equal(cleaned.includes('<script'), false);
  assert.equal(cleaned.includes('<img'), false);
  assert.equal(cleaned.includes('Data Structures'), true);
  const escaped = escapeHtml('<script>alert("xss")</script>');
  assert.equal(escaped.includes('<'), false);
  assert.equal(escaped.includes('&lt;script&gt;'), true);
});

test('Magic-byte upload validator accepts real PNG/JPG/WebP and rejects spoofed polyglots', () => {
  const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  assert.deepEqual(detectImageMimeFromMagicBytes(validPng), {
    valid: true,
    mime: 'image/png',
    ext: 'png',
  });

  const validJpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  assert.deepEqual(detectImageMimeFromMagicBytes(validJpg), {
    valid: true,
    mime: 'image/jpeg',
    ext: 'jpg',
  });

  const validWebp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
  assert.deepEqual(detectImageMimeFromMagicBytes(validWebp), {
    valid: true,
    mime: 'image/webp',
    ext: 'webp',
  });

  const fakeJpgWithScript = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0,
    ...Buffer.from('<script>alert(1)</script>'),
  ]);
  assert.equal(detectImageMimeFromMagicBytes(fakeJpgWithScript).valid, false);

  const htmlFile = new Uint8Array(Buffer.from('<html><body>evil</body></html>'));
  assert.equal(detectImageMimeFromMagicBytes(htmlFile).valid, false);
});

test('Image URL safety blocks javascript: and external unverified hosts', () => {
  assert.equal(isSafeImageUrl('/api/uploads/bk_1234.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('https://evil.example/a.jpg'), false);
});

test('Identifier, password, and approved Pakistani institution domain validation', () => {
  assert.equal(normalizeIdentifier('03001234567').normalized, '+923001234567');
  assert.equal(normalizeIdentifier('Student@GCUF.EDU.PK').normalized, 'student@gcuf.edu.pk');
  assert.equal(matchApprovedDomain('ali@gcuf.edu.pk')?.domain, 'gcuf.edu.pk');
  assert.equal(matchApprovedDomain('ali@gmail.com'), null);
  assert.equal(validatePasswordStrength('short').valid, false);
  assert.equal(validatePasswordStrength('NevxStudent2026').valid, true);
});
