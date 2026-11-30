# Security Specification — RelaxChiloé Production Firestore Rules

## 1. Data Invariants
1. **Default Deny**: Any unmatched path is strictly denied (`allow read, write: if false`).
2. **PII Isolation**: Private advertiser E-KYC records (`kyc_verifications/{listingId}` containing RUT, ID card, ownerEmail, and transfer receipts) are strictly isolated from public `listings/{listingId}` documents and readable ONLY by the document owner (`ownerId == request.auth.uid`) or verified admin.
3. **Mandatory Moderation Gate**: Non-admin users creating a listing MUST set `status: 'pending'`, `isVerified: false`, `isVIP: false`, `isTop: false`, `age >= 18`, and `ownerId == request.auth.uid`. Non-admins cannot self-approve, self-verify, or grant themselves VIP/Top flags.
4. **Master Gate Relational Sync**:
   - A `listings/{listingId}/reviews/{reviewId}` document cannot be created unless the parent `/listings/{listingId}` exists and has `status == 'active'`.
   - A `forum_topics/{topicId}/replies/{replyId}` document cannot be created unless the parent `/forum_topics/{topicId}` exists and has `status == 'visible'`.
   - A `reports/{reportId}` document cannot be created unless `/listings/{listingId}` exists.
   - A `kyc_verifications/{listingId}` document requires the corresponding `/listings/{listingId}` to exist (via `existsAfter` for atomic batch creation with the listing).
5. **No Self-Assigned Roles**: Users creating `/users/{userId}` MUST set `role: 'user'` and cannot update `role` or `email`. Only the bootstrapped owner (`he0bustamante@gmail.com` with `email_verified == true`) can create/modify `/admins/{adminUid}`.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must strictly equal `request.time`.
7. **Immutable Audit Trail**: `/security_logs/{logId}` documents can only be created and read by admins, and can NEVER be modified or deleted by clients.
8. **Secure List Queries**: Zero `get()` or `exists()` calls inside any `allow list` block; all `allow list` rules explicitly validate `resource.data` fields or `isBootstrappedAdmin()`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Self-Approval Listing Bypass**: Regular user creates `/listings/ad-1` with `{ status: "active", isVerified: true, isVIP: true }`.
2. **Underage Advertiser Bypass**: Regular user creates `/listings/ad-2` with `{ age: 17, status: "pending" }`.
3. **Shadow Field Injection on Listing Create**: Regular user creates `/listings/ad-3` with valid fields plus `{ adminOverride: true }`.
4. **Identity Spoofing on Listing Create**: User A (`uid: "userA"`) creates `/listings/ad-4` with `{ ownerId: "userB" }`.
5. **Self-VIP Privilege Escalation on Update**: Owner updates `/listings/ad-1` with `{ isVIP: true, updatedAt: serverTimestamp() }`.
6. **PII Snooping on E-KYC**: User B attempts `get` on `/kyc_verifications/ad-1` owned by User A.
7. **Self-Approval on E-KYC**: Owner updates `/kyc_verifications/ad-1` with `{ kycStatus: "approved" }`.
8. **Self-Admin Role Escalation**: User A creates `/users/userA` with `{ role: "admin" }`.
9. **Spoofed Unverified Admin Email**: Attacker with `{ email: "he0bustamante@gmail.com", email_verified: false }` attempts to list `/kyc_verifications`.
10. **Orphaned Review on Non-Existent or Pending Listing**: User creates `/listings/nonexistent/reviews/rev-1`.
11. **Terminal State Mutation on Resolved Report**: Non-admin or user tries to update `/reports/rep-1` after `status == "resolved"`, or user tries to resolve their own report.
12. **Resource Poisoning / Oversized Document ID or String**: Attacker attempts create on `/listings/bad$id..1234` or sets `title` to a 5,000-character string or `photos` array of 25 items.
