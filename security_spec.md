# Security Specification — Agri Lakshya ICAR T-3 / T-4 Mock Test Portal

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped coaching owner (`hariomkumar2425@gmail.com` with `email_verified == true`) or verified entries in `/admins/{uid}` can create, edit, publish, or delete mock tests, questions, portal social/payment settings, or approve/reject paid enrollments.
2. **Paid Content Isolation**: Unauthenticated users and un-enrolled students can list/get published `/tests/{testId}` metadata (to see free and paid tests in the catalog), but `/tests/{testId}/questions/{questionId}` strictly enforces the Master Gate: questions are readable ONLY if the parent test is `isPublished == true && accessType == 'free'`, OR the user is an Admin, OR the signed-in user has an `approved` `/enrollments/{uid}_{testId}` document.
3. **PII Isolation**: `/enrollments/{enrollmentId}` (contains `userEmail`) and `/attempts/{attemptId}` are strictly readable only by the owning `userId == request.auth.uid` or `isAdmin()`.
4. **Enrollment Integrity**: A student creating an enrollment request MUST set `userId == request.auth.uid`, `status == 'pending'`, `enrollmentId == request.auth.uid + '_' + testId`, `createdAt == request.time`, and reference an existing `tests/{testId}` document. Only an Admin can transition `status` (`pending` -> `approved` | `rejected`).
5. **Immutable Audit Timestamps & Owners**: `createdAt`, `createdBy`, `userId`, and `testId` cannot be changed after creation. `updatedAt` must always equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Admin Escalation**: Non-admin user writes `/admins/{uid}` with `{ role: 'admin' }`.
2. **Email Spoofing**: Token with `email: 'hariomkumar2425@gmail.com'` and `email_verified: false` attempts to create a test in `/tests/t1`.
3. **Self-Approved Paid Enrollment**: Student creates `/enrollments/uid_t2` with `{ status: 'approved' }` instead of `'pending'`.
4. **Enrollment Status Hijack**: Student updates their own `/enrollments/uid_t2` from `'pending'` to `'approved'`.
5. **Paid Question Scraping**: Unenrolled student calls `getDocs` on `/tests/paid_test_1/questions`.
6. **Unpublished Test Leak**: Student calls `getDoc` on `/tests/draft_test_1` where `isPublished == false`.
7. **PII Cross-Read**: Student A attempts `getDoc` or `list` on `/enrollments` belonging to Student B.
8. **Shadow Field Injection**: Admin or Student injects an extra field `{ isFeaturedHack: true }` into `/tests/t1` or `/enrollments/uid_t2`.
9. **ID Poisoning**: User attempts to write to `/tests/../../../etc/passwd` or a 500-char ID violating `isValidId()`.
10. **Timestamp Forgery**: Student creates `/attempts/a1` with backdated `createdAt: Timestamp(2020-01-01)`.
11. **Orphan Question Creation**: Admin attempts to create `/tests/nonexistent_test/questions/q1` when parent test does not exist.
12. **Attempt Score Tampering**: Student attempts to `update` `/attempts/a1` after submission to inflate `score` from `42` to `99`.
