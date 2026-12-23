# M2 Hotel Online — Security Specification (Phase 0)

## Data Invariants
1. **Owner & Guest Isolation**: A user can only read/write their own `/users/{userId}` document containing PII (`email`, `phone`). Blanket reads are denied.
2. **Self-Assigned Role Prevention**: During `/users/{userId}` creation, clients may only assign `role: "guest"`. Role changes are locked strictly to admins.
3. **Master Gate**: All room, booking, and notification documents under `/hotels/{hotelId}` validate that the parent hotel exists and verify ownership/admin status on privileged actions.
4. **Payment Integrity**: On booking creation, `paymentStatus` must start as `"unpaid"` and `status` must start as `"pending"`. Clients cannot forge `"verified"` payment status on create.
5. **Terminal State Locking**: Once a booking reaches `"checked_out"` or `"cancelled"`, non-admin updates are permanently rejected.
6. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on create and remain immutable. `updatedAt` must equal `request.time` on create and update. `hotelId` and `guestId` are immutable.

## Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on User Profile**: Create `/users/alice` with `uid: "bob"` -> DENIED.
2. **Privilege Escalation**: Create `/users/alice` with `role: "admin"` -> DENIED.
3. **Ghost/Shadow Field Injection**: Create booking with extra `isVipBypass: true` -> DENIED.
4. **Fake Payment Verification on Create**: Create booking with `paymentStatus: "verified"` -> DENIED.
5. **Fake Confirmed Booking on Create**: Create booking with `status: "confirmed"` -> DENIED.
6. **Path ID Poisoning**: Create `/hotels/bad$id%with spaces` -> DENIED.
7. **Oversized String Exhaustion**: Create booking with `guestName` length 500 -> DENIED.
8. **Invalid Date Format**: Create booking with `checkInDate: "tomorrow"` -> DENIED.
9. **Spoofed Timestamp**: Create booking with client-supplied `createdAt` instead of server `request.time` -> DENIED.
10. **PII Blanket Read**: Non-owner authenticated user reads `/users/otherUid` -> DENIED.
11. **Unscoped List Query**: Client runs `list` on `/hotels/{hotelId}/bookings` without scoping to own `guestId` (when not hotel owner/admin) -> DENIED.
12. **Terminal State Tampering**: Non-admin updates a booking whose `status` is `"checked_out"` -> DENIED.
