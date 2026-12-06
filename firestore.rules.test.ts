import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isValidFirestoreId } from './src/lib/firebase';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('isValidFirestoreId accepts safe IDs and blocks path traversal or oversized IDs', () => {
  assert.equal(isValidFirestoreId('usr_1234-abc_XYZ'), true);
  assert.equal(isValidFirestoreId('lst_algo_01'), true);
  assert.equal(isValidFirestoreId(''), false);
  assert.equal(isValidFirestoreId('a'.repeat(129)), false);
  assert.equal(isValidFirestoreId('../admins/usr_1'), false);
  assert.equal(isValidFirestoreId('usr/123'), false);
  assert.equal(isValidFirestoreId('usr 123'), false);
  assert.equal(isValidFirestoreId('<script>'), false);
});

test('firestore.rules enforces default-deny, PII isolation, role protection, and Free/Donate price invariant', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');

  // 1. Default deny catch-all
  assert.match(rules, /match \s*\/\{document=\*\*\}[\s\S]*allow read, write: if false;/);

  // 2. Admin documents cannot be listed or written by clients
  assert.match(rules, /match \/admins\/\{adminId\}[\s\S]*allow list, write: if false;/);

  // 3. Public users cannot be enumerated and verification flags cannot be self-granted on create
  assert.match(rules, /match \/users\/\{userId\}[\s\S]*allow list: if false;/);
  assert.match(rules, /incoming\(\)\.verifiedStudent == false/);
  assert.match(rules, /incoming\(\)\.verifiedTeacher == false/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(\['name', 'city', 'area', 'updatedAt'\]\)/);

  // 4. Private PII subcollection restricts reads/writes to owner or admin
  assert.match(rules, /match \/private\/\{docId\}[\s\S]*isOwner\(userId\) \|\| isAdmin\(\)/);

  // 5. Saved bookmarks lock updates and restrict owner
  assert.match(rules, /match \/saved\/\{listingId\}[\s\S]*allow update: if false;/);

  // 6. Book listings mirror enforces Free/Donate price == 0 and valid categories
  assert.match(rules, /\(data\.listingType != 'Free\/Donate' \|\| data\.pricePkr == 0\)/);
  assert.match(rules, /data\.category in \['School Books'/);
});

test('firebase-blueprint.json defines expected PII-separated entities and collection bindings', () => {
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
    entities: Record<string, { required: string[] }>;
    firestore: Record<string, { schema: { $ref: string } }>;
  };

  assert.ok(blueprint.entities.PublicUserProfile);
  assert.ok(blueprint.entities.PrivateUserContact);
  assert.ok(blueprint.entities.SavedBookmark);
  assert.ok(blueprint.entities.BookListingMirror);

  // Ensure PublicUserProfile does not expose email or phone fields
  const publicProps = Object.keys((blueprint.entities.PublicUserProfile as any).properties ?? {});
  assert.equal(publicProps.includes('email'), false);
  assert.equal(publicProps.includes('phone'), false);

  assert.equal(blueprint.firestore['/users/{userId}'].schema.$ref, '#/entities/PublicUserProfile');
  assert.equal(blueprint.firestore['/users/{userId}/private/{docId}'].schema.$ref, '#/entities/PrivateUserContact');
  assert.equal(blueprint.firestore['/users/{userId}/saved/{listingId}'].schema.$ref, '#/entities/SavedBookmark');
  assert.equal(blueprint.firestore['/listings/{listingId}'].schema.$ref, '#/entities/BookListingMirror');
});
