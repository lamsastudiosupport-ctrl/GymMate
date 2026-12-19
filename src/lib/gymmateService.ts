import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ACHIEVEMENTS_CATALOG } from '../data/exercises';
import { db, handleFirestoreError, OperationType } from './firebase';
import { calculateLevelFromXP, estimate1RM, getDayKey, getFriendshipDocId, getPrevDayKey } from './utils';
import type {
  ActivityPost,
  Competition,
  CompetitionInvite,
  CompetitionParticipant,
  CompetitionStatus,
  CompetitionType,
  ExerciseDefinition,
  ExperienceLevel,
  FitnessGoal,
  FriendRequest,
  Friendship,
  MuscleGroup,
  NotificationItem,
  NotificationType,
  PersonalRecord,
  PostComment,
  PublicProfile,
  RoutineExerciseItem,
  UserAccount,
  UserAchievement,
  WeightUnit,
  WorkoutExerciseLog,
  WorkoutRoutine,
  WorkoutSession,
} from '../types/gymmate';

function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function fetchUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchPublicProfile(uid: string): Promise<PublicProfile | null> {
  const path = `publicProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', uid));
    return snap.exists() ? (snap.data() as PublicProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const clean = username.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(clean)) return false;
  const path = `usernames/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', clean));
    return !snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function completeUserOnboarding(params: {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  weightUnit: WeightUnit;
}): Promise<void> {
  const usernameTrimmed = params.username.trim();
  const usernameLower = usernameTrimmed.toLowerCase();
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'usernames', usernameLower), {
    uid: params.uid,
    username: usernameTrimmed,
    createdAt: now,
  });

  batch.set(doc(db, 'users', params.uid), {
    uid: params.uid,
    email: params.email,
    username: usernameTrimmed,
    usernameLower,
    displayName: params.displayName.trim() || usernameTrimmed,
    bio: params.bio.trim(),
    avatarUrl: params.avatarUrl || 'cobalt',
    fitnessGoal: params.fitnessGoal,
    experienceLevel: params.experienceLevel,
    weightUnit: params.weightUnit,
    defaultRestSeconds: 90,
    isPublicProfile: true,
    shareWorkoutsDefault: true,
    showOnGlobalLeaderboard: true,
    notifyFriendRequests: true,
    notifyCompetitions: true,
    notifyAchievements: true,
    profileCompleted: true,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'publicProfiles', params.uid), {
    uid: params.uid,
    username: usernameTrimmed,
    usernameLower,
    displayName: params.displayName.trim() || usernameTrimmed,
    bio: params.bio.trim(),
    avatarUrl: params.avatarUrl || 'cobalt',
    fitnessGoal: params.fitnessGoal,
    experienceLevel: params.experienceLevel,
    isPublic: true,
    showOnGlobalLeaderboard: true,
    totalWorkouts: 0,
    totalVolume: 0,
    totalDurationSeconds: 0,
    currentStreak: 0,
    longestStreak: 0,
    xp: 0,
    level: 1,
    weeklyWorkouts: 0,
    weeklyVolume: 0,
    monthlyWorkouts: 0,
    monthlyVolume: 0,
    badgesCount: 0,
    lastWorkoutDay: '',
    createdAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateUserSettings(
  uid: string,
  accountUpdates: Partial<UserAccount>,
  publicUpdates: Partial<PublicProfile>
): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.update(doc(db, 'users', uid), {
    ...accountUpdates,
    updatedAt: now,
  });

  batch.update(doc(db, 'publicProfiles', uid), {
    ...publicUpdates,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function deleteUserAccountData(uid: string, usernameLower: string): Promise<void> {
  const refsToDelete = [
    doc(db, 'users', uid),
    doc(db, 'publicProfiles', uid),
    ...(usernameLower ? [doc(db, 'usernames', usernameLower)] : []),
  ];

  // Collect user-owned documents from top-level collections and user subcollections
  const ownedQueries = [
    query(collection(db, 'workouts'), where('userId', '==', uid), limit(500)),
    query(collection(db, 'routines'), where('userId', '==', uid), limit(500)),
    query(collection(db, 'posts'), where('userId', '==', uid), limit(500)),
    query(collection(db, 'notifications'), where('recipientUid', '==', uid), limit(500)),
    query(collection(db, 'users', uid, 'personalRecords'), where('userId', '==', uid), limit(500)),
    query(collection(db, 'users', uid, 'customExercises'), where('userId', '==', uid), limit(500)),
    query(collection(db, 'users', uid, 'achievements'), where('userId', '==', uid), limit(500)),
    query(collection(db, 'users', uid, 'healthMetrics'), where('userId', '==', uid), limit(500)),
  ];

  try {
    const snapshots = await Promise.all(
      ownedQueries.map((q) => getDocs(q).catch(() => null))
    );
    snapshots.forEach((snap) => {
      if (!snap) return;
      snap.docs.forEach((d) => refsToDelete.push(d.ref));
    });

    // Commit in chunks safely below Firestore's 500-operation batch limit
    const CHUNK_SIZE = 400;
    for (let i = 0; i < refsToDelete.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      refsToDelete.slice(i, i + CHUNK_SIZE).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}

export async function fetchUserWorkouts(uid: string, maxItems = 100): Promise<WorkoutSession[]> {
  const path = 'workouts';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(maxItems));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ ...(d.data() as Omit<WorkoutSession, 'id'>), id: d.id }));
    return list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPublicUserWorkouts(uid: string): Promise<WorkoutSession[]> {
  const path = 'workouts';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      where('isPublic', '==', true),
      limit(25)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ ...(d.data() as Omit<WorkoutSession, 'id'>), id: d.id }));
    return list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPersonalRecords(uid: string): Promise<Record<string, PersonalRecord>> {
  const path = `users/${uid}/personalRecords`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const map: Record<string, PersonalRecord> = {};
    snap.docs.forEach((d) => {
      const data = d.data() as PersonalRecord;
      map[data.exerciseId] = data;
    });
    return map;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserRoutines(uid: string): Promise<WorkoutRoutine[]> {
  const path = 'routines';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ ...(d.data() as Omit<WorkoutRoutine, 'id'>), id: d.id }));
    return list.sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveWorkoutRoutine(params: {
  uid: string;
  routineId?: string;
  name: string;
  description: string;
  targetMuscles: MuscleGroup[];
  exercises: RoutineExerciseItem[];
  estimatedMinutes: number;
}): Promise<string> {
  const id = params.routineId || createId('rtn');
  const path = `routines/${id}`;
  const now = serverTimestamp();
  const safeName = (params.name.trim() || 'Workout Routine').slice(0, 80);
  const safeDesc = params.description.trim().slice(0, 300);
  const safeMuscles = params.targetMuscles.slice(0, 10);
  const safeExercises = params.exercises.slice(0, 25);
  const safeMinutes = Math.min(240, Math.max(5, Math.round(Number(params.estimatedMinutes) || 45)));
  try {
    if (params.routineId) {
      await updateDoc(doc(db, 'routines', id), {
        name: safeName,
        description: safeDesc,
        targetMuscles: safeMuscles,
        exercises: safeExercises,
        estimatedMinutes: safeMinutes,
        updatedAt: now,
      });
    } else {
      await setDoc(doc(db, 'routines', id), {
        userId: params.uid,
        name: safeName,
        description: safeDesc,
        targetMuscles: safeMuscles,
        exercises: safeExercises,
        estimatedMinutes: safeMinutes,
        createdAt: now,
        updatedAt: now,
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteWorkoutRoutine(routineId: string): Promise<void> {
  const path = `routines/${routineId}`;
  try {
    await deleteDoc(doc(db, 'routines', routineId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchCustomExercises(uid: string): Promise<ExerciseDefinition[]> {
  const path = `users/${uid}/customExercises`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as {
        name: string;
        muscleGroup: MuscleGroup;
        equipment: string;
        instructions: string;
        description?: string;
      };
      return {
        id: d.id,
        name: data.name,
        muscleGroup: data.muscleGroup,
        secondaryMuscles: [],
        equipment: data.equipment,
        difficulty: 'Intermediate',
        instructions: [data.instructions],
        tips: 'Custom exercise added to your library.',
        imageUrl: '/src/assets/images/gymmate_hero_arena_1797585717990.jpg',
        isCustom: true,
        ...(data.description ? { description: data.description } : {}),
        highlightRegions: [data.muscleGroup.toLowerCase().replace(' ', '_')],
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createCustomExercise(params: {
  uid: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  instructions: string;
  description?: string;
}): Promise<string> {
  const id = createId('ex');
  const path = `users/${params.uid}/customExercises/${id}`;
  const safeDescription = (params.description || '').trim().slice(0, 300);
  try {
    await setDoc(doc(db, 'users', params.uid, 'customExercises', id), {
      userId: params.uid,
      name: params.name.trim(),
      muscleGroup: params.muscleGroup,
      equipment: params.equipment.trim(),
      instructions: params.instructions.trim(),
      ...(safeDescription ? { description: safeDescription } : {}),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchUserAchievements(uid: string): Promise<UserAchievement[]> {
  const path = `users/${uid}/achievements`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserAchievement);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function evaluateAndUnlockAchievements(params: {
  uid: string;
  profile: PublicProfile;
  existingAchievements: UserAchievement[];
  friendsCount: number;
  competitionsJoined: number;
  prsCount: number;
}): Promise<UserAchievement[]> {
  const unlockedIds = new Set(params.existingAchievements.map((a) => a.achievementId));
  const metrics = {
    totalWorkouts: params.profile.totalWorkouts,
    currentStreak: params.profile.currentStreak,
    totalVolume: params.profile.totalVolume,
    friendsCount: params.friendsCount,
    competitionsJoined: params.competitionsJoined,
    prsCount: params.prsCount,
  };

  const newlyUnlocked: UserAchievement[] = [];
  let bonusXp = 0;

  for (const def of ACHIEVEMENTS_CATALOG) {
    if (unlockedIds.has(def.id)) continue;
    if (metrics[def.metricKey] >= def.targetValue) {
      try {
        await setDoc(doc(db, 'users', params.uid, 'achievements', def.id), {
          userId: params.uid,
          achievementId: def.id,
          title: def.title,
          description: def.description,
          xpReward: def.xpReward,
          unlockedAt: serverTimestamp(),
        });

        await createNotification({
          recipientUid: params.uid,
          senderUid: params.uid,
          senderUsername: params.profile.username,
          type: 'achievement',
          title: `Achievement Unlocked: ${def.title}`,
          body: `${def.description} (+${def.xpReward} XP)`,
          relatedId: def.id,
        });

        bonusXp += def.xpReward;
        newlyUnlocked.push({
          userId: params.uid,
          achievementId: def.id,
          title: def.title,
          description: def.description,
          xpReward: def.xpReward,
          unlockedAt: Timestamp.now(),
        });
      } catch (err) {
        console.warn('Achievement sync skipped:', err);
      }
    }
  }

  if (bonusXp > 0) {
    const newXp = params.profile.xp + bonusXp;
    const { level } = calculateLevelFromXP(newXp);
    await updateDoc(doc(db, 'publicProfiles', params.uid), {
      xp: newXp,
      level,
      badgesCount: params.existingAchievements.length + newlyUnlocked.length,
      updatedAt: serverTimestamp(),
    });
  }

  return newlyUnlocked;
}

export async function saveWorkoutSession(params: {
  uid: string;
  account: UserAccount;
  profile: PublicProfile;
  title: string;
  notes: string;
  description?: string;
  routineId: string;
  durationSeconds: number;
  exercises: WorkoutExerciseLog[];
  existingPRs: Record<string, PersonalRecord>;
  isPublic: boolean;
  shareToFeed: boolean;
  feedCaption?: string;
  joinedCompetitions: Competition[];
}): Promise<{
  workoutId: string;
  prsSet: number;
  xpEarned: number;
  syncedCompetitions: number;
}> {
  const workoutId = createId('wrk');
  const dayKey = getDayKey(new Date());
  const cleanedExercises: WorkoutExerciseLog[] = params.exercises
    .slice(0, 30)
    .map(({ supersetGroup, ...ex }) => ({
      ...ex,
      ...(supersetGroup ? { supersetGroup } : {}),
      notes: (ex.notes || '').trim().slice(0, 200),
      sets: ex.sets
        .filter((s) => s.completed && Number.isFinite(Number(s.reps)) && Number(s.reps) > 0)
        .map((s) => ({
          ...s,
          weight: Math.max(0, Number.isFinite(Number(s.weight)) ? Number(s.weight) : 0),
          reps: Math.max(1, Math.round(Number(s.reps))),
        })),
    }))
    .filter((ex) => ex.sets.length > 0);

  if (cleanedExercises.length === 0) {
    throw new Error('Complete at least one set with reps greater than 0 before saving.');
  }

  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let prsSet = 0;

  const prUpdates: Array<{
    exerciseId: string;
    exerciseName: string;
    maxWeight: number;
    bestReps: number;
    bestVolume: number;
    estimated1RM: number;
    description?: string;
    isNew: boolean;
  }> = [];

  for (const ex of cleanedExercises) {
    let exBestWeight = 0;
    let exBestReps = 0;
    let exVolume = 0;
    let exBest1RM = 0;

    for (const s of ex.sets) {
      totalSets += 1;
      totalReps += s.reps;
      const setVol = Math.round(s.weight * s.reps * 10) / 10;
      totalVolume += setVol;
      exVolume += setVol;
      const est1rm = estimate1RM(s.weight, s.reps);
      if (s.weight > exBestWeight) exBestWeight = s.weight;
      if (s.reps > exBestReps) exBestReps = s.reps;
      if (est1rm > exBest1RM) exBest1RM = est1rm;
    }

    const prev = params.existingPRs[ex.exerciseId];
    const beatPR =
      !prev || exBestWeight > prev.maxWeight || exBest1RM > prev.estimated1RM;
    if (beatPR && exBestWeight > 0) {
      prsSet += 1;
      ex.sets.forEach((s) => {
        if (s.weight === exBestWeight) s.isPR = true;
      });
      const prNote = (ex.notes || '').trim().slice(0, 300);
      prUpdates.push({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        maxWeight: Math.max(exBestWeight, prev?.maxWeight || 0),
        bestReps: Math.max(exBestReps, prev?.bestReps || 1),
        bestVolume: Math.max(Math.round(exVolume), prev?.bestVolume || 0),
        estimated1RM: Math.max(exBest1RM, prev?.estimated1RM || 0),
        ...(prNote ? { description: prNote } : prev?.description ? { description: prev.description.slice(0, 300) } : {}),
        isNew: !prev,
      });
    }
  }

  const safeTitle = (params.title.trim() || 'Gym Session').slice(0, 100);
  const safeDuration = Math.min(21600, Math.max(30, Math.round(Number(params.durationSeconds) || 30)));
  const safeVolume = Math.min(250000, Math.max(0, Math.round(totalVolume)));
  const safeTotalSets = Math.min(200, Math.max(1, totalSets));
  const safeTotalReps = Math.min(2000, Math.max(1, totalReps));
  const safePrsCount = Math.min(30, Math.max(0, prsSet));
  const xpEarned = Math.min(1000, Math.max(25, 50 + safeTotalSets * 5 + safePrsCount * 30));
  const exerciseIds = Array.from(new Set(cleanedExercises.map((e) => e.exerciseId))).slice(0, 30);

  const safeWorkoutDesc = (params.description || '').trim().slice(0, 500);
  // 1. Persist workout session first so competition scoreLogs can validate it via get()
  try {
    await setDoc(doc(db, 'workouts', workoutId), {
      userId: params.uid,
      routineId: (params.routineId || '').slice(0, 128),
      title: safeTitle,
      notes: (params.notes || '').trim().slice(0, 500),
      ...(safeWorkoutDesc ? { description: safeWorkoutDesc } : {}),
      dayKey,
      durationSeconds: safeDuration,
      totalVolume: safeVolume,
      totalSets: safeTotalSets,
      totalReps: safeTotalReps,
      exerciseCount: cleanedExercises.length,
      prsCount: safePrsCount,
      xpEarned,
      isPublic: params.isPublic,
      exerciseIds,
      exercises: cleanedExercises,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `workouts/${workoutId}`);
  }

  // 2. Update Personal Records, Profile Stats, Streak & XP
  const prevDay = params.profile.lastWorkoutDay;
  let newStreak = params.profile.currentStreak;
  if (prevDay === dayKey) {
    newStreak = Math.max(1, newStreak);
  } else if (prevDay === getPrevDayKey(dayKey)) {
    newStreak = newStreak + 1;
  } else {
    newStreak = 1;
  }
  const newLongestStreak = Math.max(params.profile.longestStreak, newStreak);
  const newXp = params.profile.xp + xpEarned;
  const { level: newLevel } = calculateLevelFromXP(newXp);

  const batch = writeBatch(db);
  for (const pr of prUpdates) {
    const prRef = doc(db, 'users', params.uid, 'personalRecords', pr.exerciseId);
    batch.set(prRef, {
      userId: params.uid,
      exerciseId: pr.exerciseId,
      exerciseName: pr.exerciseName,
      maxWeight: pr.maxWeight,
      bestReps: pr.bestReps,
      bestVolume: pr.bestVolume,
      estimated1RM: pr.estimated1RM,
      workoutId,
      ...(pr.description ? { description: pr.description.slice(0, 300) } : {}),
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(doc(db, 'publicProfiles', params.uid), {
    totalWorkouts: Math.min(100000, params.profile.totalWorkouts + 1),
    totalVolume: Math.min(500000000, params.profile.totalVolume + safeVolume),
    totalDurationSeconds: Math.min(500000000, params.profile.totalDurationSeconds + safeDuration),
    currentStreak: Math.min(5000, newStreak),
    longestStreak: Math.min(5000, newLongestStreak),
    xp: Math.min(10000000, newXp),
    level: Math.min(500, newLevel),
    weeklyWorkouts: Math.min(100, params.profile.weeklyWorkouts + 1),
    weeklyVolume: Math.min(5000000, params.profile.weeklyVolume + safeVolume),
    monthlyWorkouts: Math.min(500, params.profile.monthlyWorkouts + 1),
    monthlyVolume: Math.min(20000000, params.profile.monthlyVolume + safeVolume),
    lastWorkoutDay: dayKey,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `publicProfiles/${params.uid}`);
  }

  // 3. Create PR notifications
  if (prsSet > 0 && params.account.notifyAchievements) {
    for (const pr of prUpdates) {
      await createNotification({
        recipientUid: params.uid,
        senderUid: params.uid,
        senderUsername: params.profile.username,
        type: 'personal_record',
        title: `New PR: ${pr.exerciseName}`,
        body: `Hit ${pr.maxWeight} kg (Est. 1RM ${pr.estimated1RM} kg) in ${params.title}.`,
        relatedId: workoutId,
      });
    }
  }

  // 4. Optional Social Post
  if (params.shareToFeed) {
    await createActivityPost({
      uid: params.uid,
      profile: params.profile,
      workoutId,
      workoutTitle: params.title.trim() || 'Gym Session',
      durationSeconds: safeDuration,
      totalVolume: safeVolume,
      totalSets,
      prsCount: prsSet,
      caption: params.feedCaption?.trim() || `Completed ${params.title} — ${totalSets} sets & ${safeVolume.toLocaleString()} kg volume.`,
      ...(safeWorkoutDesc ? { description: safeWorkoutDesc.slice(0, 400) } : {}),
      visibility: params.isPublic ? 'public' : 'friends',
    });
  }

  // 5. Sync workout into every active competition the user participates in
  let syncedCompetitions = 0;
  const nowMs = Date.now();
  for (const comp of params.joinedCompetitions) {
    const startMs = comp.startDate?.toMillis?.() || 0;
    const endMs = comp.endDate?.toMillis?.() || 0;
    if (comp.status === 'completed' || nowMs < startMs || nowMs > endMs) continue;

    try {
      const partSnap = await getDoc(doc(db, 'competitions', comp.id, 'participants', params.uid));
      if (!partSnap.exists()) continue;
      const part = partSnap.data() as CompetitionParticipant;

      let bestExWeight = 0;
      if (comp.type === 'strength' && comp.targetExerciseId) {
        const matched = cleanedExercises.find((e) => e.exerciseId === comp.targetExerciseId);
        if (matched) {
          bestExWeight = Math.max(...matched.sets.map((s) => s.weight), 0);
        }
      }

      const uniqueDays = part.workoutDays.includes(dayKey)
        ? part.workoutDays
        : [...part.workoutDays, dayKey].slice(-90);

      let newScore = part.score;
      let deltaScore = 0;

      if (comp.type === 'consistency') {
        newScore = uniqueDays.length;
        deltaScore = newScore - part.score;
      } else if (comp.type === 'workouts' || comp.type === 'weekly' || comp.type === 'monthly') {
        deltaScore = 1;
        newScore = part.score + 1;
      } else if (comp.type === 'volume') {
        deltaScore = safeVolume;
        newScore = part.score + safeVolume;
      } else if (comp.type === 'strength') {
        const baseline = part.baselineLift > 0 ? part.baselineLift : bestExWeight;
        const bestLift = Math.max(part.bestLift, bestExWeight);
        const improvement = Math.max(0, Math.round((bestLift - baseline) * 10) / 10);
        newScore = Math.max(part.score, improvement);
        deltaScore = Math.max(0, newScore - part.score);
      }

      const compBatch = writeBatch(db);
      compBatch.set(doc(db, 'competitions', comp.id, 'scoreLogs', workoutId), {
        userId: params.uid,
        competitionId: comp.id,
        workoutId,
        deltaScore: Math.max(0, Math.min(250000, deltaScore)),
        workoutVolume: safeVolume,
        workoutDayKey: dayKey,
        bestExerciseWeight: bestExWeight,
        createdAt: serverTimestamp(),
      });

      const updatedBaseline =
        comp.type === 'strength' && part.baselineLift === 0 && bestExWeight > 0
          ? bestExWeight
          : part.baselineLift;
      const updatedBest = Math.max(part.bestLift, bestExWeight);

      compBatch.update(doc(db, 'competitions', comp.id, 'participants', params.uid), {
        score: newScore,
        workoutsLogged: part.workoutsLogged + 1,
        workoutDays: uniqueDays,
        totalVolume: part.totalVolume + safeVolume,
        baselineLift: updatedBaseline,
        bestLift: updatedBest,
        updatedAt: serverTimestamp(),
      });

      await compBatch.commit();
      syncedCompetitions += 1;
    } catch (err) {
      console.warn(`Competition sync failed for ${comp.id}:`, err);
    }
  }

  return { workoutId, prsSet, xpEarned, syncedCompetitions };
}

export async function deleteWorkoutSession(workoutId: string): Promise<void> {
  const path = `workouts/${workoutId}`;
  try {
    await deleteDoc(doc(db, 'workouts', workoutId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Social: Friends, Search, Requests, Feed
// ---------------------------------------------------------------------------

export async function searchUsersByUsername(prefix: string): Promise<PublicProfile[]> {
  const clean = prefix.trim().toLowerCase().replace(/^@/, '');
  const path = 'publicProfiles';
  try {
    const q = clean
      ? query(
          collection(db, path),
          where('isPublic', '==', true),
          where('usernameLower', '>=', clean),
          where('usernameLower', '<=', `${clean}\uf8ff`),
          limit(25)
        )
      : query(collection(db, path), where('isPublic', '==', true), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PublicProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchFriendships(uid: string): Promise<Friendship[]> {
  const path = 'friendships';
  try {
    const q = query(collection(db, path), where('users', 'array-contains', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Friendship, 'id'>), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchFriendProfiles(uid: string): Promise<{ friendships: Friendship[]; profiles: PublicProfile[] }> {
  const friendships = await fetchFriendships(uid);
  const friendUids = friendships.map((f) => (f.userA === uid ? f.userB : f.userA));
  const profiles: PublicProfile[] = [];
  for (const fUid of friendUids) {
    try {
      const p = await fetchPublicProfile(fUid);
      if (p) profiles.push(p);
    } catch {
      // Skip unavailable profile
    }
  }
  return { friendships, profiles };
}

export async function fetchFriendRequests(uid: string): Promise<{ incoming: FriendRequest[]; outgoing: FriendRequest[] }> {
  const path = 'friendRequests';
  try {
    const [inSnap, outSnap] = await Promise.all([
      getDocs(query(collection(db, path), where('toUid', '==', uid), limit(50))),
      getDocs(query(collection(db, path), where('fromUid', '==', uid), limit(50))),
    ]);
    const incoming = inSnap.docs
      .map((d) => ({ ...(d.data() as Omit<FriendRequest, 'id'>), id: d.id }))
      .filter((r) => r.status === 'pending');
    const outgoing = outSnap.docs
      .map((d) => ({ ...(d.data() as Omit<FriendRequest, 'id'>), id: d.id }))
      .filter((r) => r.status === 'pending');
    return { incoming, outgoing };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function sendFriendRequest(fromProfile: PublicProfile, toProfile: PublicProfile): Promise<void> {
  const reqId = `${fromProfile.uid}_${toProfile.uid}`;
  const path = `friendRequests/${reqId}`;
  const now = serverTimestamp();
  try {
    await setDoc(doc(db, 'friendRequests', reqId), {
      fromUid: fromProfile.uid,
      toUid: toProfile.uid,
      fromUsername: fromProfile.username,
      fromDisplayName: fromProfile.displayName,
      fromAvatarUrl: fromProfile.avatarUrl,
      toUsername: toProfile.username,
      toDisplayName: toProfile.displayName,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });
    await createNotification({
      recipientUid: toProfile.uid,
      senderUid: fromProfile.uid,
      senderUsername: fromProfile.username,
      type: 'friend_request',
      title: `New Friend Request`,
      body: `@${fromProfile.username} wants to connect with you on GymMate.`,
      relatedId: reqId,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function respondToFriendRequest(
  request: FriendRequest,
  decision: 'accepted' | 'declined',
  responderProfile: PublicProfile
): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();
  batch.update(doc(db, 'friendRequests', request.id), {
    status: decision,
    updatedAt: now,
  });

  if (decision === 'accepted') {
    const fId = getFriendshipDocId(request.fromUid, request.toUid);
    const [userA, userB] = request.fromUid < request.toUid ? [request.fromUid, request.toUid] : [request.toUid, request.fromUid];
    batch.set(doc(db, 'friendships', fId), {
      users: [userA, userB],
      userA,
      userB,
      createdAt: now,
    });
  }

  try {
    await batch.commit();
    if (decision === 'accepted') {
      await createNotification({
        recipientUid: request.fromUid,
        senderUid: responderProfile.uid,
        senderUsername: responderProfile.username,
        type: 'friend_accepted',
        title: 'Friend Request Accepted',
        body: `@${responderProfile.username} accepted your friend request.`,
        relatedId: responderProfile.uid,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `friendRequests/${request.id}`);
  }
}

export async function removeFriendship(uidA: string, uidB: string): Promise<void> {
  const fId = getFriendshipDocId(uidA, uidB);
  try {
    await deleteDoc(doc(db, 'friendships', fId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `friendships/${fId}`);
  }
}

export async function createActivityPost(params: {
  uid: string;
  profile: PublicProfile;
  workoutId: string;
  workoutTitle: string;
  durationSeconds: number;
  totalVolume: number;
  totalSets: number;
  prsCount: number;
  caption: string;
  description?: string;
  visibility: 'public' | 'friends';
}): Promise<string> {
  const postId = createId('pst');
  const now = serverTimestamp();
  const safeDescription = (params.description || '').trim().slice(0, 400);
  try {
    await setDoc(doc(db, 'posts', postId), {
      userId: params.uid,
      authorUsername: params.profile.username,
      authorDisplayName: params.profile.displayName,
      authorAvatarUrl: params.profile.avatarUrl,
      workoutId: params.workoutId,
      workoutTitle: params.workoutTitle,
      durationSeconds: params.durationSeconds,
      totalVolume: params.totalVolume,
      totalSets: params.totalSets,
      prsCount: params.prsCount,
      caption: params.caption.slice(0, 400),
      ...(safeDescription ? { description: safeDescription } : {}),
      visibility: params.visibility,
      likesCount: 0,
      commentsCount: 0,
      createdAt: now,
      updatedAt: now,
    });
    return postId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${postId}`);
  }
}

export async function deleteActivityPost(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchSocialFeed(uid: string, friendUids: Set<string>): Promise<ActivityPost[]> {
  const path = 'posts';
  try {
    const q = query(collection(db, path), where('visibility', 'in', ['public', 'friends']), limit(60));
    const snap = await getDocs(q);
    const posts = snap.docs
      .map((d) => ({ ...(d.data() as Omit<ActivityPost, 'id'>), id: d.id }))
      .filter((p) => p.visibility === 'public' || p.userId === uid || friendUids.has(p.userId));
    return posts.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function checkPostLiked(postId: string, uid: string): Promise<boolean> {
  const snap = await getDoc(doc(db, 'posts', postId, 'likes', uid));
  return snap.exists();
}

export async function togglePostLike(postId: string, uid: string, currentlyLiked: boolean): Promise<boolean> {
  const batch = writeBatch(db);
  const likeRef = doc(db, 'posts', postId, 'likes', uid);
  const postRef = doc(db, 'posts', postId);
  const now = serverTimestamp();

  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.update(postRef, {
      likesCount: increment(-1),
      updatedAt: now,
    });
  } else {
    batch.set(likeRef, {
      userId: uid,
      createdAt: now,
    });
    batch.update(postRef, {
      likesCount: increment(1),
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
    return !currentlyLiked;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `posts/${postId}/likes/${uid}`);
  }
}

export async function fetchPostComments(postId: string): Promise<PostComment[]> {
  const path = `posts/${postId}/comments`;
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    const comments = snap.docs.map((d) => ({ ...(d.data() as Omit<PostComment, 'id'>), id: d.id }));
    return comments.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addPostComment(postId: string, profile: PublicProfile, text: string): Promise<void> {
  const commentId = createId('cmt');
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'posts', postId, 'comments', commentId), {
    userId: profile.uid,
    authorUsername: profile.username,
    authorDisplayName: profile.displayName,
    authorAvatarUrl: profile.avatarUrl,
    text: text.trim().slice(0, 300),
    createdAt: now,
  });

  batch.update(doc(db, 'posts', postId), {
    commentsCount: increment(1),
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${postId}/comments/${commentId}`);
  }
}

// ---------------------------------------------------------------------------
// Competitions & Leaderboards
// ---------------------------------------------------------------------------

export async function createCompetition(params: {
  creator: PublicProfile;
  title: string;
  description: string;
  visibility: 'public' | 'private';
  type: CompetitionType;
  fitnessGoal: 'all' | FitnessGoal;
  goalTarget: number;
  targetExerciseId: string;
  targetExerciseName: string;
  rulesSummary: string;
  startDate: Date;
  endDate: Date;
  maxParticipants: number;
  invitedFriends: PublicProfile[];
}): Promise<string> {
  const compId = createId('cmp');
  const now = serverTimestamp();
  const status: CompetitionStatus = params.startDate.getTime() > Date.now() ? 'upcoming' : 'active';

  const batch = writeBatch(db);
  batch.set(doc(db, 'competitions', compId), {
    title: params.title.trim(),
    description: params.description.trim(),
    creatorId: params.creator.uid,
    creatorUsername: params.creator.username,
    visibility: params.visibility,
    type: params.type,
    fitnessGoal: params.fitnessGoal,
    goalTarget: params.goalTarget,
    targetExerciseId: params.targetExerciseId,
    targetExerciseName: params.targetExerciseName,
    rulesSummary: params.rulesSummary.trim(),
    status,
    startDate: Timestamp.fromDate(params.startDate),
    endDate: Timestamp.fromDate(params.endDate),
    participantCount: 1,
    maxParticipants: params.maxParticipants,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'competitions', compId, 'participants', params.creator.uid), {
    userId: params.creator.uid,
    competitionId: compId,
    username: params.creator.username,
    displayName: params.creator.displayName,
    avatarUrl: params.creator.avatarUrl,
    score: 0,
    workoutsLogged: 0,
    workoutDays: [],
    totalVolume: 0,
    baselineLift: 0,
    bestLift: 0,
    joinedAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `competitions/${compId}`);
  }

  for (const friend of params.invitedFriends) {
    const inviteId = `${compId}_${friend.uid}`;
    try {
      await setDoc(doc(db, 'competitionInvites', inviteId), {
        competitionId: compId,
        competitionTitle: params.title.trim(),
        competitionType: params.type,
        fromUid: params.creator.uid,
        fromUsername: params.creator.username,
        toUid: friend.uid,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await createNotification({
        recipientUid: friend.uid,
        senderUid: params.creator.uid,
        senderUsername: params.creator.username,
        type: 'competition_invite',
        title: `Competition Invite: ${params.title.trim()}`,
        body: `@${params.creator.username} challenged you to join ${params.title.trim()}.`,
        relatedId: compId,
      });
    } catch (err) {
      console.warn('Invite send skipped:', err);
    }
  }

  return compId;
}

export async function fetchPublicCompetitions(): Promise<Competition[]> {
  const path = 'competitions';
  try {
    const q = query(collection(db, path), where('visibility', '==', 'public'), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Competition, 'id'>), id: d.id }));
    return list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCompetitionById(compId: string): Promise<Competition | null> {
  const path = `competitions/${compId}`;
  try {
    const snap = await getDoc(doc(db, 'competitions', compId));
    return snap.exists() ? ({ ...(snap.data() as Omit<Competition, 'id'>), id: snap.id }) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchCompetitionParticipants(compId: string): Promise<CompetitionParticipant[]> {
  const path = `competitions/${compId}/participants`;
  try {
    const q = query(collection(db, path), where('competitionId', '==', compId), limit(100));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as CompetitionParticipant);
    return list.sort((a, b) => b.score - a.score || b.totalVolume - a.totalVolume);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserJoinedCompetitions(uid: string): Promise<Competition[]> {
  const [publicComps, myCreatedSnap, myInvitesSnap] = await Promise.all([
    fetchPublicCompetitions(),
    getDocs(query(collection(db, 'competitions'), where('creatorId', '==', uid), limit(30))),
    getDocs(query(collection(db, 'competitionInvites'), where('toUid', '==', uid), limit(50))),
  ]);

  const candidateMap = new Map<string, Competition>();
  publicComps.forEach((c) => candidateMap.set(c.id, c));
  myCreatedSnap.docs.forEach((d) => {
    candidateMap.set(d.id, { ...(d.data() as Omit<Competition, 'id'>), id: d.id });
  });

  // Also check accepted invites for private competitions
  for (const invDoc of myInvitesSnap.docs) {
    const inv = invDoc.data() as CompetitionInvite;
    if (inv.status === 'accepted' && !candidateMap.has(inv.competitionId)) {
      try {
        const comp = await fetchCompetitionById(inv.competitionId);
        if (comp) candidateMap.set(comp.id, comp);
      } catch {
        // Ignore unavailable comp
      }
    }
  }

  const joined: Competition[] = [];
  for (const comp of candidateMap.values()) {
    try {
      const partSnap = await getDoc(doc(db, 'competitions', comp.id, 'participants', uid));
      if (partSnap.exists()) {
        joined.push(comp);
      }
    } catch {
      // Not a participant
    }
  }

  return joined.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}

export async function joinCompetition(compId: string, profile: PublicProfile): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'competitions', compId, 'participants', profile.uid), {
    userId: profile.uid,
    competitionId: compId,
    username: profile.username,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    score: 0,
    workoutsLogged: 0,
    workoutDays: [],
    totalVolume: 0,
    baselineLift: 0,
    bestLift: 0,
    joinedAt: now,
    updatedAt: now,
  });

  batch.update(doc(db, 'competitions', compId), {
    participantCount: increment(1),
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `competitions/${compId}/participants/${profile.uid}`);
  }
}

export async function leaveCompetition(compId: string, uid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'competitions', compId, 'participants', uid));
  batch.update(doc(db, 'competitions', compId), {
    participantCount: increment(-1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `competitions/${compId}/participants/${uid}`);
  }
}

export async function fetchCompetitionInvites(uid: string): Promise<CompetitionInvite[]> {
  const path = 'competitionInvites';
  try {
    const q = query(collection(db, path), where('toUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<CompetitionInvite, 'id'>), id: d.id }))
      .filter((i) => i.status === 'pending');
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function respondToCompetitionInvite(
  invite: CompetitionInvite,
  decision: 'accepted' | 'declined',
  profile: PublicProfile
): Promise<void> {
  try {
    await updateDoc(doc(db, 'competitionInvites', invite.id), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
    if (decision === 'accepted') {
      await joinCompetition(invite.competitionId, profile);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `competitionInvites/${invite.id}`);
  }
}

export async function fetchGlobalLeaderboard(): Promise<PublicProfile[]> {
  const path = 'publicProfiles';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(80));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as PublicProfile)
      .filter((p) => p.showOnGlobalLeaderboard)
      .sort((a, b) => b.xp - a.xp || b.totalVolume - a.totalVolume);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function createNotification(params: {
  recipientUid: string;
  senderUid: string;
  senderUsername: string;
  type: NotificationType;
  title: string;
  body: string;
  relatedId: string;
}): Promise<void> {
  const id = createId('ntf');
  try {
    await setDoc(doc(db, 'notifications', id), {
      recipientUid: params.recipientUid,
      senderUid: params.senderUid,
      senderUsername: params.senderUsername.slice(0, 24),
      type: params.type,
      title: params.title.slice(0, 100),
      body: params.body.slice(0, 300),
      relatedId: params.relatedId.slice(0, 128),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Notification creation skipped:', err);
  }
}

export async function fetchNotifications(uid: string): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, path), where('recipientUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ ...(d.data() as Omit<NotificationItem, 'id'>), id: d.id }));
    return list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(notifications: NotificationItem[]): Promise<void> {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  unread.forEach((n) => {
    batch.update(doc(db, 'notifications', n.id), { read: true });
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'notifications');
  }
}
