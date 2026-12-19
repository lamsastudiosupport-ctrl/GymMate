import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Camera,
  CloudOff,
  Dumbbell,
  History,
  Home,
  Loader2,
  Play,
  PlusCircle,
  RefreshCw,
  Trophy,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { AuthOnboarding } from './components/AuthOnboarding';
import { AvatarBadge, BrandMark } from './components/BrandMark';
import { CompeteSuite } from './components/CompeteSuite';
import { ExerciseVideoModal, type VideoModalItem } from './components/ExerciseVideoModal';
import { HomeDashboard } from './components/HomeDashboard';
import { MachineScanner } from './components/MachineScanner';
import { ProgressProfileSuite } from './components/ProgressProfileSuite';
import { PublicPages, type PublicPageType } from './components/PublicPages';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SocialSuite } from './components/SocialSuite';
import { type ActiveWorkoutDraft, type RestTimerState, WorkoutSuite } from './components/WorkoutSuite';
import { EXERCISES_LIBRARY } from './data/exercises';
import { LanguageSelector, useI18n } from './lib/i18n';
import { auth } from './lib/firebase';
import {
  createActivityPost,
  evaluateAndUnlockAchievements,
  fetchCompetitionInvites,
  fetchCustomExercises,
  fetchFriendProfiles,
  fetchFriendRequests,
  fetchNotifications,
  fetchPersonalRecords,
  fetchPublicCompetitions,
  fetchPublicProfile,
  fetchSocialFeed,
  fetchUserAccount,
  fetchUserAchievements,
  fetchUserJoinedCompetitions,
  fetchUserRoutines,
  fetchUserWorkouts,
  saveWorkoutSession,
} from './lib/gymmateService';
import { fetchUserHealthMetrics } from './lib/healthSync';
import {
  cacheHealthMetricsOffline,
  cacheRoutinesOffline,
  cacheWorkoutsOffline,
  clearActiveWorkoutOffline,
  enqueueOfflineWorkout,
  getPendingSyncQueue,
  loadActiveWorkoutOffline,
  loadCachedHealthMetricsOffline,
  loadCachedRoutinesOffline,
  loadCachedWorkoutsOffline,
  removePendingSyncItem,
  saveActiveWorkoutOffline,
} from './lib/offlineDb';
import { formatClock, getDayKey } from './lib/utils';
import type {
  ActivityPost,
  AppScreen,
  Competition,
  CompetitionInvite,
  ExerciseDefinition,
  FeaturedWorkoutProgram,
  FriendRequest,
  HealthMetric,
  NotificationItem,
  PendingWorkoutSync,
  PersonalRecord,
  PublicProfile,
  UserAccount,
  UserAchievement,
  WorkoutRoutine,
  WorkoutSession,
} from './types/gymmate';

type MainSection = 'home' | 'workout' | 'compete' | 'friends' | 'progress' | 'profile';

const EMPTY_DRAFT: ActiveWorkoutDraft = {
  title: 'Upper Body Strength',
  notes: '',
  routineId: '',
  elapsedSeconds: 0,
  paused: false,
  exercises: [],
};

const PUBLIC_PAGES: PublicPageType[] = ['about', 'contact', 'privacy', 'terms', 'delete_account'];
const PUBLIC_PAGE_HASHES: Record<PublicPageType, string> = {
  about: '#/about',
  contact: '#/contact',
  privacy: '#/privacy',
  terms: '#/terms',
  delete_account: '#/delete-account',
};

function isPublicPage(screen: AppScreen): screen is PublicPageType {
  return (PUBLIC_PAGES as string[]).includes(screen);
}

function getSectionForScreen(screen: AppScreen): MainSection {
  if (screen === 'home') return 'home';
  if (
    screen === 'active_workout' ||
    screen === 'exercise_library' ||
    screen === 'exercise_details' ||
    screen === 'machine_scanner' ||
    screen === 'create_routine' ||
    screen === 'workout_history' ||
    screen === 'workout_details'
  ) {
    return 'workout';
  }
  if (
    screen === 'competition_lobby' ||
    screen === 'create_competition' ||
    screen === 'competition_invitations' ||
    screen === 'public_competitions' ||
    screen === 'competition_details' ||
    screen === 'live_leaderboard' ||
    screen === 'global_leaderboard'
  ) {
    return 'compete';
  }
  if (
    screen === 'friends_list' ||
    screen === 'user_search' ||
    screen === 'friend_requests' ||
    screen === 'public_profile' ||
    screen === 'social_feed'
  ) {
    return 'friends';
  }
  if (screen === 'progress_analytics' || screen === 'achievements') return 'progress';
  return 'profile';
}

function playRestCompleteChime() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(587.33, ctx.currentTime + 0.25);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Audio playback optional
  }
}

export default function App() {
  const { t, tp } = useI18n();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const h = window.location.hash;
      if (h === '#/about') return 'about';
      if (h === '#/contact') return 'contact';
      if (h === '#/privacy') return 'privacy';
      if (h === '#/terms') return 'terms';
      if (h === '#/delete-account') return 'delete_account';
    }
    return 'splash';
  });
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [toastMsg, setToastMsg] = useState('');
  const [videoModal, setVideoModal] = useState<{
    title?: string;
    items: VideoModalItem[];
    initialIndex?: number;
  } | null>(null);

  // Connectivity & Offline Sync State
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [pendingSyncQueue, setPendingSyncQueue] = useState<PendingWorkoutSync[]>([]);
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);

  // App Data State
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [personalRecords, setPersonalRecords] = useState<Record<string, PersonalRecord>>({});
  const [customExercises, setCustomExercises] = useState<ExerciseDefinition[]>([]);
  const [friends, setFriends] = useState<PublicProfile[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [feedPosts, setFeedPosts] = useState<ActivityPost[]>([]);
  const [joinedCompetitions, setJoinedCompetitions] = useState<Competition[]>([]);
  const [publicCompetitions, setPublicCompetitions] = useState<Competition[]>([]);
  const [competitionInvites, setCompetitionInvites] = useState<CompetitionInvite[]>([]);
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([]);

  // Context selections
  const [selectedExercise, setSelectedExercise] = useState<ExerciseDefinition | null>(EXERCISES_LIBRARY[0]);
  const [selectedWorkout, setSelectedWorkout] = useState<WorkoutSession | null>(null);
  const [selectedPublicUser, setSelectedPublicUser] = useState<PublicProfile | null>(null);
  const [selectedCompetition, setSelectedCompetition] = useState<Competition | null>(null);
  const [preselectedInviteFriend, setPreselectedInviteFriend] = useState<PublicProfile | null>(null);

  // Active Workout & Rest Timer State
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft>(EMPTY_DRAFT);
  const [restTimer, setRestTimer] = useState<RestTimerState>({
    active: false,
    paused: false,
    totalSeconds: 90,
    remainingSeconds: 90,
  });

  const toastTimerRef = useRef<number | null>(null);
  const syncInProgressRef = useRef(false);
  const draftHydratedRef = useRef(false);
  const syncRetryBlockedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 4800);
  }, []);

  // Theme class sync
  useEffect(() => {
    if (isDarkTheme) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkTheme]);

  // Sync hash for public About/Contact/Legal deep links
  useEffect(() => {
    if (isPublicPage(screen)) {
      window.history.replaceState(null, '', PUBLIC_PAGE_HASHES[screen]);
    } else if (Object.values(PUBLIC_PAGE_HASHES).includes(window.location.hash)) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [screen]);

  // Network online/offline listeners
  useEffect(() => {
    const handleOnline = () => {
      syncRetryBlockedRef.current = false;
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast('Offline Mode active — workouts and rest timers save locally to IndexedDB.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showToast]);

  const restoreOfflineDraft = useCallback(async (uid: string) => {
    try {
      const persisted = await loadActiveWorkoutOffline(uid);
      if (!persisted) return;

      if (Array.isArray(persisted.exercises) && persisted.exercises.length > 0) {
        setActiveDraft({
          title: persisted.title || EMPTY_DRAFT.title,
          notes: persisted.notes || '',
          routineId: persisted.routineId || '',
          elapsedSeconds: persisted.elapsedSeconds || 0,
          paused: persisted.paused ?? false,
          exercises: persisted.exercises,
        });
      }

      if (persisted.restTimer && persisted.restTimer.active) {
        let remaining = persisted.restTimer.remainingSeconds;
        if (!persisted.restTimer.paused && persisted.restTimer.updatedAt) {
          const elapsedSec = Math.floor((Date.now() - persisted.restTimer.updatedAt) / 1000);
          remaining = Math.max(0, remaining - elapsedSec);
        }
        setRestTimer({
          active: remaining > 0,
          paused: persisted.restTimer.paused,
          totalSeconds: persisted.restTimer.totalSeconds || 90,
          remainingSeconds: remaining,
        });
      }
    } finally {
      draftHydratedRef.current = true;
    }
  }, []);

  // Hydrate all Firestore data + IndexedDB offline caches for signed-in verified user
  const loadUserWorkspace = useCallback(
    async (uid: string) => {
      await restoreOfflineDraft(uid);
      const pending = await getPendingSyncQueue(uid);
      setPendingSyncQueue(pending);

      const loadCachedFallback = async () => {
        try {
          const cachedAcctRaw = localStorage.getItem(`gymmate_acct_${uid}`);
          const cachedPubRaw = localStorage.getItem(`gymmate_pub_${uid}`);
          if (cachedAcctRaw && cachedPubRaw) {
            setAccount(JSON.parse(cachedAcctRaw) as UserAccount);
            setProfile(JSON.parse(cachedPubRaw) as PublicProfile);
          }
        } catch {
          // Ignore localStorage fallback issues
        }
        const [cachedW, cachedR, cachedH] = await Promise.all([
          loadCachedWorkoutsOffline(uid),
          loadCachedRoutinesOffline(uid),
          loadCachedHealthMetricsOffline(uid),
        ]);
        setWorkouts(cachedW);
        setRoutines(cachedR);
        setHealthMetrics(cachedH);
      };

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await loadCachedFallback();
        return;
      }

      try {
        const [acct, pub] = await Promise.all([fetchUserAccount(uid), fetchPublicProfile(uid)]);
        if (!acct || !pub || !acct.profileCompleted) {
          setAccount(acct);
          setProfile(pub);
          setScreen('username_selection');
          return;
        }

        setAccount(acct);
        setProfile(pub);
        try {
          localStorage.setItem(`gymmate_acct_${uid}`, JSON.stringify(acct));
          localStorage.setItem(`gymmate_pub_${uid}`, JSON.stringify(pub));
        } catch {
          // Ignore storage quota
        }

        const [
          userWorkouts,
          userRoutines,
          prs,
          customEx,
          friendData,
          reqData,
          joinedComps,
          publicComps,
          compInvites,
          userAch,
          userNotifs,
          userHealth,
        ] = await Promise.all([
          fetchUserWorkouts(uid),
          fetchUserRoutines(uid),
          fetchPersonalRecords(uid),
          fetchCustomExercises(uid),
          fetchFriendProfiles(uid),
          fetchFriendRequests(uid),
          fetchUserJoinedCompetitions(uid),
          fetchPublicCompetitions(),
          fetchCompetitionInvites(uid),
          fetchUserAchievements(uid),
          fetchNotifications(uid),
          fetchUserHealthMetrics(uid).catch(() => loadCachedHealthMetricsOffline(uid)),
        ]);

        const friendUids = new Set(friendData.profiles.map((f) => f.uid));
        const posts = await fetchSocialFeed(uid, friendUids);

        setWorkouts(userWorkouts);
        setRoutines(userRoutines);
        setPersonalRecords(prs);
        setCustomExercises(customEx);
        setFriends(friendData.profiles);
        setIncomingRequests(reqData.incoming);
        setOutgoingRequests(reqData.outgoing);
        setFeedPosts(posts);
        setJoinedCompetitions(joinedComps);
        setPublicCompetitions(publicComps);
        setCompetitionInvites(compInvites);
        setAchievements(userAch);
        setNotifications(userNotifs);
        setHealthMetrics(userHealth);

        await Promise.all([
          cacheWorkoutsOffline(uid, userWorkouts),
          cacheRoutinesOffline(uid, userRoutines),
          cacheHealthMetricsOffline(uid, userHealth),
        ]);

        await evaluateAndUnlockAchievements({
          uid,
          profile: pub,
          existingAchievements: userAch,
          friendsCount: friendData.profiles.length,
          competitionsJoined: joinedComps.length,
          prsCount: Object.keys(prs).length,
        });
      } catch (err) {
        console.warn('Loading cached offline workspace due to network error:', err);
        await loadCachedFallback();
      }
    },
    [restoreOfflineDraft]
  );

  // Auto-sync queued offline workouts once online (refetching fresh profile/PRs per workout so stats never overwrite)
  const syncPendingWorkouts = useCallback(async () => {
    if (!account || !profile || !navigator.onLine || syncInProgressRef.current) return;
    const queue = await getPendingSyncQueue(account.uid);
    if (queue.length === 0) {
      setPendingSyncQueue([]);
      return;
    }

    syncInProgressRef.current = true;
    setIsSyncingOffline(true);
    let syncedCount = 0;

    try {
      let currentProfile = (await fetchPublicProfile(account.uid).catch(() => null)) || profile;
      let currentPRs = (await fetchPersonalRecords(account.uid).catch(() => null)) || personalRecords;

      for (const item of queue) {
        await saveWorkoutSession({
          uid: item.uid,
          account,
          profile: currentProfile,
          title: item.title,
          notes: item.notes,
          description: item.description,
          routineId: item.routineId,
          durationSeconds: item.durationSeconds,
          exercises: item.exercises,
          existingPRs: currentPRs,
          isPublic: item.isPublic,
          shareToFeed: item.shareToFeed,
          feedCaption: item.feedCaption,
          joinedCompetitions,
        });
        await removePendingSyncItem(item.localId);
        syncedCount += 1;

        if (syncedCount < queue.length) {
          const [refreshedProfile, refreshedPRs] = await Promise.all([
            fetchPublicProfile(account.uid).catch(() => currentProfile),
            fetchPersonalRecords(account.uid).catch(() => currentPRs),
          ]);
          if (refreshedProfile) currentProfile = refreshedProfile;
          if (refreshedPRs) currentPRs = refreshedPRs;
        }
      }

      syncRetryBlockedRef.current = false;
      const remaining = await getPendingSyncQueue(account.uid);
      setPendingSyncQueue(remaining);
      await loadUserWorkspace(account.uid);
      if (syncedCount > 0) {
        showToast(`Synced ${syncedCount} offline workout(s) to cloud!`);
      }
    } catch (err) {
      syncRetryBlockedRef.current = true;
      console.warn('Deferred offline sync failed; will retry on reconnect:', err);
    } finally {
      syncInProgressRef.current = false;
      setIsSyncingOffline(false);
    }
  }, [account, profile, personalRecords, joinedCompetitions, loadUserWorkspace, showToast]);

  useEffect(() => {
    if (isOnline && account && pendingSyncQueue.length > 0 && !syncRetryBlockedRef.current) {
      void syncPendingWorkouts();
    }
  }, [isOnline, account, pendingSyncQueue.length, syncPendingWorkouts]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        draftHydratedRef.current = false;
        syncRetryBlockedRef.current = false;
        setAccount(null);
        setProfile(null);
        setScreen((prev) =>
          prev === 'login' || prev === 'signup' || prev === 'forgot_password' || isPublicPage(prev)
            ? prev
            : 'splash'
        );
        setAuthReady(true);
        return;
      }

      if (!user.emailVerified) {
        setScreen('email_verification');
        setAuthReady(true);
        return;
      }

      setLoadingProfile(true);
      try {
        await loadUserWorkspace(user.uid);
        setScreen((prev) => {
          const authScreens: AppScreen[] = [
            'splash',
            'signup',
            'login',
            'forgot_password',
            'email_verification',
            'username_selection',
            'profile_setup',
          ];
          return authScreens.includes(prev) ? 'home' : prev;
        });
      } finally {
        setLoadingProfile(false);
        setAuthReady(true);
      }
    });
    return unsub;
  }, [loadUserWorkspace]);

  // Persist active workout draft + rest timer continuously to IndexedDB (only after hydration finishes)
  useEffect(() => {
    if (!account || !draftHydratedRef.current) return;
    if (activeDraft.exercises.length > 0 || restTimer.active) {
      void saveActiveWorkoutOffline({
        uid: account.uid,
        title: activeDraft.title,
        notes: activeDraft.notes,
        routineId: activeDraft.routineId,
        elapsedSeconds: activeDraft.elapsedSeconds,
        paused: activeDraft.paused,
        exercises: activeDraft.exercises,
        restTimer: {
          ...restTimer,
          updatedAt: Date.now(),
        },
        updatedAt: Date.now(),
      });
    } else {
      void clearActiveWorkoutOffline(account.uid);
    }
  }, [activeDraft, restTimer, account]);

  // Workout elapsed seconds timer
  useEffect(() => {
    if (!account || activeDraft.exercises.length === 0 || activeDraft.paused) return;
    const timer = window.setInterval(() => {
      setActiveDraft((d) => ({ ...d, elapsedSeconds: d.elapsedSeconds + 1 }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [account, activeDraft.exercises.length, activeDraft.paused]);

  // Rest timer countdown
  useEffect(() => {
    if (!restTimer.active || restTimer.paused) return;
    const timer = window.setInterval(() => {
      setRestTimer((prev) => {
        if (prev.remainingSeconds <= 1) {
          playRestCompleteChime();
          return { ...prev, active: false, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restTimer.active, restTimer.paused]);

  const allExercises = useMemo(() => [...customExercises, ...EXERCISES_LIBRARY], [customExercises]);

  const handleStartRestTimer = useCallback((seconds: number) => {
    setRestTimer({
      active: true,
      paused: false,
      totalSeconds: seconds,
      remainingSeconds: seconds,
    });
  }, []);

  const handleControlRestTimer = useCallback((action: 'toggle' | 'skip' | 'reset' | 'adjust', delta = 0) => {
    setRestTimer((prev) => {
      if (action === 'toggle') return { ...prev, paused: !prev.paused };
      if (action === 'skip') return { ...prev, active: false, remainingSeconds: 0 };
      if (action === 'reset') return { ...prev, active: true, paused: false, remainingSeconds: prev.totalSeconds };
      if (action === 'adjust') {
        const nextRem = Math.max(5, prev.remainingSeconds + delta);
        const nextTot = Math.max(nextRem, prev.totalSeconds);
        return { ...prev, active: true, remainingSeconds: nextRem, totalSeconds: nextTot };
      }
      return prev;
    });
  }, []);

  const handleStartRoutine = useCallback((routine: WorkoutRoutine) => {
    setActiveDraft({
      title: routine.name,
      notes: routine.description,
      routineId: routine.id,
      elapsedSeconds: 0,
      paused: false,
      exercises: routine.exercises.map((item, idx) => ({
        exerciseId: item.exerciseId,
        exerciseName: item.exerciseName,
        muscleGroup: item.muscleGroup,
        notes: '',
        restSeconds: item.restSeconds || 90,
        ...(item.supersetGroup ? { supersetGroup: item.supersetGroup } : {}),
        sets: Array.from({ length: item.targetSets }, (_, sIdx) => ({
          id: `set_${Date.now()}_${idx}_${sIdx}`,
          setNumber: sIdx + 1,
          weight: 20,
          reps: item.targetReps,
          completed: false,
        })),
      })),
    });
    setScreen('active_workout');
  }, []);

  const handleStartFeaturedProgram = useCallback(
    (program: FeaturedWorkoutProgram) => {
      setActiveDraft({
        title: tp(program.id, 'title', program.title),
        notes: tp(program.id, 'subtitle', program.subtitle),
        routineId: program.id,
        elapsedSeconds: 0,
        paused: false,
        exercises: program.exercises.map((item, idx) => ({
          exerciseId: item.exerciseId,
          exerciseName: item.exerciseName,
          muscleGroup: item.muscleGroup,
          notes: '',
          restSeconds: item.restSeconds || 90,
          ...(item.supersetGroup ? { supersetGroup: item.supersetGroup } : {}),
          sets: Array.from({ length: item.targetSets }, (_, sIdx) => ({
            id: `set_${Date.now()}_${idx}_${sIdx}`,
            setNumber: sIdx + 1,
            weight: 20,
            reps: item.targetReps,
            completed: false,
          })),
        })),
      });
      setScreen('active_workout');
    },
    [tp]
  );

  const handleRepeatWorkout = useCallback((w: WorkoutSession) => {
    setActiveDraft({
      title: w.title,
      notes: '',
      routineId: w.routineId || '',
      elapsedSeconds: 0,
      paused: false,
      exercises: w.exercises.map((ex, idx) => ({
        ...ex,
        notes: '',
        sets: ex.sets.map((s, sIdx) => ({
          id: `set_${Date.now()}_${idx}_${sIdx}`,
          setNumber: sIdx + 1,
          weight: s.weight,
          reps: s.reps,
          completed: false,
        })),
      })),
    });
    setScreen('active_workout');
  }, []);

  const handleFinishWorkout = useCallback(
    async (opts: { shareToFeed: boolean; caption: string; description?: string; isPublic: boolean }) => {
      if (!account || !profile) return;
      const durationSeconds = Math.max(30, activeDraft.elapsedSeconds);
      const dayKey = getDayKey(new Date());
      const safeDescription = (opts.description || '').trim().slice(0, 500);

      const saveOfflineLocally = async () => {
        const cleanedExercises = activeDraft.exercises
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
        cleanedExercises.forEach((ex) =>
          ex.sets.forEach((s) => {
            totalSets += 1;
            totalReps += s.reps;
            totalVolume += Math.round(s.weight * s.reps * 10) / 10;
          })
        );

        const localId = `offline_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const queuedItem: PendingWorkoutSync = {
          localId,
          uid: account.uid,
          title: activeDraft.title.trim() || 'Gym Session',
          notes: activeDraft.notes.trim(),
          ...(safeDescription ? { description: safeDescription } : {}),
          routineId: activeDraft.routineId || '',
          dayKey,
          durationSeconds,
          totalVolume: Math.round(totalVolume),
          totalSets,
          totalReps,
          prsCount: 0,
          exercises: cleanedExercises,
          isPublic: opts.isPublic,
          shareToFeed: opts.shareToFeed,
          feedCaption: opts.caption,
          queuedAt: Date.now(),
        };

        await enqueueOfflineWorkout(queuedItem);
        const nextQueue = await getPendingSyncQueue(account.uid);
        setPendingSyncQueue(nextQueue);

        const optimisticWorkout: WorkoutSession = {
          id: localId,
          userId: account.uid,
          routineId: queuedItem.routineId,
          title: queuedItem.title,
          notes: queuedItem.notes,
          ...(safeDescription ? { description: safeDescription } : {}),
          dayKey,
          durationSeconds,
          totalVolume: queuedItem.totalVolume,
          totalSets,
          totalReps,
          exerciseCount: cleanedExercises.length,
          prsCount: 0,
          xpEarned: Math.max(25, 50 + totalSets * 5),
          isPublic: opts.isPublic,
          exerciseIds: cleanedExercises.map((e) => e.exerciseId),
          exercises: cleanedExercises,
          createdAt: {
            toMillis: () => queuedItem.queuedAt,
            toDate: () => new Date(queuedItem.queuedAt),
          } as WorkoutSession['createdAt'],
        };

        setWorkouts((prev) => {
          const next = [optimisticWorkout, ...prev];
          void cacheWorkoutsOffline(account.uid, next);
          return next;
        });

        setActiveDraft(EMPTY_DRAFT);
        setRestTimer((r) => ({ ...r, active: false }));
        await clearActiveWorkoutOffline(account.uid);
        setScreen('workout_history');
        showToast('Workout saved offline to IndexedDB — will sync automatically when online.');
      };

      if (!navigator.onLine) {
        await saveOfflineLocally();
        return;
      }

      try {
        const result = await saveWorkoutSession({
          uid: account.uid,
          account,
          profile,
          title: activeDraft.title,
          notes: activeDraft.notes,
          description: safeDescription,
          routineId: activeDraft.routineId,
          durationSeconds,
          exercises: activeDraft.exercises.map(({ supersetGroup, ...ex }) => ({
            ...ex,
            ...(supersetGroup ? { supersetGroup } : {}),
          })),
          existingPRs: personalRecords,
          isPublic: opts.isPublic,
          shareToFeed: opts.shareToFeed,
          feedCaption: opts.caption,
          joinedCompetitions,
        });

        setActiveDraft(EMPTY_DRAFT);
        setRestTimer((r) => ({ ...r, active: false }));
        await clearActiveWorkoutOffline(account.uid);
        await loadUserWorkspace(account.uid);
        setScreen('workout_history');
        showToast(
          `Workout saved! +${result.xpEarned} XP · ${result.prsSet} PR(s) · ${result.syncedCompetitions} competition(s) updated`
        );
      } catch (err) {
        const message = err instanceof Error ? err.message.toLowerCase() : '';
        if (!navigator.onLine || message.includes('offline') || message.includes('network') || message.includes('unavailable')) {
          await saveOfflineLocally();
          return;
        }
        throw err;
      }
    },
    [account, profile, activeDraft, personalRecords, joinedCompetitions, loadUserWorkspace, showToast]
  );

  // Loading Screen
  if (!authReady || loadingProfile) {
    return (
      <div className="min-h-screen relative text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center gap-4">
        <div className="liquid-canvas" aria-hidden="true">
          <div className="liquid-orb -top-24 -start-24 w-96 h-96 bg-[#8CE62E]/35" />
          <div className="liquid-orb liquid-orb-2 top-1/3 -end-20 w-[28rem] h-[28rem] bg-sky-400/25" />
          <div className="liquid-orb bottom-0 start-1/3 w-96 h-96 bg-emerald-400/30" />
        </div>
        <div className="relative z-10 liquid-glass-elevated rounded-3xl px-8 py-7 flex flex-col items-center gap-4">
          <BrandMark size="lg" />
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <Loader2 className="w-4 h-4 animate-spin text-[#8CE62E]" />
            <span>{t('loadingApp')}</span>
          </div>
        </div>
      </div>
    );
  }

  // Public About, Contact, Legal & Data Deletion pages accessible while signed out
  if (!firebaseUser && isPublicPage(screen)) {
    return <PublicPages page={screen} isAuthenticated={false} onNavigate={setScreen} />;
  }

  // Unauthenticated or Onboarding Flow (Screens 1-7)
  if (!firebaseUser || !firebaseUser.emailVerified || !account || !profile || !account.profileCompleted) {
    const effectiveScreen: AppScreen =
      !firebaseUser
        ? screen === 'signup' || screen === 'login' || screen === 'forgot_password'
          ? screen
          : 'splash'
        : !firebaseUser.emailVerified
        ? 'email_verification'
        : screen === 'profile_setup'
        ? 'profile_setup'
        : 'username_selection';

    return (
      <AuthOnboarding
        screen={effectiveScreen}
        firebaseUser={firebaseUser}
        onNavigate={setScreen}
        onOnboardingComplete={async () => {
          if (firebaseUser) {
            await loadUserWorkspace(firebaseUser.uid);
            setScreen('home');
          }
        }}
      />
    );
  }

  // Authenticated Main App Shell (Screens 8-30)
  const activeSection = getSectionForScreen(screen);
  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const pendingRequestsCount = incomingRequests.length + competitionInvites.length;

  const navItems: Array<{
    section: MainSection;
    targetScreen: AppScreen;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { section: 'home', targetScreen: 'home', label: t('navHome'), icon: Home },
    { section: 'workout', targetScreen: 'active_workout', label: t('navWorkout'), icon: Dumbbell },
    { section: 'compete', targetScreen: 'competition_lobby', label: t('navCompete'), icon: Trophy, badge: competitionInvites.length },
    { section: 'friends', targetScreen: 'social_feed', label: t('navFriends'), icon: Users, badge: incomingRequests.length },
    { section: 'progress', targetScreen: 'progress_analytics', label: t('navProgress'), icon: BarChart3 },
    { section: 'profile', targetScreen: 'settings', label: t('navProfile'), icon: UserIcon },
  ];

  const workoutSubLinks: Array<{ screen: AppScreen; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { screen: 'active_workout', label: t('subActiveSession'), icon: Play },
    { screen: 'exercise_library', label: t('subExerciseLibrary'), icon: BookOpen },
    { screen: 'machine_scanner', label: t('scanMachine'), icon: Camera },
    { screen: 'create_routine', label: t('subRoutines'), icon: PlusCircle },
    { screen: 'workout_history', label: t('subHistory'), icon: History },
  ];

  return (
    <div className="min-h-screen relative text-slate-900 dark:text-slate-100 flex">
      {/* Ambient Liquid Refraction Canvas */}
      <div className="liquid-canvas" aria-hidden="true">
        <div className="liquid-orb -top-28 -start-24 w-[32rem] h-[32rem] bg-[#8CE62E]/30" />
        <div className="liquid-orb liquid-orb-2 top-[18%] -end-24 w-[34rem] h-[34rem] bg-cyan-400/22" />
        <div className="liquid-orb bottom-[-6rem] start-[28%] w-[30rem] h-[30rem] bg-emerald-400/26" />
      </div>

      {/* Floating Liquid Glass Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-3 lg:start-3 rounded-3xl liquid-glass-elevated z-30 overflow-hidden">
        <div className="p-6 flex items-center gap-3 border-b border-slate-900/8 dark:border-white/10">
          <BrandMark />
          <span className="text-xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white">
            Gym<span className="text-[#66B814] dark:text-[#8CE62E]">Mate</span>
          </span>
        </div>

        <nav className="flex-1 p-3.5 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.section;
            return (
              <button
                key={item.section}
                onClick={() => setScreen(item.targetScreen)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                  isActive
                    ? 'liquid-cta text-[#060A08]'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-white/40 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`font-mono-tabular text-xs font-bold ${
                      isActive ? 'text-[#060A08]' : 'text-[#66B814] dark:text-[#8CE62E]'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}

          {activeSection === 'workout' && (
            <div className="pt-4 mt-4 border-t border-slate-900/8 dark:border-white/10 space-y-1">
              <p className="px-4 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">{t('trainingTools')}</p>
              {workoutSubLinks.map((sub) => {
                const SubIcon = sub.icon;
                return (
                  <button
                    key={sub.screen}
                    onClick={() => setScreen(sub.screen)}
                    className={`w-full flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                      screen === sub.screen
                        ? 'text-[#4D940A] dark:text-[#8CE62E] bg-[#8CE62E]/16 border border-[#8CE62E]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/30 dark:hover:bg-white/8 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    <SubIcon className="w-3.5 h-3.5" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeSection === 'progress' && (
            <div className="pt-4 mt-4 border-t border-slate-900/8 dark:border-white/10 space-y-1">
              <button
                onClick={() => setScreen('progress_analytics')}
                className={`w-full flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  screen === 'progress_analytics'
                    ? 'text-[#4D940A] dark:text-[#8CE62E] bg-[#8CE62E]/16 border border-[#8CE62E]/35'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/30 dark:hover:bg-white/8'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>{t('analyticsHealth')}</span>
              </button>
              <button
                onClick={() => setScreen('achievements')}
                className={`w-full flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  screen === 'achievements'
                    ? 'text-[#4D940A] dark:text-[#8CE62E] bg-[#8CE62E]/16 border border-[#8CE62E]/35'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/30 dark:hover:bg-white/8'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{t('achievements')}</span>
              </button>
            </div>
          )}
        </nav>

        <div className="p-3.5 border-t border-slate-900/8 dark:border-white/10">
          <button
            onClick={() => setScreen('settings')}
            className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-white/40 dark:hover:bg-white/10 transition-colors text-start"
          >
            <AvatarBadge avatarUrl={profile.avatarUrl} displayName={profile.displayName} size="sm" ring />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{profile.displayName}</p>
              <p className="text-xs text-[#4D940A] dark:text-[#8CE62E] font-mono truncate">@{profile.username}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 lg:ps-[17.5rem] flex flex-col min-w-0">
        {/* Floating Liquid Glass Top Bar */}
        <header className="sticky top-2.5 sm:top-3 z-20 mx-3 sm:mx-6 mt-2.5 sm:mt-3 h-14 sm:h-16 rounded-2xl liquid-glass-elevated px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden">
              <BrandMark size="sm" />
            </div>
            <span className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-white truncate">
              {activeSection === 'home' && t('headerDashboard')}
              {activeSection === 'workout' && t('headerWorkout')}
              {activeSection === 'compete' && t('headerCompete')}
              {activeSection === 'friends' && t('headerFriends')}
              {activeSection === 'progress' && t('headerProgress')}
              {activeSection === 'profile' &&
                (screen === 'notifications'
                  ? t('headerNotifications')
                  : screen === 'about'
                  ? t('aboutLink')
                  : screen === 'contact'
                  ? t('contactLink')
                  : screen === 'privacy'
                  ? t('privacyLink')
                  : screen === 'terms'
                  ? t('termsLink')
                  : screen === 'delete_account'
                  ? t('deleteAccountLink')
                  : t('headerSettings'))}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <button
              onClick={() => setScreen('exercise_library')}
              className="hover:text-slate-900 dark:hover:text-[#8CE62E] whitespace-nowrap shrink-0 transition-colors"
            >
              {t('navExercises')}
            </button>
            <button
              onClick={() => setScreen('workout_history')}
              className="hover:text-slate-900 dark:hover:text-[#8CE62E] whitespace-nowrap shrink-0 transition-colors"
            >
              {t('navHistory')}
            </button>
            <button
              onClick={() => setScreen('global_leaderboard')}
              className="hover:text-slate-900 dark:hover:text-[#8CE62E] whitespace-nowrap shrink-0 transition-colors"
            >
              {t('navLeaderboards')}
            </button>
            <button
              onClick={() => setScreen('notifications')}
              className="hover:text-slate-900 dark:hover:text-[#8CE62E] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{t('navAlerts')}</span>
              {unreadNotifications > 0 ? (
                <span className="font-mono-tabular text-[#8CE62E] font-bold">({unreadNotifications})</span>
              ) : null}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <LanguageSelector compact />

            {!isOnline ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-950/60 border border-amber-700/60 text-amber-300 text-xs font-semibold whitespace-nowrap">
                <CloudOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('offlineMode')}</span>
              </span>
            ) : pendingSyncQueue.length > 0 ? (
              <button
                onClick={() => void syncPendingWorkouts()}
                disabled={isSyncingOffline}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg liquid-glass-subtle border-[#8CE62E]/50 text-[#8CE62E] text-xs font-semibold whitespace-nowrap hover:bg-[#1A2A21]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingOffline ? 'animate-spin' : ''}`} />
                <span>{t('syncCount', { count: pendingSyncQueue.length })}</span>
              </button>
            ) : null}

            <button
              onClick={() => setScreen('notifications')}
              className="md:hidden relative p-2 rounded-xl text-slate-500 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/10 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label={t('notificationsTitle')}
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 || pendingRequestsCount > 0 ? (
                <span className="absolute top-2 end-2 w-2 h-2 rounded-full bg-[#8CE62E]" />
              ) : null}
            </button>

            <button
              onClick={() => setScreen('active_workout')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap shrink-0 transition-all"
            >
              {activeDraft.exercises.length > 0 ? (
                <>
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="font-mono-tabular">{formatClock(activeDraft.elapsedSeconds)}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{t('startWorkout')}</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Sub-navigation bar for Workout on mobile & tablet */}
        {activeSection === 'workout' && (
          <div className="lg:hidden px-4 pt-3 flex items-center gap-2 overflow-x-auto">
            {workoutSubLinks.map((sub) => (
              <button
                key={sub.screen}
                onClick={() => setScreen(sub.screen)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  screen === sub.screen
                    ? 'liquid-cta text-[#060A08]'
                    : 'liquid-glass-subtle text-slate-700 dark:text-slate-200'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        {/* Toast Notification */}
        {toastMsg ? (
          <div className="fixed top-22 end-4 z-50 max-w-sm rounded-2xl liquid-glass-elevated border-[#8CE62E]/55 px-4 py-3 text-xs font-semibold text-slate-900 dark:text-white">
            {toastMsg}
          </div>
        ) : null}

        {/* Main Viewport */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 pb-28 lg:pb-10">
          {screen === 'home' && (
            <HomeDashboard
              account={account}
              profile={profile}
              workouts={workouts}
              routines={routines}
              personalRecords={personalRecords}
              feedPosts={feedPosts}
              joinedCompetitions={joinedCompetitions}
              healthMetrics={healthMetrics}
              allExercises={allExercises}
              hasActiveWorkout={activeDraft.exercises.length > 0}
              onQuickStartWorkout={() => setScreen('active_workout')}
              onStartRoutine={handleStartRoutine}
              onStartFeaturedProgram={handleStartFeaturedProgram}
              onOpenVideoModal={setVideoModal}
              onOpenWorkout={(w) => {
                setSelectedWorkout(w);
                setScreen('workout_details');
              }}
              onOpenCompetition={(c) => {
                setSelectedCompetition(c);
                setScreen('competition_details');
              }}
              onNavigate={setScreen}
            />
          )}

          {screen === 'machine_scanner' && (
            <MachineScanner
              allExercises={allExercises}
              isOnline={isOnline}
              onOpenVideoModal={setVideoModal}
              onViewExerciseDetails={(ex) => {
                setSelectedExercise(ex);
                setScreen('exercise_details');
              }}
              onAddExerciseToWorkout={(ex) => {
                setActiveDraft((draft) => ({
                  ...draft,
                  exercises: [
                    ...draft.exercises,
                    {
                      exerciseId: ex.exerciseId,
                      exerciseName: ex.exerciseName,
                      muscleGroup: ex.muscleGroup,
                      notes: '',
                      restSeconds: account.defaultRestSeconds || 90,
                      sets: [
                        {
                          id: `set_${Date.now()}_1`,
                          setNumber: 1,
                          weight: 20,
                          reps: 10,
                          completed: false,
                        },
                      ],
                    },
                  ],
                }));
                setScreen('active_workout');
              }}
            />
          )}

          {activeSection === 'workout' && screen !== 'machine_scanner' && (
            <WorkoutSuite
              screen={screen}
              account={account}
              allExercises={allExercises}
              workouts={workouts}
              routines={routines}
              personalRecords={personalRecords}
              activeDraft={activeDraft}
              restTimer={restTimer}
              isOnline={isOnline}
              pendingSyncQueue={pendingSyncQueue}
              isSyncingOffline={isSyncingOffline}
              onSyncOfflineWorkouts={syncPendingWorkouts}
              selectedExercise={selectedExercise}
              selectedWorkout={selectedWorkout}
              onUpdateDraft={setActiveDraft}
              onStartRestTimer={handleStartRestTimer}
              onControlRestTimer={handleControlRestTimer}
              onFinishWorkout={handleFinishWorkout}
              onSelectExercise={setSelectedExercise}
              onSelectWorkout={setSelectedWorkout}
              onRepeatWorkout={handleRepeatWorkout}
              onStartRoutine={handleStartRoutine}
              onStartFeaturedProgram={handleStartFeaturedProgram}
              onOpenVideoModal={setVideoModal}
              onShareWorkoutToFeed={async (w, caption) => {
                await createActivityPost({
                  uid: account.uid,
                  profile,
                  workoutId: w.id,
                  workoutTitle: w.title,
                  durationSeconds: w.durationSeconds,
                  totalVolume: w.totalVolume,
                  totalSets: w.totalSets,
                  prsCount: w.prsCount,
                  caption: caption.trim() || `Logged ${w.title} (${w.totalSets} sets).`,
                  visibility: account.isPublicProfile ? 'public' : 'friends',
                });
                await loadUserWorkspace(account.uid);
              }}
              onRefreshWorkoutsAndRoutines={() => loadUserWorkspace(account.uid)}
              onNavigate={setScreen}
            />
          )}

          {activeSection === 'friends' && (
            <SocialSuite
              screen={screen}
              account={account}
              profile={profile}
              friends={friends}
              incomingRequests={incomingRequests}
              outgoingRequests={outgoingRequests}
              feedPosts={feedPosts}
              workouts={workouts}
              selectedPublicUser={selectedPublicUser}
              onSelectPublicUser={setSelectedPublicUser}
              onChallengeFriend={(user) => {
                setPreselectedInviteFriend(user);
                setScreen('create_competition');
              }}
              onRefreshSocial={() => loadUserWorkspace(account.uid)}
              onNavigate={setScreen}
            />
          )}

          {activeSection === 'compete' && (
            <CompeteSuite
              screen={screen}
              account={account}
              profile={profile}
              friends={friends}
              joinedCompetitions={joinedCompetitions}
              publicCompetitions={publicCompetitions}
              competitionInvites={competitionInvites}
              selectedCompetition={selectedCompetition}
              preselectedInviteFriend={preselectedInviteFriend}
              onSelectCompetition={setSelectedCompetition}
              onRefreshCompetitions={() => loadUserWorkspace(account.uid)}
              onNavigate={setScreen}
            />
          )}

          {isPublicPage(screen) && (
            <PublicPages
              page={screen}
              isAuthenticated
              defaultName={profile.displayName}
              defaultEmail={account.email}
              onNavigate={setScreen}
            />
          )}

          {!isPublicPage(screen) && (activeSection === 'progress' || activeSection === 'profile') && (
            <ProgressProfileSuite
              screen={screen}
              account={account}
              profile={profile}
              workouts={workouts}
              personalRecords={personalRecords}
              achievements={achievements}
              notifications={notifications}
              friendsCount={friends.length}
              joinedCompetitions={joinedCompetitions}
              allExercises={allExercises}
              healthMetrics={healthMetrics}
              onHealthMetricsUpdated={setHealthMetrics}
              isDarkTheme={isDarkTheme}
              onToggleTheme={setIsDarkTheme}
              onRefreshAll={() => loadUserWorkspace(account.uid)}
              onNavigate={setScreen}
            />
          )}
        </main>
      </div>

      {/* Floating Liquid Glass Mobile Dock */}
      <nav className="lg:hidden fixed bottom-2.5 inset-x-2.5 z-30 h-16 px-1.5 rounded-[24px] liquid-glass-elevated grid grid-cols-6 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.section;
          return (
            <button
              key={item.section}
              onClick={() => setScreen(item.targetScreen)}
              className={`min-h-[44px] mx-0.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all ${
                isActive
                  ? 'bg-[#8CE62E]/22 text-[#4D940A] dark:text-[#8CE62E] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* In-App Exercise & Workout Video Tutorial Modal */}
      {videoModal && (
        <ExerciseVideoModal
          title={videoModal.title}
          items={videoModal.items}
          initialIndex={videoModal.initialIndex}
          allExercises={allExercises}
          onClose={() => setVideoModal(null)}
        />
      )}
    </div>
  );
}
