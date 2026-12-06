# Nevx Store Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: All paths outside explicitly allowed collections deny read and write access (`match /{document=**} { allow read, write: if false; }`).
2. **PII Isolation**: `/users/{userId}` stores only public display name, city, area, and institution status. Email addresses and private account details live strictly under `/users/{userId}/private/info` and are readable/writable only by `request.auth.uid == userId` (or verified admin). Seller phone numbers are NEVER stored in Firestore.
3. **Self-Role Escalation Prevention**: Users creating `/users/{userId}` must start with `verifiedStudent == false` and `verifiedTeacher == false`, and may not mutate those verification flags client-side.
4. **Verified Auth Requirement**: All Firestore writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Path & Payload Bounds**: Every document ID matches `^[a-zA-Z0-9_\\-]+$` with length <= 128, and every string field enforces explicit `.size()` boundaries matching `firebase-blueprint.json`.
6. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and cannot change on update. `sellerUid` / `uid` cannot change on update.
7. **Terminal State Locking**: Once a listing reaches `sold`, `given`, `exchanged`, or `deleted`, non-admin clients cannot reopen or modify it.
8. **Secure List Queries**: `allow list` on `/listings/{listingId}` explicitly verifies `resource.data.visibility == 'public'` (or ownership `resource.data.sellerUid == request.auth.uid`), never delegating filtering solely to the client.

## 2. Adversarial "Dirty Dozen" Test Payloads
1. **Shadow Verification Field**: Creating `/users/u1` with `{ ..., verifiedStudent: true }` -> `PERMISSION_DENIED`.
2. **Unverified Email Token**: Write attempt with `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **PII Cross-User Read**: Reading `/users/u2/private/info` as `u1` -> `PERMISSION_DENIED`.
4. **Ghost Field Injection**: Creating `/listings/l1` with extra field `featured: true` -> `PERMISSION_DENIED`.
5. **Identity Spoofing**: Creating `/listings/l1` with `sellerUid: "other_user"` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Writing `/listings/<200-char-invalid-id$>` -> `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: Creating `/listings/l1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
8. **Immutable Owner Mutation**: Updating `sellerUid` on an existing listing -> `PERMISSION_DENIED`.
9. **Terminal State Bypass**: Non-admin changing `status: 'sold'` back to `status: 'active'` -> `PERMISSION_DENIED`.
10. **Free/Donate Price Tampering**: Creating `listingType: 'Free/Donate'` with `pricePkr: 1500` -> `PERMISSION_DENIED`.
11. **Oversized String Exhaustion**: Title longer than 120 chars or city longer than 60 chars -> `PERMISSION_DENIED`.
12. **Blanket Private Listing Scrape**: Listing `/listings` where `visibility == 'group'` as non-owner -> `PERMISSION_DENIED`.
