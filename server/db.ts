import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { encryptText, hashPassword } from './crypto';
import { GENERATED_IMAGES } from '../src/lib/pakistanData';

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

export const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'nevx-store-data')
  : path.resolve(process.cwd(), '.data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const PRIVATE_ID_DIR = path.join(DATA_DIR, 'private-id-docs');

export function ensureDataDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(PRIVATE_ID_DIR, { recursive: true });
}

export function createDatabase(dbPath?: string): DatabaseSync {
  if (!dbPath || dbPath !== ':memory:') {
    ensureDataDirectories();
  }
  const target = dbPath ?? path.join(DATA_DIR, 'nevx.db');
  const db = new DatabaseSync(target);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  initializeSchema(db);
  return db;
}

export function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      phone TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      city TEXT NOT NULL DEFAULT 'Faisalabad',
      area TEXT NOT NULL DEFAULT 'Peoples Colony',
      institution TEXT DEFAULT '',
      verified_student INTEGER NOT NULL DEFAULT 0,
      verified_teacher INTEGER NOT NULL DEFAULT 0,
      verification_method TEXT DEFAULT '',
      otp_verified INTEGER NOT NULL DEFAULT 0,
      is_banned INTEGER NOT NULL DEFAULT 0,
      failed_login_count INTEGER NOT NULL DEFAULT 0,
      locked_until INTEGER DEFAULT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      csrf_token TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS otp_challenges (
      id TEXT PRIMARY KEY,
      identifier TEXT NOT NULL,
      user_id TEXT DEFAULT NULL,
      purpose TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 5,
      resend_count INTEGER NOT NULL DEFAULT 0,
      last_sent_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      invalidated_at INTEGER DEFAULT NULL,
      ip_address TEXT NOT NULL,
      device_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      used_at INTEGER DEFAULT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS campus_groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      institution_name TEXT NOT NULL,
      approved_domain TEXT DEFAULT '',
      city TEXT NOT NULL,
      province TEXT NOT NULL,
      description TEXT NOT NULL,
      banner_url TEXT NOT NULL,
      is_private INTEGER NOT NULL DEFAULT 0,
      approval_status TEXT NOT NULL DEFAULT 'pending',
      creator_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS group_memberships (
      id TEXT PRIMARY KEY,
      group_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      UNIQUE(group_id, user_id),
      FOREIGN KEY (group_id) REFERENCES campus_groups(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price_pkr INTEGER NOT NULL DEFAULT 0,
      condition TEXT NOT NULL,
      listing_type TEXT NOT NULL,
      visibility TEXT NOT NULL DEFAULT 'public',
      campus_group_id TEXT DEFAULT NULL,
      province TEXT NOT NULL,
      city TEXT NOT NULL,
      area TEXT NOT NULL,
      seller_phone_encrypted TEXT NOT NULL,
      photos_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (campus_group_id) REFERENCES campus_groups(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS saved_listings (
      user_id TEXT NOT NULL,
      listing_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, listing_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL,
      buyer_id TEXT NOT NULL,
      seller_id TEXT NOT NULL,
      meetup_spot TEXT NOT NULL,
      note TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
      FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS book_requests (
      id TEXT PRIMARY KEY,
      requester_id TEXT NOT NULL,
      book_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      course_info TEXT NOT NULL,
      preferred_condition TEXT NOT NULL,
      budget_pkr INTEGER NOT NULL DEFAULT 0,
      city TEXT NOT NULL,
      campus_group_id TEXT DEFAULT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      created_at TEXT NOT NULL,
      FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (campus_group_id) REFERENCES campus_groups(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      receiver_id TEXT NOT NULL,
      listing_id TEXT DEFAULT NULL,
      request_id TEXT DEFAULT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      details TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      reviewed_by TEXT DEFAULT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS blocked_users (
      blocker_id TEXT NOT NULL,
      blocked_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (blocker_id, blocked_id),
      FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS verification_submissions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      institution_name TEXT NOT NULL,
      role_requested TEXT NOT NULL DEFAULT 'student',
      campus_group_id TEXT DEFAULT NULL,
      doc_filename TEXT NOT NULL,
      doc_mime TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      retain_until INTEGER NOT NULL,
      reviewed_by TEXT DEFAULT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS contact_logs (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL,
      viewer_id TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      window_start INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_listings_status_vis ON listings(status, visibility);
    CREATE INDEX IF NOT EXISTS idx_listings_city_cat ON listings(city, category);
    CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages(sender_id, receiver_id);
    CREATE INDEX IF NOT EXISTS idx_otp_identifier ON otp_challenges(identifier, purpose);
  `);
}

export function seedMarketplaceData(db: DatabaseSync): void {
  const existing = db.prepare('SELECT COUNT(*) as c FROM listings').get() as { c: number };
  if (existing.c > 0) return;

  const now = new Date().toISOString();
  const nonLoginHash = 'seeded_no_password_login';

  // Seed non-admin community profiles (never seed admin accounts with hardcoded passwords)
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users
    (id, name, email, phone, password_hash, role, city, area, institution, verified_student, verified_teacher, verification_method, otp_verified, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertUser.run(
    'usr_ayesha',
    'Ayesha Siddiqa',
    'ayesha.cs@gcuf.edu.pk',
    '+923001122334',
    nonLoginHash,
    'moderator',
    'Faisalabad',
    'Peoples Colony',
    'Government College University Faisalabad (GCUF)',
    1,
    0,
    'edu_domain',
    1,
    now,
  );
  insertUser.run(
    'usr_tariq',
    'Prof. Tariq Mahmood',
    'tariq.ee@uet.edu.pk',
    '+923214455667',
    nonLoginHash,
    'teacher',
    'Lahore',
    'UET GT Road',
    'University of Engineering & Technology (UET Lahore)',
    1,
    1,
    'edu_domain',
    1,
    now,
  );
  insertUser.run(
    'usr_bilal',
    'Bilal Ahmed',
    'bilal.se@nust.edu.pk',
    '+923335566778',
    nonLoginHash,
    'student',
    'Islamabad',
    'H-12 NUST Gate',
    'National University of Sciences & Technology (NUST)',
    1,
    0,
    'edu_domain',
    1,
    now,
  );
  insertUser.run(
    'usr_hamza',
    'Hamza Raza',
    'hamza.med@kemu.edu.pk',
    '+923456677889',
    nonLoginHash,
    'student',
    'Karachi',
    'Gulshan-e-Iqbal',
    'King Edward Medical University',
    1,
    0,
    'edu_domain',
    1,
    now,
  );
  insertUser.run(
    'usr_zainab',
    'Zainab Fatima',
    'zainab.lit@bzu.edu.pk',
    '+923017788990',
    nonLoginHash,
    'student',
    'Multan',
    'Bosan Road',
    'Bahauddin Zakariya University (BZU)',
    1,
    0,
    'edu_domain',
    1,
    now,
  );

  // Seed Campus Groups
  const insertGroup = db.prepare(`
    INSERT OR IGNORE INTO campus_groups
    (id, name, slug, institution_name, approved_domain, city, province, description, banner_url, is_private, approval_status, creator_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertGroup.run(
    'grp_gcuf',
    'GCUF Book Exchange',
    'gcuf-book-exchange',
    'Government College University Faisalabad (GCUF)',
    'gcuf.edu.pk',
    'Faisalabad',
    'Punjab',
    'Official student-to-student textbook, BSCS notes, and past paper circle for GCUF Main & New Campus. Safe meetup at Central Library Porch.',
    GENERATED_IMAGES.campusGcuf,
    0,
    'approved',
    'usr_ayesha',
    now,
  );
  insertGroup.run(
    'grp_uet',
    'UET Lahore Engineering Circle',
    'uet-lahore-engineering',
    'University of Engineering & Technology (UET Lahore)',
    'uet.edu.pk',
    'Lahore',
    'Punjab',
    'Private verified campus circle for UET Lahore Engineering textbooks, lab manuals, and ECAT guides. Requires @uet.edu.pk or Student ID verification.',
    GENERATED_IMAGES.heroCampus,
    1,
    'approved',
    'usr_tariq',
    now,
  );
  insertGroup.run(
    'grp_nust',
    'NUST Islamabad Book Hub',
    'nust-islamabad-hub',
    'National University of Sciences & Technology (NUST)',
    'nust.edu.pk',
    'Islamabad',
    'Islamabad Capital Territory',
    'Direct textbook exchange across SEECS, SMME, and NBS at NUST H-12. Meet at Concordia 1 or Central Library.',
    GENERATED_IMAGES.campusGcuf,
    0,
    'approved',
    'usr_bilal',
    now,
  );
  insertGroup.run(
    'grp_bzu',
    'BZU Multan Scholars',
    'bzu-multan-scholars',
    'Bahauddin Zakariya University (BZU)',
    'bzu.edu.pk',
    'Multan',
    'Punjab',
    'Arts, Science, Pharmacy, and Law textbooks donated or resold by seniors at BZU Multan.',
    GENERATED_IMAGES.heroCampus,
    0,
    'approved',
    'usr_zainab',
    now,
  );

  const insertMember = db.prepare(`
    INSERT OR IGNORE INTO group_memberships (id, group_id, user_id, role, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertMember.run('mem_1', 'grp_gcuf', 'usr_ayesha', 'moderator', 'approved', now);
  insertMember.run('mem_2', 'grp_gcuf', 'usr_zainab', 'member', 'approved', now);
  insertMember.run('mem_3', 'grp_uet', 'usr_tariq', 'moderator', 'approved', now);
  insertMember.run('mem_4', 'grp_nust', 'usr_bilal', 'moderator', 'approved', now);
  insertMember.run('mem_5', 'grp_bzu', 'usr_zainab', 'moderator', 'approved', now);

  // Seed Listings
  const insertListing = db.prepare(`
    INSERT OR IGNORE INTO listings
    (id, seller_id, title, author, category, description, price_pkr, condition, listing_type, visibility, campus_group_id, province, city, area, seller_phone_encrypted, photos_json, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
  `);

  const older = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();

  insertListing.run(
    'lst_algo',
    'usr_ayesha',
    'Introduction to Algorithms (CLRS 3rd Edition)',
    'Thomas H. Cormen',
    'University Books',
    'Clean hardcover copy used for BSCS Semester 4 Design & Analysis of Algorithms at GCUF. Minimal pencil highlights, tight binding, includes handwritten complexity cheat sheet.',
    1850,
    'Like New',
    'For Sale',
    'public',
    'grp_gcuf',
    'Punjab',
    'Faisalabad',
    'Peoples Colony',
    encryptText('+923001122334'),
    JSON.stringify([GENERATED_IMAGES.bookAlgorithms, GENERATED_IMAGES.heroCampus]),
    older(2),
    older(2),
  );

  insertListing.run(
    'lst_fsc_phys',
    'usr_tariq',
    'FSc Part 1 & 2 Physics + Calculus Bundle',
    'Young, Freedman & Punjab Textbook Board',
    'College Books',
    'Complete FSc Pre-Engineering Physics & Calculus reference set donated free for deserving first-year students in Lahore. Handover outside UET Main Gate or Library.',
    0,
    'Good',
    'Free/Donate',
    'public',
    null,
    'Punjab',
    'Lahore',
    'UET GT Road',
    encryptText('+923214455667'),
    JSON.stringify([GENERATED_IMAGES.bookPhysics]),
    older(5),
    older(5),
  );

  insertListing.run(
    'lst_mdcat',
    'usr_hamza',
    'KIPS MDCAT & ECAT Solved Past Papers (2018–2025)',
    'KIPS Publications',
    'Entry Test Books',
    'Full Biology, Chemistry, Physics, and English MCQs workbook plus solved UHS/NUMS past paper booklet. Zero torn pages, great for 2026 entry test prep.',
    950,
    'Good',
    'For Sale',
    'public',
    null,
    'Sindh',
    'Karachi',
    'Gulshan-e-Iqbal',
    encryptText('+923456677889'),
    JSON.stringify([GENERATED_IMAGES.bookMdcat]),
    older(8),
    older(8),
  );

  insertListing.run(
    'lst_urdu_novels',
    'usr_zainab',
    'Classic World & Urdu Literature Collection (8 Hardcovers)',
    'Plato, Dostoevsky & Faiz',
    'Novels',
    'Curated set of philosophy and classic literature editions. Open to exchanging for BS English Literary Criticism books or selling as a set.',
    1400,
    'Like New',
    'Exchange',
    'public',
    'grp_bzu',
    'Punjab',
    'Multan',
    'Bosan Road',
    encryptText('+923017788990'),
    JSON.stringify([GENERATED_IMAGES.bookLiterature]),
    older(14),
    older(14),
  );

  insertListing.run(
    'lst_matric_notes',
    'usr_bilal',
    'Matric Class 10 FBISE Maths & Chemistry Handwritten Notes',
    'Compiled Topper Notes',
    'Notes',
    'Free spiral-bound Federal Board Class 10 solved numericals, chapter summaries, and past paper formulas. Free giveaway for Islamabad students.',
    0,
    'Like New',
    'Free/Donate',
    'public',
    'grp_nust',
    'Islamabad Capital Territory',
    'Islamabad',
    'H-12 NUST Gate',
    encryptText('+923335566778'),
    JSON.stringify([GENERATED_IMAGES.bookPhysics]),
    older(20),
    older(20),
  );

  insertListing.run(
    'lst_gcuf_past',
    'usr_ayesha',
    'GCUF BSCS Semesters 1–4 Solved Past Papers',
    'GCUF CS Society',
    'Past Papers',
    'Free archive printout of Programming Fundamentals, OOP, Data Structures, and Database Systems midterm & final papers. Free for GCUF students.',
    0,
    'Good',
    'Free/Donate',
    'public',
    'grp_gcuf',
    'Punjab',
    'Faisalabad',
    'D Ground',
    encryptText('+923001122334'),
    JSON.stringify([GENERATED_IMAGES.bookMdcat]),
    older(26),
    older(26),
  );

  insertListing.run(
    'lst_uet_private',
    'usr_tariq',
    'UET EE-204 Signals & Systems Lab Manual + Textbook',
    'Oppenheim & Willsky',
    'University Books',
    'Exclusive to verified UET Lahore Engineering Circle members. Includes annotated MATLAB lab exercises.',
    1600,
    'Like New',
    'For Sale',
    'group',
    'grp_uet',
    'Punjab',
    'Lahore',
    'UET GT Road',
    encryptText('+923214455667'),
    JSON.stringify([GENERATED_IMAGES.bookAlgorithms]),
    older(30),
    older(30),
  );

  insertListing.run(
    'lst_o_level_school',
    'usr_bilal',
    'O-Level Mathematics D1–D4 & Physics Redspot Past Papers',
    'Oxford & Redspot',
    'School Books',
    'Complete O-Level Cambridge syllabus books D1 through D4 in neat condition. Pickup at F-10 Markaz Islamabad.',
    2200,
    'Good',
    'For Sale',
    'public',
    null,
    'Islamabad Capital Territory',
    'Islamabad',
    'F-10 Markaz',
    encryptText('+923335566778'),
    JSON.stringify([GENERATED_IMAGES.bookPhysics]),
    older(36),
    older(36),
  );

  // Seed Book Requests
  const insertReq = db.prepare(`
    INSERT OR IGNORE INTO book_requests
    (id, requester_id, book_name, subject, course_info, preferred_condition, budget_pkr, city, campus_group_id, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open', ?)
  `);

  insertReq.run(
    'req_1',
    'usr_ayesha',
    'Data Structures and Algorithms in C++ (Adam Drozdek)',
    'Computer Science',
    'BSCS Semester 3',
    'Good',
    1200,
    'Faisalabad',
    'grp_gcuf',
    older(3),
  );
  insertReq.run(
    'req_2',
    'usr_hamza',
    'Guyton & Hall Textbook of Medical Physiology',
    'Physiology',
    'MBBS 1st Year',
    'Like New',
    2500,
    'Karachi',
    null,
    older(10),
  );
  insertReq.run(
    'req_3',
    'usr_zainab',
    'Calculus and Analytic Geometry (FSc Part 2)',
    'Mathematics',
    'FSc Pre-Engineering Class 12',
    'Used',
    0,
    'Multan',
    'grp_bzu',
    older(18),
  );
}

// Helper for bootstrapping an admin ONLY if explicitly passed via process.env or claimed via first-run route
export function hasAnyAdmin(db: DatabaseSync): boolean {
  const row = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number };
  return row.c > 0;
}

export function writeAuditLog(
  db: DatabaseSync,
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string,
): void {
  const id = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, actorId, action, targetType, targetId, summary, new Date().toISOString());
}

export function hashDevSeedPassword(pw: string): string {
  return hashPassword(pw);
}
