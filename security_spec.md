# Candy Store Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Identity & Email Verification**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Self-Assigned Roles**: Users creating `/users/{userId}` can only create with `role == "CUSTOMER"` and can never modify `role` or `uid`. Admins cannot be created by non-admins.
4. **Vendor Isolation & Approval**: Vendors are keyed by `request.auth.uid` (`/vendors/{uid}`), must start as `status == "PENDING"`, and only `APPROVED` vendors (checked via `get()`) or admins can create products.
5. **Catalog Visibility**: Unauthenticated and customer `list`/`get` queries on `/products` only return `status == "ACTIVE"` documents; `DRAFT` and `ARCHIVED` products are only visible to the owning vendor or an admin.
6. **PII Isolation**: User email/phone live in `/users/{userId}/private/info` and delivery addresses live in `/users/{userId}/addresses/{addressId}`; both are strictly restricted to owner or admin.
7. **Order & Subcollection Integrity**: Line items are stored in `/orders/{orderId}/items/{itemId}` (no unbounded arrays) and inherit ownership via `get()` on the parent `/orders/{orderId}` doc.
8. **Terminal State Locking**: Once an order reaches `DELIVERED`, `CANCELLED`, or `REFUNDED`, non-admin users cannot mutate it.
9. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on User Create**: `POST /users/{uid}` with `{ uid, name: "Attacker", role: "ADMIN", createdAt: serverTimestamp(), updatedAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
2. **Ghost Field Injection (Shadow Update)**: `UPDATE /users/{uid}` with `{ name: "Bob", isVerified: true, updatedAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Request with `request.auth.token.email == "hustenisama@gmail.com"` and `email_verified == false` attempting admin write -> `PERMISSION_DENIED`.
4. **PII Cross-User Read**: Authenticated User B reading `/users/{userA}/private/info` or `/users/{userA}/addresses/{addrId}` -> `PERMISSION_DENIED`.
5. **Unapproved Vendor Product Create**: Vendor with `status == "PENDING"` creating `/products/{prodId}` -> `PERMISSION_DENIED`.
6. **Vendor Self-Approval**: Vendor updating `/vendors/{uid}` with `{ status: "APPROVED", updatedAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
7. **Draft Product Leak**: Customer listing `/products` without `where("status", "==", "ACTIVE")` or reading another vendor's `DRAFT` product -> `PERMISSION_DENIED`.
8. **Oversized Path ID Poisoning**: Creating `/products/${"a".repeat(200)}` or `/products/invalid$id` -> `PERMISSION_DENIED`.
9. **Array Overflow / Type Poisoning on Product Images**: Creating `/products/{id}` with `images: []` or `images: [123]` or `images.length > 8` -> `PERMISSION_DENIED`.
10. **Cart Hijacking**: User B creating `/users/{userA}/cart/{prodId}` or referencing nonexistent `productId` -> `PERMISSION_DENIED`.
11. **Order Terminal State Bypass**: Customer updating `/orders/{orderId}` after `status == "DELIVERED"` -> `PERMISSION_DENIED`.
12. **Timestamp Spoofing**: Creating `/orders/{orderId}` with client-supplied past/future timestamp instead of `request.time` -> `PERMISSION_DENIED`.
