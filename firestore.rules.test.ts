/**
 * GymMate Firestore Security Rules Adversarial Test Specification
 * Covers the Dirty Dozen payloads across Identity, Integrity, and State invariants.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'PII Leak Attempt on /users/{userId}',
    collection: '/users/userA',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Non-owner userB cannot read private user documents containing email PII.',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on /publicProfiles/{userId}',
    collection: '/publicProfiles/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Extra ghost key isAdmin: true is rejected by hasOnly() validation blueprint.',
  },
  {
    id: 3,
    name: 'Unverified Email Write on /workouts/{workoutId}',
    collection: '/workouts/w1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerified() mandates request.auth.token.email_verified == true on writes.',
  },
  {
    id: 4,
    name: 'Identity Spoofing on /workouts/{workoutId}',
    collection: '/workouts/w1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'userId must match request.auth.uid.',
  },
  {
    id: 5,
    name: 'Manipulated Volume Cheat on /workouts/{workoutId}',
    collection: '/workouts/w1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'totalVolume > 250000 is rejected by numeric volumetric bounds.',
  },
  {
    id: 6,
    name: 'Timestamp Spoofing on /workouts/{workoutId}',
    collection: '/workouts/w1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'createdAt must equal request.time.',
  },
  {
    id: 7,
    name: 'Duplicate Competition Score Log Update',
    collection: '/competitions/c1/scoreLogs/w1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'scoreLogs are immutable (allow update, delete: if false).',
  },
  {
    id: 8,
    name: 'Forged Score Log Without Existing Workout',
    collection: '/competitions/c1/scoreLogs/fakeWorkoutId',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'exists(/workouts/workoutId) and matching totalVolume/dayKey are verified via get().',
  },
  {
    id: 9,
    name: 'Unauthorized Private Competition Join',
    collection: '/competitions/c1/participants/userB',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Private competitions require creatorId match or existing competitionInvite.',
  },
  {
    id: 10,
    name: 'Path Variable ID Poisoning',
    collection: '/workouts/bad$id!with*spaces',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId() enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars.',
  },
  {
    id: 11,
    name: 'Blanket Query Scraping on /notifications',
    collection: '/notifications',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list requires recipientUid == request.auth.uid.',
  },
  {
    id: 12,
    name: 'Friend Request Impersonation',
    collection: '/friendRequests/userA_userC',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'fromUid must match request.auth.uid.',
  },
];
