# Anchor — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. Every document under `/users/{userId}`, `/users/{userId}/habits/{habitId}`, and `/users/{userId}/monthLogs/{monthKey}` belongs exclusively to the verified authenticated user whose `request.auth.uid == userId`.
2. Unverified accounts (`email_verified != true`) and unauthenticated clients cannot read or write any document.
3. Collection-wide listing of `/users` is denied to prevent enumeration.
4. Subcollection writes (`habits`, `monthLogs`) require the parent `/users/{userId}` document to exist (`existsAfter`).
5. `ownerId`, `createdAt`, and `monthKey` are immutable after creation; timestamps must equal `request.time`.
6. Every document uses strict key allowlisting (`hasAll` + `hasOnly` in validation helper and `affectedKeys().hasOnly()` on update) to prevent shadow fields.
7. Every string and map field enforces explicit `.size()` bounds to prevent resource exhaustion.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-user read**: User B attempts `get /users/userA/habits/h1` -> DENIED.
2. **Cross-user list**: User B attempts `list /users/userA/habits` -> DENIED.
3. **Unverified email spoof**: User with `email_verified: false` attempts `create /users/userA` -> DENIED.
4. **Owner spoofing**: User A creates habit with `ownerId: "userB"` -> DENIED.
5. **Shadow field injection**: User A updates habit with extra field `isAdmin: true` -> DENIED.
6. **Immutable field hijack**: User A updates `monthLogs/2026-12` changing `monthKey` to `"2027-01"` -> DENIED.
7. **Client timestamp forgery**: User A creates habit with `createdAt: "2020-01-01"` -> DENIED.
8. **ID poisoning**: User A creates habit with 200-char ID or invalid characters `bad/id$` -> DENIED.
9. **String overflow**: User A creates habit with 500-char `name` (max 80) -> DENIED.
10. **Invalid category enum**: User A sets `category: "superadmin"` -> DENIED.
11. **Map flooding**: User A writes `hardDays` with 50 keys (max 31) -> DENIED.
12. **Blanket users enumeration**: User A attempts `list /users` -> DENIED.
