# TOM CREWING — Security Specification (Phase 0)

## Data Invariants
1. **Authentication & Email Verification**: All operational collections (`vessels`, `ports`, `crew`, `voyages`, `cargo_manifests`, `passenger_manifests`, `admins`) require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **Ownership & Multi-Device Sync Integrity**: Every created operational record MUST set `ownerId == request.auth.uid`, `createdAt == request.time`, and `updatedAt == request.time`. On update, `ownerId` and `createdAt` are strictly immutable (`incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt`) and `updatedAt == request.time`.
3. **Strict Schema & No Shadow Fields**: Every document write passes `isValid[Entity](incoming())` enforcing `keys().hasAll(...)` and `keys().hasOnly(...)`, string length bounds, numeric non-negative bounds, and enum allowlists.
4. **Path Hardening**: All document IDs in `get`, `create`, `update`, and `delete` must match `^[a-zA-Z0-9_\\-]+$` and length `<= 128`.
5. **Query Security**: `allow list` never uses `get()` or `exists()` and enforces `isSuperAdminToken() || (isVerifiedUser() && resource.data.ownerId == request.auth.uid)`.

## Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `request.auth == null` reading or writing `/vessels/v1`.
2. **Unverified Email Spoof**: `request.auth.token.email == 'pideksaarsy1206@gmail.com'` with `email_verified: false`.
3. **Shadow Field Injection**: Creating a vessel with extra `{ isAdmin: true }` or `{ shadowFlag: 1 }`.
4. **Owner Spoofing on Create**: Creating cargo manifest with `ownerId: 'other-user-uid'`.
5. **Owner Hijack on Update**: Updating a voyage to change `ownerId` to another UID.
6. **Timestamp Forgery on Create**: Creating a port with client-supplied `createdAt` not equal to `request.time`.
7. **Immutable CreatedAt Mutation**: Updating `passenger_manifests` while altering `createdAt`.
8. **ID Poisoning**: Creating `/vessels/bad$$id!with_200_chars...` failing `isValidId()`.
9. **Oversized String Exhaustion**: Creating cargo manifest with `cargoDescription` of 5,000 characters (`> 160`).
10. **Negative Numeric Integrity Bypass**: Creating cargo manifest with `weightTons: -50` or `freightCost: -1000`.
11. **Invalid Enum Status**: Setting `boardingStatus: 'HackedStatus'` on `passenger_manifests`.
12. **Privilege Escalation on `/admins`**: Non-super-admin attempting to write `/admins/{uid}` with `role: 'admin'`.
