import {
  APPROVED_INSTITUTION_DOMAINS,
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  LISTING_TYPES,
  PAKISTAN_LOCATIONS,
} from './pakistanData';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;',
};

export function escapeHtml(input: string): string {
  return String(input ?? '').replace(/[&<>"'/]/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/**
 * Normalizes and sanitizes plain user text without corrupting ordinary punctuation,
 * stripping null bytes, control chars, script/event-handler tags, and dangerous URI schemes.
 */
export function sanitizeText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  let cleaned = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();

  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trim();
  }
  return cleaned;
}

export function isSafeImageUrl(url: unknown): boolean {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/uploads/')) {
    return /^\/api\/uploads\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(trimmed);
  }
  if (trimmed.startsWith('/src/assets/images/')) {
    return /^\/src\/assets\/images\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(trimmed);
  }
  return false;
}

export function normalizeIdentifier(identifier: unknown): {
  valid: boolean;
  type: 'email' | 'phone' | null;
  normalized: string;
} {
  if (typeof identifier !== 'string') return { valid: false, type: null, normalized: '' };
  const raw = identifier.trim();
  if (!raw || raw.length > 160) return { valid: false, type: null, normalized: '' };

  if (raw.includes('@')) {
    const email = raw.toLowerCase();
    const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
    return emailRegex.test(email)
      ? { valid: true, type: 'email', normalized: email }
      : { valid: false, type: null, normalized: '' };
  }

  const digits = raw.replace(/[\s()-]/g, '');
  if (/^03\d{9}$/.test(digits)) {
    return { valid: true, type: 'phone', normalized: `+92${digits.slice(1)}` };
  }
  if (/^\+923\d{9}$/.test(digits)) {
    return { valid: true, type: 'phone', normalized: digits };
  }
  if (/^923\d{9}$/.test(digits)) {
    return { valid: true, type: 'phone', normalized: `+${digits}` };
  }
  return { valid: false, type: null, normalized: '' };
}

export function validatePakistaniPhone(phone: unknown): { valid: boolean; normalized: string } {
  const res = normalizeIdentifier(phone);
  if (res.valid && res.type === 'phone') {
    return { valid: true, normalized: res.normalized };
  }
  return { valid: false, normalized: '' };
}

export function validatePasswordStrength(password: unknown): { valid: boolean; error?: string } {
  if (typeof password !== 'string') {
    return { valid: false, error: 'Password is required.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { valid: false, error: 'Password must be between 8 and 128 characters.' };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { valid: false, error: 'Password must include at least one letter and one number.' };
  }
  return { valid: true };
}

export function matchApprovedDomain(email: string): (typeof APPROVED_INSTITUTION_DOMAINS)[number] | null {
  const lower = email.trim().toLowerCase();
  const atIndex = lower.lastIndexOf('@');
  if (atIndex === -1) return null;
  const domain = lower.slice(atIndex + 1);
  return APPROVED_INSTITUTION_DOMAINS.find((item) => item.domain === domain) ?? null;
}

export interface ListingValidationInput {
  title: unknown;
  author: unknown;
  category: unknown;
  description: unknown;
  pricePkr: unknown;
  condition: unknown;
  listingType: unknown;
  visibility: unknown;
  campusGroupId?: unknown;
  province: unknown;
  city: unknown;
  area: unknown;
  phone: unknown;
  photos?: unknown;
}

export interface ValidatedListingPayload {
  title: string;
  author: string;
  category: (typeof BOOK_CATEGORIES)[number];
  description: string;
  pricePkr: number;
  condition: (typeof BOOK_CONDITIONS)[number];
  listingType: (typeof LISTING_TYPES)[number];
  visibility: 'public' | 'group';
  campusGroupId: string | null;
  province: string;
  city: string;
  area: string;
  phone: string;
  photos: string[];
}

export function validateListingInput(
  input: ListingValidationInput,
): { ok: true; data: ValidatedListingPayload } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  const title = sanitizeText(input.title, 120);
  if (title.length < 3) errors.title = 'Book title must be at least 3 characters.';

  const author = sanitizeText(input.author, 80);
  if (author.length < 2) errors.author = 'Author or publisher name is required.';

  const category = String(input.category ?? '');
  if (!BOOK_CATEGORIES.includes(category as (typeof BOOK_CATEGORIES)[number])) {
    errors.category = 'Select a valid book category.';
  }

  const description = sanitizeText(input.description, 1500);
  if (description.length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  }

  const condition = String(input.condition ?? '');
  if (!BOOK_CONDITIONS.includes(condition as (typeof BOOK_CONDITIONS)[number])) {
    errors.condition = 'Select a valid book condition.';
  }

  const listingType = String(input.listingType ?? '');
  if (!LISTING_TYPES.includes(listingType as (typeof LISTING_TYPES)[number])) {
    errors.listingType = 'Select a valid listing type.';
  }

  let pricePkr = 0;
  if (listingType === 'Free/Donate') {
    pricePkr = 0;
  } else if (listingType === 'Exchange') {
    const parsed = Number(input.pricePkr ?? 0);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 200000) {
      errors.pricePkr = 'Estimated value must be between PKR 0 and 200,000.';
    } else {
      pricePkr = Math.round(parsed);
    }
  } else {
    const parsed = Number(input.pricePkr);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 200000) {
      errors.pricePkr = 'Price must be between PKR 1 and PKR 200,000.';
    } else {
      pricePkr = Math.round(parsed);
    }
  }

  const visibility = input.visibility === 'group' ? 'group' : 'public';
  const campusGroupId =
    typeof input.campusGroupId === 'string' && input.campusGroupId.trim()
      ? sanitizeText(input.campusGroupId, 64)
      : null;

  if (visibility === 'group' && !campusGroupId) {
    errors.campusGroupId = 'Select a Campus Group when visibility is limited to a group.';
  }

  const province = sanitizeText(input.province, 60);
  const city = sanitizeText(input.city, 60);
  const area = sanitizeText(input.area, 80);

  const provinceObj = PAKISTAN_LOCATIONS.find((p) => p.province === province);
  if (!provinceObj) {
    errors.province = 'Select a valid province in Pakistan.';
  } else {
    const cityObj = provinceObj.cities.find((c) => c.city === city);
    if (!cityObj) {
      errors.city = 'Select a valid city within the chosen province.';
    }
  }
  if (area.length < 2) {
    errors.area = 'Enter your area or colony (never your exact house street address).';
  }

  const phoneCheck = validatePakistaniPhone(input.phone);
  if (!phoneCheck.valid) {
    errors.phone = 'Enter a valid Pakistani mobile number (e.g., 03001234567).';
  }

  const rawPhotos = Array.isArray(input.photos) ? input.photos : [];
  const photos = rawPhotos.filter((p): p is string => isSafeImageUrl(p)).slice(0, 5);
  if (photos.length === 0) {
    errors.photos = 'Add at least 1 valid JPG, PNG, or WebP book photo.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      title,
      author,
      category: category as (typeof BOOK_CATEGORIES)[number],
      description,
      pricePkr,
      condition: condition as (typeof BOOK_CONDITIONS)[number],
      listingType: listingType as (typeof LISTING_TYPES)[number],
      visibility,
      campusGroupId,
      province,
      city,
      area,
      phone: phoneCheck.normalized,
      photos,
    },
  };
}

export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array,
): { valid: boolean; mime: 'image/jpeg' | 'image/png' | 'image/webp' | null; ext: 'jpg' | 'png' | 'webp' | null } {
  if (!bytes || bytes.length < 12) {
    return { valid: false, mime: null, ext: null };
  }

  let mime: 'image/jpeg' | 'image/png' | 'image/webp' | null = null;
  let ext: 'jpg' | 'png' | 'webp' | null = null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    mime = 'image/jpeg';
    ext = 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  else if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    mime = 'image/png';
    ext = 'png';
  }
  // WebP: RIFF....WEBP
  else if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    mime = 'image/webp';
    ext = 'webp';
  }

  if (!mime || !ext) {
    return { valid: false, mime: null, ext: null };
  }

  // Reject embedded active script / PHP / SVG polyglot signatures in first 4KB
  const sample = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 4096))).toLowerCase();
  if (sample.includes('<script') || sample.includes('<?php') || sample.includes('<svg')) {
    return { valid: false, mime: null, ext: null };
  }

  return { valid: true, mime, ext };
}

export function formatPricePkr(pricePkr: number, listingType: string, freeLabel = 'FREE'): string {
  if (listingType === 'Free/Donate' || pricePkr === 0) {
    return freeLabel;
  }
  return `PKR ${pricePkr.toLocaleString('en-PK')}`;
}
