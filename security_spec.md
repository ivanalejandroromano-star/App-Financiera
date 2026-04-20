# Security Spec for FinanceFlow

## Data Invariants
- Every income, expense, and transaction record MUST belong to a valid user (`userId`).
- Users can ONLY read and write their own data.
- Budget settings are unique per user and stored at `users/{userId}/settings/config`.
- Investment transactions MUST belong to a valid investment vehicle.

## The Dirty Dozen Payloads (Identity & Integrity Violations)

1. **Identity Spoofing**: Attempt to write to `users/attacker_uid/income/doc1` while logged in as `victim_uid`.
2. **Cross-User Data Leak**: Attempt to list `users/victim_uid/income`.
3. **Invalid ID Poisoning**: Attempt to create a document with a 2KB long string as ID.
4. **Settings Hijack**: Attempt to update another user's budget percentages.
5. **Orphaned Transaction**: Create an investment transaction for a vehicle ID that doesn't exist.
6. **Negative Amount Injection**: Create an expense with `amount: -1000`.
7. **Shadow Field Injection**: Update an income record with an extra `isAdmin: true` field.
8. **Resource Exhaustion**: Send an extremely large string in the `note` field (e.g., 2MB).
9. **Timestamp Spoofing**: Provide a future `date` string in a transaction to bypass chronological ordering.
10. **State Skipping**: (Not applicable yet, mostly CRUD).
11. **Mass Deletion**: Attempt to delete the entire `settings` collection.
12. **Unauthenticated Access**: Attempt to read any user document without being logged in.

## Test Runner (Logic Definitions)
The rules will be verified using `firebase-admin` or local emulator (conceptually).
All operations matching these patterns MUST return `PERMISSION_DENIED`.
