# GymMate Security Specification

## 1. Data Invariants
1. **Identity Integrity & Verified Auth**: All writes require `request.auth != null` and `request.auth.token.email_verified == true`. Author/owner IDs (`uid`, `userId`, `creatorId`, `fromUid`, `senderUid`) must equal `request.auth.uid` on creation and remain immutable on update.
2. **PII Isolation**: Private user data (`email`, settings) lives exclusively in `/users/{userId}` and is readable/writable only by `request.auth.uid == userId`. Public profiles (`/publicProfiles/{userId}`) contain zero PII.
3. **Unique Usernames**: `/usernames/{usernameLower}` enforces one-to-one unique handle reservation via `!exists(...)` on create and strict owner-only deletion.
4. **Workout Bounds & Anti-Cheat**: `/workouts/{workoutId}` enforces strict numeric bounds (`30 <= durationSeconds <= 21600`, `1 <= totalSets <= 200`, `1 <= totalReps <= 2000`, `0 <= totalVolume <= 250000`, `1 <= exerciseCount <= 30`) and server timestamp (`createdAt == request.time`).
5. **Competition Score Integrity**: `/competitions/{competitionId}/scoreLogs/{workoutId}` uses the workout document ID as its deterministic key, enforces `allow update, delete: if false`, verifies the user is a participant in the competition, and verifies via `get()` that `/workouts/{workoutId}` exists and belongs to `request.auth.uid`.
6. **Master Gate for Competition Participants**: Joining a private competition requires either being the creator or holding an existing invite `/competitionInvites/{competitionId}_{uid}`.
7. **Atomic Likes & Comments**: Post likes and comments require verifying parent post existence and strict `affectedKeys().hasOnly(...)` on counter updates.
8. **Secure List Queries**: Every `allow list` rule enforces `resource.data` ownership/visibility rules directly in Firestore Rules without delegating filtering to client queries.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **PII Leak Attempt**: Non-owner `userB` reads `/users/userA` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection**: `userA` creates `/publicProfiles/userA` with an extra ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/workouts/w1` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Workout**: `userB` creates `/workouts/w1` with `userId: "userA"` -> `PERMISSION_DENIED`.
5. **Manipulated Volume Cheat**: `userA` creates `/workouts/w1` with `totalVolume: 9999999` -> `PERMISSION_DENIED`.
6. **Timestamp Spoofing**: `userA` creates `/workouts/w1` with a backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
7. **Duplicate Competition Score Log**: `userA` attempts to overwrite or update `/competitions/c1/scoreLogs/w1` -> `PERMISSION_DENIED`.
8. **Forged Score Log Without Workout**: `userA` creates `/competitions/c1/scoreLogs/fakeWorkoutId` when `/workouts/fakeWorkoutId` does not exist -> `PERMISSION_DENIED`.
9. **Unauthorized Private Competition Join**: `userB` attempts to join private `/competitions/c1/participants/userB` without an invitation -> `PERMISSION_DENIED`.
10. **Path Variable ID Poisoning**: `userA` writes `/workouts/bad$id!with*spaces` -> `PERMISSION_DENIED`.
11. **Blanket Query Scraping**: `userB` lists `/notifications` without `where('recipientUid', '==', 'userB')` -> `PERMISSION_DENIED`.
12. **Friend Request Impersonation**: `userB` creates `/friendRequests/userA_userC` with `fromUid: "userA"` -> `PERMISSION_DENIED`.
