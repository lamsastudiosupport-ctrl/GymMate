import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Clock,
  CloudOff,
  Crown,
  Dumbbell,
  History,
  Link2,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Save,
  ScanLine,
  Search,
  Share2,
  SkipForward,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  Unlink,
  Video,
  X,
} from 'lucide-react';
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  type EquipmentCategory,
  FEATURED_WORKOUT_PROGRAMS,
  getEquipmentCategory,
  getExercisePhotoUrl,
  isMachineEquipment,
  MUSCLE_GROUPS,
} from '../data/exercises';
import { createCustomExercise, deleteWorkoutRoutine, deleteWorkoutSession, saveWorkoutRoutine } from '../lib/gymmateService';
import { useI18n } from '../lib/i18n';
import { displayWeight, estimate1RM, formatClock, formatDuration, formatRelativeTime, formatVolume, toKg } from '../lib/utils';
import type {
  AppScreen,
  ExerciseDefinition,
  FeaturedWorkoutProgram,
  MuscleGroup,
  PendingWorkoutSync,
  PersonalRecord,
  RoutineExerciseItem,
  UserAccount,
  WorkoutExerciseLog,
  WorkoutRoutine,
  WorkoutSession,
} from '../types/gymmate';
import { ExercisePhoto } from './BrandMark';
import type { VideoModalItem } from './ExerciseVideoModal';
import { MuscleDiagram } from './MuscleDiagram';

export interface ActiveWorkoutDraft {
  title: string;
  notes: string;
  routineId: string;
  elapsedSeconds: number;
  paused: boolean;
  exercises: WorkoutExerciseLog[];
}

export interface RestTimerState {
  active: boolean;
  paused: boolean;
  totalSeconds: number;
  remainingSeconds: number;
}

interface WorkoutSuiteProps {
  screen: AppScreen;
  account: UserAccount;
  allExercises: ExerciseDefinition[];
  workouts: WorkoutSession[];
  routines: WorkoutRoutine[];
  personalRecords: Record<string, PersonalRecord>;
  activeDraft: ActiveWorkoutDraft;
  restTimer: RestTimerState;
  isOnline: boolean;
  pendingSyncQueue: PendingWorkoutSync[];
  isSyncingOffline: boolean;
  onSyncOfflineWorkouts: () => Promise<void>;
  selectedExercise: ExerciseDefinition | null;
  selectedWorkout: WorkoutSession | null;
  onUpdateDraft: React.Dispatch<React.SetStateAction<ActiveWorkoutDraft>>;
  onStartRestTimer: (seconds: number) => void;
  onControlRestTimer: (action: 'toggle' | 'skip' | 'reset' | 'adjust', delta?: number) => void;
  onFinishWorkout: (opts: { shareToFeed: boolean; caption: string; description?: string; isPublic: boolean }) => Promise<void>;
  onSelectExercise: (ex: ExerciseDefinition) => void;
  onSelectWorkout: (w: WorkoutSession) => void;
  onRepeatWorkout: (w: WorkoutSession) => void;
  onStartRoutine: (r: WorkoutRoutine) => void;
  onStartFeaturedProgram: (program: FeaturedWorkoutProgram) => void;
  onOpenVideoModal: (payload: { title?: string; items: VideoModalItem[]; initialIndex?: number }) => void;
  onShareWorkoutToFeed: (w: WorkoutSession, caption: string) => Promise<void>;
  onRefreshWorkoutsAndRoutines: () => Promise<void>;
  onNavigate: (screen: AppScreen) => void;
}

export function WorkoutSuite({
  screen,
  account,
  allExercises,
  workouts,
  routines,
  personalRecords,
  activeDraft,
  restTimer,
  isOnline,
  pendingSyncQueue,
  isSyncingOffline,
  onSyncOfflineWorkouts,
  selectedExercise,
  selectedWorkout,
  onUpdateDraft,
  onStartRestTimer,
  onControlRestTimer,
  onFinishWorkout,
  onSelectExercise,
  onSelectWorkout,
  onRepeatWorkout,
  onStartRoutine,
  onStartFeaturedProgram,
  onOpenVideoModal,
  onShareWorkoutToFeed,
  onRefreshWorkoutsAndRoutines,
  onNavigate,
}: WorkoutSuiteProps) {
  const { t, tm, td, tx, tp } = useI18n();
  const unit = account.weightUnit;
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerMuscle, setPickerMuscle] = useState<'All' | MuscleGroup>('All');
  const [pickerEquipFilter, setPickerEquipFilter] = useState<EquipmentCategory>('all');
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [shareToFeed, setShareToFeed] = useState(account.shareWorkoutsDefault);
  const [feedCaption, setFeedCaption] = useState('');
  const [workoutDesc, setWorkoutDesc] = useState('');
  const [isPublicWorkout, setIsPublicWorkout] = useState(account.isPublicProfile);
  const [savingWorkout, setSavingWorkout] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [supersetMenuIdx, setSupersetMenuIdx] = useState<number | null>(null);
  const [supersetNextHint, setSupersetNextHint] = useState('');

  useEffect(() => {
    setErrorMsg('');
    setSupersetMenuIdx(null);
    setSupersetNextHint('');
  }, [screen]);

  // Exercise library & custom exercise state
  const [libSearch, setLibSearch] = useState('');
  const [libMuscle, setLibMuscle] = useState<'All' | MuscleGroup>('All');
  const [libEquipFilter, setLibEquipFilter] = useState<EquipmentCategory>('all');
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>('Chest');
  const [customEquip, setCustomEquip] = useState('Dumbbells');
  const [customInstr, setCustomInstr] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [savingCustom, setSavingCustom] = useState(false);

  // Create Routine state
  const [routineName, setRoutineName] = useState('');
  const [routineDesc, setRoutineDesc] = useState('');
  const [routineEstMin, setRoutineEstMin] = useState(45);
  const [routineExercises, setRoutineExercises] = useState<RoutineExerciseItem[]>([]);
  const [routinePickerOpen, setRoutinePickerOpen] = useState(false);
  const [savingRoutine, setSavingRoutine] = useState(false);

  // Workout history & details state
  const [historySearch, setHistorySearch] = useState('');
  const [historyPrOnly, setHistoryPrOnly] = useState(false);
  const [shareCaptionModal, setShareCaptionModal] = useState('');
  const [sharingPost, setSharingPost] = useState(false);
  const [shareSuccess, setShareSuccess] = useState('');

  const getPreviousPerformance = (exerciseId: string) => {
    for (const w of workouts) {
      const found = w.exercises.find((e) => e.exerciseId === exerciseId);
      if (found && found.sets.length > 0) {
        return {
          dateLabel: formatRelativeTime(w.createdAt),
          sets: found.sets,
        };
      }
    }
    return null;
  };

  const addExerciseToDraft = (ex: ExerciseDefinition) => {
    const prev = getPreviousPerformance(ex.id);
    const defaultWeight = prev?.sets[0]?.weight ?? 20;
    const defaultReps = prev?.sets[0]?.reps ?? 10;

    onUpdateDraft((draft) => ({
      ...draft,
      exercises: [
        ...draft.exercises,
        {
          exerciseId: ex.id,
          exerciseName: ex.name,
          muscleGroup: ex.muscleGroup,
          notes: '',
          restSeconds: account.defaultRestSeconds || 90,
          sets: [
            {
              id: `set_${Date.now()}_1`,
              setNumber: 1,
              weight: defaultWeight,
              reps: defaultReps,
              completed: false,
            },
          ],
        },
      ],
    }));
    setShowExercisePicker(false);
  };

  const handleAddSet = (exIdx: number) => {
    onUpdateDraft((draft) => {
      const exercises = [...draft.exercises];
      const target = exercises[exIdx];
      const lastSet = target.sets[target.sets.length - 1];
      exercises[exIdx] = {
        ...target,
        sets: [
          ...target.sets,
          {
            id: `set_${Date.now()}_${target.sets.length + 1}`,
            setNumber: target.sets.length + 1,
            weight: lastSet?.weight ?? 20,
            reps: lastSet?.reps ?? 10,
            completed: false,
          },
        ],
      };
      return { ...draft, exercises };
    });
  };

  const handleUpdateSet = (exIdx: number, setIdx: number, field: 'weight' | 'reps', rawVal: number) => {
    onUpdateDraft((draft) => {
      const exercises = [...draft.exercises];
      const target = exercises[exIdx];
      const sets = [...target.sets];
      const current = sets[setIdx];
      const val = Number.isFinite(rawVal) ? Math.max(0, rawVal) : 0;
      sets[setIdx] = {
        ...current,
        [field]: field === 'weight' ? toKg(val, unit) : Math.round(val),
      };
      exercises[exIdx] = { ...target, sets };
      return { ...draft, exercises };
    });
  };

  const cleanupSupersetSingletons = (list: WorkoutExerciseLog[]): WorkoutExerciseLog[] => {
    const counts = new Map<string, number>();
    list.forEach((ex) => {
      if (ex.supersetGroup) {
        counts.set(ex.supersetGroup, (counts.get(ex.supersetGroup) || 0) + 1);
      }
    });
    return list.map((ex) =>
      ex.supersetGroup && (counts.get(ex.supersetGroup) || 0) < 2
        ? { ...ex, supersetGroup: undefined }
        : ex
    );
  };

  const getNextSupersetLetter = (list: WorkoutExerciseLog[]): string => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const used = new Set(list.map((e) => e.supersetGroup).filter(Boolean));
    for (const ch of alphabet) {
      if (!used.has(ch)) return ch;
    }
    return `S${used.size + 1}`;
  };

  const handleLinkSupersetPair = (idxA: number, idxB: number) => {
    onUpdateDraft((draft) => {
      const list = [...draft.exercises];
      if (!list[idxA] || !list[idxB] || idxA === idxB) return draft;
      const group = list[idxA].supersetGroup || list[idxB].supersetGroup || getNextSupersetLetter(list);
      const updated = list.map((ex, i) => (i === idxA || i === idxB ? { ...ex, supersetGroup: group } : ex));

      // Keep superset members adjacent by moving idxB directly after the last member of `group`
      if (Math.abs(idxA - idxB) > 1) {
        const moved = updated[idxB];
        const withoutMoved = updated.filter((_, i) => i !== idxB);
        let insertAt = -1;
        withoutMoved.forEach((ex, i) => {
          if (ex.supersetGroup === group) insertAt = i;
        });
        if (insertAt >= 0) {
          withoutMoved.splice(insertAt + 1, 0, moved);
          return { ...draft, exercises: cleanupSupersetSingletons(withoutMoved) };
        }
      }
      return { ...draft, exercises: cleanupSupersetSingletons(updated) };
    });
    setSupersetMenuIdx(null);
  };

  const handleJoinSupersetGroup = (exIdx: number, group: string) => {
    onUpdateDraft((draft) => {
      const list = [...draft.exercises];
      const item = list[exIdx];
      if (!item) return draft;
      const updatedItem: WorkoutExerciseLog = { ...item, supersetGroup: group };
      const withoutItem = list.filter((_, i) => i !== exIdx);
      let lastGroupIdx = -1;
      withoutItem.forEach((ex, i) => {
        if (ex.supersetGroup === group) lastGroupIdx = i;
      });
      if (lastGroupIdx >= 0) {
        withoutItem.splice(lastGroupIdx + 1, 0, updatedItem);
      } else {
        withoutItem.splice(exIdx, 0, updatedItem);
      }
      return { ...draft, exercises: cleanupSupersetSingletons(withoutItem) };
    });
    setSupersetMenuIdx(null);
  };

  const handleUnlinkSuperset = (exIdx: number) => {
    onUpdateDraft((draft) => {
      const next = draft.exercises.map((ex, i) => (i === exIdx ? { ...ex, supersetGroup: undefined } : ex));
      return { ...draft, exercises: cleanupSupersetSingletons(next) };
    });
    setSupersetMenuIdx(null);
  };

  const handleUngroupSuperset = (group: string) => {
    onUpdateDraft((draft) => ({
      ...draft,
      exercises: draft.exercises.map((ex) =>
        ex.supersetGroup === group ? { ...ex, supersetGroup: undefined } : ex
      ),
    }));
  };

  const handleToggleSetComplete = (exIdx: number, setIdx: number) => {
    let becameCompleted = false;
    let restSec = account.defaultRestSeconds || 90;
    let nextHint = '';
    let shouldStartRest = true;

    onUpdateDraft((draft) => {
      const exercises = [...draft.exercises];
      const target = exercises[exIdx];
      const sets = [...target.sets];
      const nextCompleted = !sets[setIdx].completed;
      becameCompleted = nextCompleted;
      restSec = target.restSeconds || account.defaultRestSeconds || 90;
      sets[setIdx] = { ...sets[setIdx], completed: nextCompleted };
      exercises[exIdx] = { ...target, sets };

      if (nextCompleted && target.supersetGroup) {
        const groupIndices = exercises
          .map((e, i) => (e.supersetGroup === target.supersetGroup ? i : -1))
          .filter((i) => i >= 0);
        const pos = groupIndices.indexOf(exIdx);
        if (pos >= 0 && pos < groupIndices.length - 1) {
          const nextEx = exercises[groupIndices[pos + 1]];
          const nextLabel = `${target.supersetGroup}${pos + 2}`;
          nextHint = t('upNextInSuperset', {
            label: nextLabel,
            name: tx(nextEx.exerciseId, nextEx.exerciseName),
          });
          shouldStartRest = false;
        } else if (groupIndices.length > 1) {
          nextHint = '';
          shouldStartRest = true;
        }
      }
      return { ...draft, exercises };
    });

    if (becameCompleted) {
      setSupersetNextHint(nextHint);
      if (shouldStartRest) {
        onStartRestTimer(restSec);
      }
    }
  };

  const handleRemoveSet = (exIdx: number, setIdx: number) => {
    onUpdateDraft((draft) => {
      const exercises = [...draft.exercises];
      const target = exercises[exIdx];
      const filtered = target.sets
        .filter((_, idx) => idx !== setIdx)
        .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
      if (filtered.length === 0) {
        return {
          ...draft,
          exercises: cleanupSupersetSingletons(exercises.filter((_, idx) => idx !== exIdx)),
        };
      }
      exercises[exIdx] = { ...target, sets: filtered };
      return { ...draft, exercises };
    });
  };

  const completedSetsCount = useMemo(
    () => activeDraft.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.completed && s.reps > 0).length, 0),
    [activeDraft.exercises]
  );

  const liveTotalVolumeKg = useMemo(
    () =>
      activeDraft.exercises.reduce(
        (acc, ex) =>
          acc +
          ex.sets
            .filter((s) => s.completed && s.reps > 0)
            .reduce((sAcc, s) => sAcc + s.weight * s.reps, 0),
        0
      ),
    [activeDraft.exercises]
  );

  const filteredPickerExercises = useMemo(() => {
    return allExercises.filter((ex) => {
      const matchMuscle = pickerMuscle === 'All' || ex.muscleGroup === pickerMuscle;
      const matchEquip = pickerEquipFilter === 'all' || getEquipmentCategory(ex.equipment) === pickerEquipFilter;
      const q = pickerSearch.trim().toLowerCase();
      const localizedName = tx(ex.id, ex.name).toLowerCase();
      const matchQuery =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        localizedName.includes(q) ||
        ex.equipment.toLowerCase().includes(q);
      return matchMuscle && matchEquip && matchQuery;
    });
  }, [allExercises, pickerMuscle, pickerEquipFilter, pickerSearch, tx]);

  const filteredLibExercises = useMemo(() => {
    return allExercises.filter((ex) => {
      const matchMuscle = libMuscle === 'All' || ex.muscleGroup === libMuscle;
      const matchEquip = libEquipFilter === 'all' || getEquipmentCategory(ex.equipment) === libEquipFilter;
      const q = libSearch.trim().toLowerCase();
      const localizedName = tx(ex.id, ex.name).toLowerCase();
      const matchQuery =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        localizedName.includes(q) ||
        ex.equipment.toLowerCase().includes(q);
      return matchMuscle && matchEquip && matchQuery;
    });
  }, [allExercises, libMuscle, libEquipFilter, libSearch, tx]);

  const exerciseHistoryChart = useMemo(() => {
    if (!selectedExercise) return [];
    return [...workouts]
      .reverse()
      .map((w) => {
        const matched = w.exercises.find((e) => e.exerciseId === selectedExercise.id);
        if (!matched || matched.sets.length === 0) return null;
        const maxWeight = Math.max(...matched.sets.map((s) => s.weight));
        const best1RM = Math.max(...matched.sets.map((s) => estimate1RM(s.weight, s.reps)));
        return {
          date: w.dayKey.slice(5),
          maxWeight: displayWeight(maxWeight, unit),
          est1RM: displayWeight(best1RM, unit),
        };
      })
      .filter((x): x is { date: string; maxWeight: number; est1RM: number } => x !== null);
  }, [selectedExercise, workouts, unit]);

  // -------------------------------------------------------------------------
  // Screen 9: Active Workout Screen
  // -------------------------------------------------------------------------
  if (screen === 'active_workout') {
    const restProgressPct =
      restTimer.totalSeconds > 0
        ? Math.max(0, Math.min(100, (restTimer.remainingSeconds / restTimer.totalSeconds) * 100))
        : 100;
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (restProgressPct / 100) * circumference;

    return (
      <div className="space-y-6 pb-8">
        {!isOnline && (
          <div className="rounded-2xl bg-amber-950/40 border border-amber-700/60 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-200">
            <span className="inline-flex items-center gap-2 font-semibold">
              <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
              {t('offlineWorkoutBanner')}
            </span>
          </div>
        )}

        {/* Top Workout Header */}
        <section className="rounded-2xl liquid-glass p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <input
                type="text"
                maxLength={100}
                value={activeDraft.title}
                onChange={(e) => onUpdateDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder={t('headerWorkout')}
                className="w-full text-2xl font-bold font-display bg-transparent text-slate-900 dark:text-white focus:outline-none border-b border-transparent focus:border-[#8CE62E] pb-1"
              />
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular mt-1">
                <span className="inline-flex items-center gap-1.5 text-[#66B814] dark:text-[#8CE62E] font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  {formatClock(activeDraft.elapsedSeconds)}
                </span>
                <span>{t('completedSetsCount', { count: completedSetsCount })}</span>
                <span>{t('volumeShort', { val: formatVolume(liveTotalVolumeKg, unit) })}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onUpdateDraft((d) => ({ ...d, paused: !d.paused }))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap"
              >
                {activeDraft.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {activeDraft.paused ? t('resume') : t('pause')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (completedSetsCount === 0) {
                    setErrorMsg('Mark at least one set with reps as completed before finishing your workout.');
                    return;
                  }
                  setErrorMsg('');
                  setShowFinishModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold shadow-lg shadow-[#8CE62E]/25 whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                {t('finishWorkout')}
              </button>
            </div>
          </div>

          <input
            type="text"
            maxLength={500}
            value={activeDraft.notes}
            onChange={(e) => onUpdateDraft((d) => ({ ...d, notes: e.target.value }))}
            placeholder={t('sessionNotesPlaceholder')}
            className="w-full px-3.5 py-2 rounded-xl liquid-glass-input text-xs text-slate-700 dark:text-slate-300 placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
          />

          {errorMsg ? (
            <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-800/60 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          ) : null}
        </section>

        {/* Prominent Neon Lime Circular Rest Timer Ring */}
        <section className="rounded-3xl liquid-glass border-[#8CE62E]/45 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="7"
                  fill="none"
                  className="text-slate-200 dark:text-[#18251D]"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  stroke="#8CE62E"
                  strokeWidth="7"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold font-mono-tabular text-slate-900 dark:text-white leading-none">
                  {formatClock(restTimer.active ? restTimer.remainingSeconds : account.defaultRestSeconds || 90)}
                </span>
                <span className="text-[10px] font-medium text-slate-400 mt-1">{t('restTimeLabel')}</span>
              </div>
            </div>

            <div>
              <p className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#8CE62E]" />
                {restTimer.active
                  ? restTimer.paused
                    ? t('restPaused')
                    : t('restCountingDown')
                  : t('autoRestTimer')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('autoRestDesc')}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                {[45, 60, 90, 120, 180].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onStartRestTimer(sec)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-bold transition-colors ${
                      restTimer.totalSeconds === sec && restTimer.active
                        ? 'bg-[#8CE62E] text-[#060A08]'
                        : 'liquid-glass-subtle text-slate-600 dark:text-slate-300 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onControlRestTimer('adjust', -15)}
              className="px-3 py-2 rounded-xl liquid-glass-subtle text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1B2B22]"
            >
              -15s
            </button>
            <button
              type="button"
              onClick={() => onControlRestTimer('adjust', 15)}
              className="px-3 py-2 rounded-xl liquid-glass-subtle text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1B2B22]"
            >
              +15s
            </button>
            {restTimer.active ? (
              <>
                <button
                  type="button"
                  onClick={() => onControlRestTimer('toggle')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
                >
                  {restTimer.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {restTimer.paused ? t('resume') : t('pause')}
                </button>
                <button
                  type="button"
                  onClick={() => onControlRestTimer('reset')}
                  className="p-2 rounded-xl liquid-glass-subtle text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1B2B22]"
                  title="Reset Timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onControlRestTimer('skip')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl liquid-glass-subtle text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1B2B22]"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  {t('skip')}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onStartRestTimer(account.defaultRestSeconds || 90)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {t('startRest')}
              </button>
            )}
          </div>
        </section>

        {/* Exercises List */}
        {activeDraft.exercises.length === 0 ? (
          <div className="rounded-2xl liquid-glass p-10 text-center space-y-4">
            <Dumbbell className="w-10 h-10 text-[#8CE62E] mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                {t('addFirstExercise')}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {t('addFirstExerciseDesc')}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowExercisePicker(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold"
              >
                <Plus className="w-4 h-4" />
                {t('addExercise')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('machine_scanner')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#8CE62E]/12 hover:bg-[#8CE62E]/20 border border-[#8CE62E]/40 text-[#66B814] dark:text-[#8CE62E] text-sm font-bold"
              >
                <ScanLine className="w-4 h-4" />
                {t('scanMachine')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('workout_history')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl liquid-glass-subtle text-slate-800 dark:text-white text-sm font-semibold"
              >
                <History className="w-4 h-4" />
                {t('repeatPastWorkout')}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {supersetNextHint ? (
              <div className="rounded-2xl bg-[#8CE62E]/12 border border-[#8CE62E]/45 px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-2 font-bold text-[#66B814] dark:text-[#8CE62E]">
                  <Link2 className="w-4 h-4 shrink-0" />
                  {supersetNextHint}
                </span>
                <button
                  type="button"
                  onClick={() => setSupersetNextHint('')}
                  className="text-slate-400 hover:text-white"
                  aria-label="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}

            {(() => {
              const existingGroups = Array.from(
                new Set(activeDraft.exercises.map((e) => e.supersetGroup).filter((g): g is string => Boolean(g)))
              ).sort();

              type RenderBlock =
                | { kind: 'single'; idx: number }
                | { kind: 'superset'; group: string; indices: number[] };

              const blocks: RenderBlock[] = [];
              let cursor = 0;
              while (cursor < activeDraft.exercises.length) {
                const g = activeDraft.exercises[cursor].supersetGroup;
                if (g) {
                  const indices: number[] = [cursor];
                  let next = cursor + 1;
                  while (next < activeDraft.exercises.length && activeDraft.exercises[next].supersetGroup === g) {
                    indices.push(next);
                    next += 1;
                  }
                  if (indices.length > 1) {
                    blocks.push({ kind: 'superset', group: g, indices });
                    cursor = next;
                    continue;
                  }
                }
                blocks.push({ kind: 'single', idx: cursor });
                cursor += 1;
              }

              const renderExerciseCard = (exIdx: number, inSupersetLabel?: string) => {
                const ex = activeDraft.exercises[exIdx];
                const prev = getPreviousPerformance(ex.exerciseId);
                const pr = personalRecords[ex.exerciseId];
                const photoUrl = getExercisePhotoUrl(ex.exerciseId, ex.muscleGroup, allExercises);
                const displayName = tx(ex.exerciseId, ex.exerciseName);
                const menuOpen = supersetMenuIdx === exIdx;

                return (
                  <div
                    key={`${ex.exerciseId}_${exIdx}`}
                    className={
                      inSupersetLabel
                        ? 'rounded-2xl liquid-glass-subtle p-4 sm:p-5 space-y-4'
                        : 'rounded-2xl liquid-glass p-5 space-y-4'
                    }
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenVideoModal({
                              title: t('videoTutorial'),
                              items: [{ exerciseId: ex.exerciseId, exerciseName: ex.exerciseName, muscleGroup: ex.muscleGroup }],
                            })
                          }
                          className="relative w-14 h-14 rounded-xl border border-slate-200 dark:border-white/12 overflow-hidden shrink-0 group"
                          title={t('watchVideo')}
                          aria-label={t('watchVideo')}
                        >
                          <ExercisePhoto
                            src={photoUrl}
                            alt={displayName}
                            className="w-full h-full group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/35 group-hover:bg-black/50 flex items-center justify-center transition-colors">
                            <span className="w-6 h-6 rounded-full bg-black/70 border border-[#8CE62E]/70 flex items-center justify-center text-[#8CE62E]">
                              <Play className="w-3 h-3 fill-current" />
                            </span>
                          </div>
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {inSupersetLabel && (
                              <span className="px-2 py-0.5 rounded-md bg-[#8CE62E] text-[#060A08] font-mono-tabular text-[11px] font-extrabold shrink-0">
                                {inSupersetLabel}
                              </span>
                            )}
                            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white truncate">
                              {displayName}
                            </h3>
                            <span className="text-xs text-[#66B814] dark:text-[#8CE62E] font-medium">
                              {tm(ex.muscleGroup)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-tabular">
                            {pr ? (
                              <span className="text-[#8CE62E] font-medium">
                                {t('allTimePr')}: {displayWeight(pr.maxWeight, unit)} {unit} × {pr.bestReps}
                              </span>
                            ) : null}
                            {prev ? (
                              <span>
                                {t('colPrevious')} ({prev.dateLabel}):{' '}
                                {prev.sets
                                  .slice(0, 3)
                                  .map((s) => `${displayWeight(s.weight, unit)}${unit}×${s.reps}`)
                                  .join(', ')}
                              </span>
                            ) : (
                              <span>{t('firstTimeExercise')}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ex.supersetGroup ? (
                          <button
                            type="button"
                            onClick={() => handleUnlinkSuperset(exIdx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg liquid-glass-subtle hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 hover:text-rose-300 border border-slate-300 dark:border-white/12 text-xs font-semibold transition-colors whitespace-nowrap"
                            title={t('unlinkSuperset')}
                          >
                            <Unlink className="w-3.5 h-3.5" />
                            {t('unlinkSuperset')}
                          </button>
                        ) : activeDraft.exercises.length > 1 ? (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setSupersetMenuIdx(menuOpen ? null : exIdx)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                                menuOpen
                                  ? 'bg-[#8CE62E] text-[#060A08] border-[#8CE62E]'
                                  : 'liquid-glass-subtle hover:border-[#8CE62E]/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/12'
                              }`}
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              {t('superset')}
                            </button>
                            {menuOpen && (
                              <div className="absolute end-0 top-full mt-1.5 z-30 w-56 rounded-2xl liquid-glass border-[#8CE62E]/50 shadow-2xl p-2 space-y-1">
                                {existingGroups.length > 0 && (
                                  <div className="pb-1 mb-1 border-b border-slate-200 dark:border-white/12 space-y-1">
                                    {existingGroups.map((g) => (
                                      <button
                                        key={g}
                                        type="button"
                                        onClick={() => handleJoinSupersetGroup(exIdx, g)}
                                        className="w-full text-start px-3 py-1.5 rounded-lg text-xs font-semibold text-[#66B814] dark:text-[#8CE62E] hover:bg-[#8CE62E]/12 flex items-center gap-2"
                                      >
                                        <Link2 className="w-3.5 h-3.5" />
                                        {t('addToSuperset', { group: g })}
                                      </button>
                                    ))}
                                  </div>
                                )}
                                <p className="px-2.5 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  {t('linkSuperset')}
                                </p>
                                {activeDraft.exercises.map((other, oIdx) => {
                                  if (oIdx === exIdx) return null;
                                  const otherName = tx(other.exerciseId, other.exerciseName);
                                  return (
                                    <button
                                      key={`${other.exerciseId}_${oIdx}`}
                                      type="button"
                                      onClick={() => handleLinkSupersetPair(exIdx, oIdx)}
                                      className="w-full text-start px-3 py-1.5 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-white/45 dark:hover:bg-white/10 truncate"
                                    >
                                      {other.supersetGroup ? `[${other.supersetGroup}] ` : ''}
                                      {otherName}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ) : null}

                        <button
                          type="button"
                          onClick={() =>
                            onOpenVideoModal({
                              title: t('videoTutorial'),
                              items: [{ exerciseId: ex.exerciseId, exerciseName: ex.exerciseName, muscleGroup: ex.muscleGroup }],
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#8CE62E]/12 hover:bg-[#8CE62E] text-[#66B814] dark:text-[#8CE62E] hover:text-[#060A08] border border-[#8CE62E]/35 text-xs font-bold transition-colors whitespace-nowrap"
                        >
                          <Video className="w-3.5 h-3.5" />
                          {t('watchVideo')}
                        </button>
                        <select
                          value={ex.restSeconds}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onUpdateDraft((d) => {
                              const next = [...d.exercises];
                              next[exIdx] = { ...next[exIdx], restSeconds: val };
                              return { ...d, exercises: next };
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-lg liquid-glass-subtle text-xs font-mono-tabular text-slate-700 dark:text-slate-200"
                          title="Exercise rest duration"
                        >
                          {[45, 60, 90, 120, 150, 180].map((s) => (
                            <option key={s} value={s}>
                              {s}s
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraft((d) => ({
                              ...d,
                              exercises: cleanupSupersetSingletons(d.exercises.filter((_, i) => i !== exIdx)),
                            }))
                          }
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                          title="Remove exercise"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Exercise notes */}
                    <input
                      type="text"
                      maxLength={200}
                      value={ex.notes}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateDraft((d) => {
                          const next = [...d.exercises];
                          next[exIdx] = { ...next[exIdx], notes: val };
                          return { ...d, exercises: next };
                        });
                      }}
                      placeholder={t('exerciseNotesPlaceholder')}
                      className="w-full px-3 py-2 rounded-xl liquid-glass-input text-xs text-slate-700 dark:text-slate-300 placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                    />

                    {/* Sets Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-start border-collapse">
                        <thead>
                          <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/12">
                            <th className="py-2 pe-3 font-medium w-14 text-start">{t('colSet')}</th>
                            <th className="py-2 pe-3 font-medium text-start">{t('colPrevious')}</th>
                            <th className="py-2 pe-3 font-medium w-28 text-start">{t('colWeight', { unit })}</th>
                            <th className="py-2 pe-3 font-medium w-24 text-start">{t('colReps')}</th>
                            <th className="py-2 text-end font-medium w-24">{t('colDone')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                          {ex.sets.map((s, setIdx) => {
                            const prevSet = prev?.sets[setIdx];
                            return (
                              <tr
                                key={s.id}
                                className={`transition-colors ${s.completed ? 'bg-[#8CE62E]/10' : ''}`}
                              >
                                <td className="py-2.5 pr-3 font-mono-tabular text-sm font-semibold text-slate-700 dark:text-slate-300">
                                  {s.setNumber}
                                </td>
                                <td className="py-2.5 pr-3 font-mono-tabular text-xs text-slate-400">
                                  {prevSet ? `${displayWeight(prevSet.weight, unit)} × ${prevSet.reps}` : '—'}
                                </td>
                                <td className="py-2.5 pr-3">
                                  <input
                                    type="number"
                                    min={0}
                                    step={unit === 'lbs' ? 2.5 : 1.25}
                                    value={displayWeight(s.weight, unit)}
                                    onChange={(e) => handleUpdateSet(exIdx, setIdx, 'weight', parseFloat(e.target.value))}
                                    className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#060A08] border border-slate-200 dark:border-white/12 text-sm font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:border-[#8CE62E]"
                                  />
                                </td>
                                <td className="py-2.5 pr-3">
                                  <input
                                    type="number"
                                    min={0}
                                    max={500}
                                    value={s.reps}
                                    onChange={(e) => handleUpdateSet(exIdx, setIdx, 'reps', parseInt(e.target.value, 10))}
                                    className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#060A08] border border-slate-200 dark:border-white/12 text-sm font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:border-[#8CE62E]"
                                  />
                                </td>
                                <td className="py-2.5 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleSetComplete(exIdx, setIdx)}
                                      className={`w-10 h-9 rounded-lg flex items-center justify-center transition-colors ${
                                        s.completed
                                          ? 'bg-[#8CE62E] text-[#060A08]'
                                          : 'liquid-glass-subtle text-slate-400 hover:text-white border border-slate-200 dark:border-white/12'
                                      }`}
                                      aria-label={`Mark set ${s.setNumber} completed`}
                                    >
                                      <Check className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveSet(exIdx, setIdx)}
                                      className="p-2 text-slate-400 hover:text-rose-400"
                                      aria-label="Remove set"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddSet(exIdx)}
                      className="w-full py-2.5 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t('addSet')}
                    </button>
                  </div>
                );
              };

              return blocks.map((block, bIdx) => {
                if (block.kind === 'single') {
                  return renderExerciseCard(block.idx);
                }
                const groupItems = block.indices.map((i) => ({
                  exerciseId: activeDraft.exercises[i].exerciseId,
                  exerciseName: activeDraft.exercises[i].exerciseName,
                  muscleGroup: activeDraft.exercises[i].muscleGroup,
                }));
                return (
                  <div
                    key={`superset_${block.group}_${bIdx}`}
                    className="rounded-3xl liquid-glass border-[#8CE62E]/50 shadow-[0_0_32px_-12px_rgba(140,230,46,0.35)] p-4 sm:p-5 space-y-4 shadow-lg shadow-[#8CE62E]/5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-white/12">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#8CE62E]/15 border border-[#8CE62E]/40 text-xs font-extrabold text-[#66B814] dark:text-[#8CE62E]">
                          <Link2 className="w-3.5 h-3.5" />
                          {t('superset')} {block.group}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {block.indices.length} {t('exercises')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenVideoModal({
                              title: `${t('superset')} ${block.group}`,
                              items: groupItems,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg liquid-glass-subtle hover:bg-white/12 transition-colors text-xs font-semibold text-slate-200"
                        >
                          <Video className="w-3.5 h-3.5 text-[#8CE62E]" />
                          {t('watchVideo')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUngroupSuperset(block.group)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg liquid-glass-subtle hover:bg-rose-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-300 border border-slate-200 dark:border-white/12"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                          {t('ungroupSuperset')}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {block.indices.map((exIdx, pos) =>
                        renderExerciseCard(exIdx, `${block.group}${pos + 1}`)
                      )}
                    </div>
                  </div>
                );
              });
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowExercisePicker(true)}
                className="w-full py-3.5 rounded-2xl border border-dashed border-slate-300 dark:border-[#2A3F32] hover:border-[#8CE62E] text-sm font-semibold text-[#66B814] dark:text-[#8CE62E] transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {t('addAnotherExercise')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('machine_scanner')}
                className="w-full py-3.5 rounded-2xl border border-dashed border-[#8CE62E]/40 hover:border-[#8CE62E] bg-[#8CE62E]/5 text-sm font-semibold text-[#66B814] dark:text-[#8CE62E] transition-colors flex items-center justify-center gap-2"
              >
                <ScanLine className="w-4 h-4" />
                {t('scanMachine')}
              </button>
            </div>
          </div>
        )}

        {/* Exercise Picker Modal */}
        {showExercisePicker && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-2xl liquid-glass rounded-3xl p-6 max-h-[85vh] flex flex-col space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">{t('selectExercise')}</h2>
                <button onClick={() => setShowExercisePicker(false)} className="p-2 rounded-xl text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder={t('searchExercisePlaceholder')}
                  className="w-full ps-10 pe-4 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#8CE62E]"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(['All', ...MUSCLE_GROUPS] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setPickerMuscle(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      pickerMuscle === m
                        ? 'bg-[#8CE62E] text-[#060A08]'
                        : 'liquid-glass-subtle text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m === 'All' ? t('all') : tm(m)}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    ['all', t('equipmentAll')],
                    ['machine', t('equipmentMachines')],
                    ['cable', t('equipmentCable')],
                    ['free_weight', t('equipmentFreeWeights')],
                    ['bodyweight', t('equipmentBodyweight')],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPickerEquipFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                      pickerEquipFilter === cat
                        ? 'bg-[#8CE62E]/15 border-[#8CE62E] text-[#8CE62E]'
                        : 'bg-transparent border-slate-200 dark:border-white/12 text-slate-500 dark:text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/10 pe-1">
                {filteredPickerExercises.map((ex) => {
                  const displayName = tx(ex.id, ex.name);
                  return (
                    <div
                      key={ex.id}
                      className="w-full py-2.5 flex items-center justify-between gap-2 hover:bg-white/45 dark:hover:bg-white/10 px-3 rounded-xl transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => addExerciseToDraft(ex)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-start"
                      >
                        <ExercisePhoto
                          src={getExercisePhotoUrl(ex.id, ex.muscleGroup, allExercises)}
                          alt={displayName}
                          className="w-12 h-12 rounded-xl border border-slate-200 dark:border-white/12 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{displayName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {tm(ex.muscleGroup)} · {ex.equipment}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenVideoModal({
                              title: t('videoTutorial'),
                              items: [{ exerciseId: ex.id, exerciseName: ex.name, muscleGroup: ex.muscleGroup }],
                            })
                          }
                          className="p-2 rounded-lg bg-[#8CE62E]/12 hover:bg-[#8CE62E] text-[#8CE62E] hover:text-[#060A08] transition-colors"
                          title={t('watchVideo')}
                          aria-label={t('watchVideo')}
                        >
                          <Video className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => addExerciseToDraft(ex)}
                          className="p-2 rounded-lg liquid-cta text-[#060A08]"
                          aria-label={t('addToWorkout')}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Finish Workout Modal */}
        {showFinishModal && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md liquid-glass rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">
                  {isOnline ? t('saveCompleteWorkout') : t('saveWorkoutOffline')}
                </h2>
                <button onClick={() => setShowFinishModal(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!isOnline && (
                <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-700/60 rounded-xl px-3.5 py-2.5">
                  {t('offlineWorkoutBanner')}
                </p>
              )}

              <div className="grid grid-cols-3 gap-3 text-center p-4 rounded-2xl liquid-glass-input">
                <div>
                  <p className="text-xs text-slate-400">{t('duration')}</p>
                  <p className="text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                    {formatDuration(Math.max(30, activeDraft.elapsedSeconds))}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">{t('sets')}</p>
                  <p className="text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                    {completedSetsCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">{t('volume')}</p>
                  <p className="text-base font-bold font-mono-tabular text-[#8CE62E]">
                    {formatVolume(liveTotalVolumeKg, unit)}
                  </p>
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl liquid-glass-subtle cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{t('visiblePublicProfile')}</p>
                  <p className="text-xs text-slate-500">{t('visiblePublicProfileDesc')}</p>
                </div>
                <input
                  type="checkbox"
                  checked={isPublicWorkout}
                  onChange={(e) => setIsPublicWorkout(e.target.checked)}
                  className="w-4 h-4 accent-[#8CE62E]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl liquid-glass-subtle cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{t('shareToSocialFeed')}</p>
                  <p className="text-xs text-slate-500">{t('shareToSocialFeedDesc')}</p>
                </div>
                <input
                  type="checkbox"
                  checked={shareToFeed}
                  onChange={(e) => setShareToFeed(e.target.checked)}
                  className="w-4 h-4 accent-[#8CE62E]"
                />
              </label>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">{t('descriptionOptional')}</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={workoutDesc}
                  onChange={(e) => setWorkoutDesc(e.target.value)}
                  placeholder={t('workoutDescriptionPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                />
              </div>

              {shareToFeed && (
                <textarea
                  rows={2}
                  maxLength={400}
                  value={feedCaption}
                  onChange={(e) => setFeedCaption(e.target.value)}
                  placeholder={t('sessionNotesPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                />
              )}

              {errorMsg ? (
                <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/60 rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </p>
              ) : null}

              <button
                type="button"
                disabled={savingWorkout}
                onClick={async () => {
                  setErrorMsg('');
                  setSavingWorkout(true);
                  try {
                    await onFinishWorkout({
                      shareToFeed,
                      caption: feedCaption,
                      description: workoutDesc,
                      isPublic: isPublicWorkout,
                    });
                    setWorkoutDesc('');
                    setShowFinishModal(false);
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Could not save workout.');
                  } finally {
                    setSavingWorkout(false);
                  }
                }}
                className="w-full py-3.5 rounded-xl liquid-cta text-[#060A08] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {savingWorkout ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isOnline ? t('saveWorkoutSync') : t('saveOfflineQueue')}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 10: Exercise Library
  // -------------------------------------------------------------------------
  if (screen === 'exercise_library') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              {t('exerciseLibraryTitle')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('exerciseLibrarySubtitle', { count: allExercises.length })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('machine_scanner')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#8CE62E]/12 hover:bg-[#8CE62E]/20 border border-[#8CE62E]/40 text-[#66B814] dark:text-[#8CE62E] text-xs font-bold whitespace-nowrap"
            >
              <ScanLine className="w-4 h-4" />
              {t('scanMachine')}
            </button>
            <button
              onClick={() => setShowCustomModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t('addCustomExercise')}
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={libSearch}
            onChange={(e) => setLibSearch(e.target.value)}
            placeholder={t('searchExercisesEquipment')}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl liquid-glass text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#8CE62E]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', ...MUSCLE_GROUPS] as const).map((m) => (
            <button
              key={m}
              onClick={() => setLibMuscle(m)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                libMuscle === m
                  ? 'bg-[#8CE62E] text-[#060A08]'
                  : 'liquid-glass text-slate-600 dark:text-slate-300 hover:text-white'
              }`}
            >
              {m === 'All' ? t('all') : tm(m)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ['all', t('equipmentAll')],
              ['machine', t('equipmentMachines')],
              ['cable', t('equipmentCable')],
              ['free_weight', t('equipmentFreeWeights')],
              ['bodyweight', t('equipmentBodyweight')],
            ] as const
          ).map(([cat, label]) => (
            <button
              key={cat}
              type="button"
              onClick={() => setLibEquipFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                libEquipFilter === cat
                  ? 'bg-[#8CE62E]/15 border-[#8CE62E] text-[#66B814] dark:text-[#8CE62E]'
                  : 'liquid-glass-subtle text-slate-500 dark:text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLibExercises.map((ex) => {
            const pr = personalRecords[ex.id];
            const displayName = tx(ex.id, ex.name);
            return (
              <div
                key={ex.id}
                className="rounded-2xl liquid-glass overflow-hidden flex flex-col justify-between hover:border-[#8CE62E]/50 transition-colors"
              >
                <div className="flex flex-col flex-1">
                  <div className="h-36 w-full relative overflow-hidden bg-slate-900">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectExercise(ex);
                        onNavigate('exercise_details');
                      }}
                      className="w-full h-full block text-start"
                      aria-label={displayName}
                    >
                      <ExercisePhoto
                        src={getExercisePhotoUrl(ex.id, ex.muscleGroup, allExercises)}
                        alt={displayName}
                        className="w-full h-full"
                      />
                    </button>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1511] via-transparent to-transparent" />
                    <button
                      type="button"
                      onClick={() =>
                        onOpenVideoModal({
                          title: t('videoTutorial'),
                          items: [{ exerciseId: ex.id, exerciseName: ex.name, muscleGroup: ex.muscleGroup }],
                        })
                      }
                      className="absolute top-2.5 end-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 hover:bg-[#8CE62E] text-white hover:text-[#060A08] border border-white/15 text-[10px] font-bold backdrop-blur-sm transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      {t('playTutorial')}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectExercise(ex);
                      onNavigate('exercise_details');
                    }}
                    className="p-5 space-y-2 text-start flex-1 w-full"
                  >
                    <p className="text-xs font-semibold text-[#66B814] dark:text-[#8CE62E]">
                      {tm(ex.muscleGroup)} · {td(ex.difficulty)}
                      {isMachineEquipment(ex.equipment) ? ` · ${t('machineBadge')}` : ''}
                    </p>
                    <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">{displayName}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t('equipmentLabel')}: {ex.equipment}
                    </p>
                    {pr ? (
                      <p className="text-xs font-mono-tabular text-[#8CE62E] pt-1">
                        PR: {displayWeight(pr.maxWeight, unit)} {unit} × {pr.bestReps}
                      </p>
                    ) : null}
                  </button>
                </div>
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-white/12 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenVideoModal({
                        title: t('videoTutorial'),
                        items: [{ exerciseId: ex.id, exerciseName: ex.name, muscleGroup: ex.muscleGroup }],
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#8CE62E]/12 hover:bg-[#8CE62E] text-[#66B814] dark:text-[#8CE62E] hover:text-[#060A08] border border-[#8CE62E]/30 text-xs font-bold transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    {t('watchVideo')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addExerciseToDraft(ex);
                      onNavigate('active_workout');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg liquid-cta text-[#060A08] text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('addToWorkout')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Custom Exercise Modal */}
        {showCustomModal && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!customName.trim() || !customInstr.trim()) return;
                setSavingCustom(true);
                try {
                  await createCustomExercise({
                    uid: account.uid,
                    name: customName,
                    muscleGroup: customMuscle,
                    equipment: customEquip,
                    instructions: customInstr,
                    description: customDesc,
                  });
                  await onRefreshWorkoutsAndRoutines();
                  setShowCustomModal(false);
                  setCustomName('');
                  setCustomInstr('');
                  setCustomDesc('');
                } finally {
                  setSavingCustom(false);
                }
              }}
              className="w-full max-w-md liquid-glass rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">{t('createCustomExercise')}</h2>
                <button type="button" onClick={() => setShowCustomModal(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">{t('exerciseName')}</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Single-Arm Cable Row"
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">{t('muscleGroupLabel')}</label>
                  <select
                    value={customMuscle}
                    onChange={(e) => setCustomMuscle(e.target.value as MuscleGroup)}
                    className="w-full px-3 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                  >
                    {MUSCLE_GROUPS.map((m) => (
                      <option key={m} value={m}>
                        {tm(m)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">{t('equipmentLabel')}</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={customEquip}
                    onChange={(e) => setCustomEquip(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">{t('executionInstructions')}</label>
                <textarea
                  rows={3}
                  required
                  maxLength={600}
                  value={customInstr}
                  onChange={(e) => setCustomInstr(e.target.value)}
                  placeholder="Describe setup, range of motion, and key form cues..."
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">{t('descriptionOptional')}</label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder={t('exerciseDescriptionPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={savingCustom}
                className="w-full py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold flex items-center justify-center gap-2"
              >
                {savingCustom ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {t('saveToLibrary')}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 11: Exercise Details
  // -------------------------------------------------------------------------
  if (screen === 'exercise_details' && selectedExercise) {
    const pr = personalRecords[selectedExercise.id];
    const displayName = tx(selectedExercise.id, selectedExercise.name);
    return (
      <div className="space-y-6">
        <button
          onClick={() => onNavigate('exercise_library')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          {t('backToLibrary')}
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl liquid-glass overflow-hidden">
              <div className="h-64 w-full relative bg-slate-900 group">
                <ExercisePhoto
                  src={getExercisePhotoUrl(selectedExercise.id, selectedExercise.muscleGroup, allExercises)}
                  alt={displayName}
                  className="w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1511] via-black/20 to-transparent" />
                <button
                  type="button"
                  onClick={() =>
                    onOpenVideoModal({
                      title: t('videoTutorial'),
                      items: [
                        {
                          exerciseId: selectedExercise.id,
                          exerciseName: selectedExercise.name,
                          muscleGroup: selectedExercise.muscleGroup,
                        },
                      ],
                    })
                  }
                  className="absolute inset-0 flex items-center justify-center group"
                  aria-label={t('watchVideo')}
                >
                  <span className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-black/70 group-hover:bg-[#8CE62E] text-white group-hover:text-[#060A08] border border-[#8CE62E]/70 font-bold text-sm backdrop-blur-sm shadow-xl transition-all">
                    <Play className="w-4 h-4 fill-current" />
                    {t('watchVideo')}
                  </span>
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#66B814] dark:text-[#8CE62E]">
                      {tm(selectedExercise.muscleGroup)} · {selectedExercise.equipment} · {td(selectedExercise.difficulty)}
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white mt-1">
                      {displayName}
                    </h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenVideoModal({
                          title: t('videoTutorial'),
                          items: [
                            {
                              exerciseId: selectedExercise.id,
                              exerciseName: selectedExercise.name,
                              muscleGroup: selectedExercise.muscleGroup,
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-xl liquid-glass-subtle hover:bg-slate-200 dark:hover:bg-[#1E2D24] border border-[#8CE62E]/40 text-slate-900 dark:text-white text-sm font-bold whitespace-nowrap"
                    >
                      <Video className="w-4 h-4 text-[#8CE62E]" />
                      {t('watchHowToVideo')}
                    </button>
                    <button
                      onClick={() => {
                        addExerciseToDraft(selectedExercise);
                        onNavigate('active_workout');
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      {t('addToWorkout')}
                    </button>
                  </div>
                </div>

                {selectedExercise.description ? (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedExercise.description}
                  </p>
                ) : null}

                {selectedExercise.secondaryMuscles.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('secondaryMuscles')}: {selectedExercise.secondaryMuscles.join(', ')}
                  </p>
                )}

                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-white/12">
                  <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                    {t('stepInstructions')}
                  </h2>
                  <ol className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                    {selectedExercise.instructions.map((step, idx) => (
                      <li key={idx} className="flex gap-3">
                        <span className="font-mono-tabular text-xs font-bold text-[#8CE62E] pt-0.5">0{idx + 1}.</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
                    {t('coachingCue')}: {selectedExercise.tips}
                  </p>
                </div>
              </div>
            </div>

            {/* Historical Progression Chart */}
            <div className="rounded-2xl liquid-glass p-6 space-y-4">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                {t('strengthProgression', { unit })}
              </h2>
              {exerciseHistoryChart.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  Log this exercise in at least one workout to view your weight and estimated 1RM progression.
                </p>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={exerciseHistoryChart}>
                      <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0D1511',
                          borderColor: '#1E2D24',
                          borderRadius: '12px',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Line type="monotone" dataKey="maxWeight" name={`${t('maxWeight')} (${unit})`} stroke="#8CE62E" strokeWidth={2.5} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="est1RM" name={`${t('est1RM')} (${unit})`} stroke="#22C55E" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl liquid-glass p-6 space-y-4">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                {t('targetMuscleAnatomy')}
              </h2>
              <MuscleDiagram highlightRegions={selectedExercise.highlightRegions} />
            </div>

            <div className="rounded-2xl liquid-glass p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#8CE62E]">
                <Trophy className="w-4 h-4" />
                <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                  {t('yourPersonalRecord')}
                </h2>
              </div>
              {pr ? (
                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div>
                    <p className="text-xs text-slate-400">{t('maxWeight')}</p>
                    <p className="text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                      {displayWeight(pr.maxWeight, unit)} {unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">{t('bestReps')}</p>
                    <p className="text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">{pr.bestReps}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">{t('est1RM')}</p>
                    <p className="text-xl font-bold font-mono-tabular text-[#8CE62E]">
                      {displayWeight(pr.estimated1RM, unit)} {unit}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t('firstTimeExercise')}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 12: Create Workout Routine & Curated Programs
  // -------------------------------------------------------------------------
  if (screen === 'create_routine') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('createRoutineTitle')}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('createRoutineSubtitle')}
            </p>
          </div>
          <button onClick={() => onNavigate('active_workout')} className="text-xs font-semibold text-[#8CE62E] hover:underline whitespace-nowrap">
            {t('goToActiveWorkout')}
          </button>
        </div>

        {/* Guided Workout Programs with Real Photos */}
        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">{t('featuredWorkouts')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('featuredWorkoutsDesc')}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURED_WORKOUT_PROGRAMS.map((prog) => (
              <div
                key={prog.id}
                className="rounded-2xl liquid-glass-subtle overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-28 w-full relative bg-slate-900">
                    <ExercisePhoto src={prog.imageUrl} alt={tp(prog.id, 'title', prog.title)} className="w-full h-full" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09100C] via-transparent to-transparent" />
                    <button
                      type="button"
                      onClick={() =>
                        onOpenVideoModal({
                          title: tp(prog.id, 'title', prog.title),
                          items: prog.exercises.map((ex) => ({
                            exerciseId: ex.exerciseId,
                            exerciseName: ex.exerciseName,
                            muscleGroup: ex.muscleGroup,
                          })),
                        })
                      }
                      className="absolute top-2 end-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/75 hover:bg-[#8CE62E] text-white hover:text-[#060A08] text-[10px] font-bold transition-colors"
                    >
                      <Video className="w-3 h-3" />
                      {t('playTutorial')}
                    </button>
                    <span className="absolute bottom-2 start-3 text-[11px] font-semibold text-[#8CE62E]">
                      {tm(prog.focusMuscle)} · ~{prog.estimatedMinutes}m
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1">
                    <h3 className="text-sm font-bold font-display text-slate-900 dark:text-white truncate">
                      {tp(prog.id, 'title', prog.title)}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {tp(prog.id, 'subtitle', prog.subtitle)}
                    </p>
                  </div>
                </div>
                <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/70 dark:border-white/12 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 font-mono-tabular truncate">
                    {t('exercisesCount', { count: prog.exercises.length })}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenVideoModal({
                          title: tp(prog.id, 'title', prog.title),
                          items: prog.exercises.map((ex) => ({
                            exerciseId: ex.exerciseId,
                            exerciseName: ex.exerciseName,
                            muscleGroup: ex.muscleGroup,
                          })),
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg liquid-glass-subtle text-slate-800 dark:text-slate-100 hover:bg-[#1E2D24] text-xs font-semibold"
                    >
                      <Video className="w-3 h-3 text-[#8CE62E]" />
                      {t('watchVideo')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartFeaturedProgram(prog)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg liquid-cta text-[#060A08] text-xs font-bold"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      {t('start')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!routineName.trim() || routineExercises.length === 0) return;
              setSavingRoutine(true);
              try {
                const targetMuscles = Array.from(new Set(routineExercises.map((x) => x.muscleGroup)));
                await saveWorkoutRoutine({
                  uid: account.uid,
                  name: routineName,
                  description: routineDesc,
                  targetMuscles,
                  exercises: routineExercises,
                  estimatedMinutes: routineEstMin,
                });
                await onRefreshWorkoutsAndRoutines();
                setRoutineName('');
                setRoutineDesc('');
                setRoutineExercises([]);
              } finally {
                setSavingRoutine(false);
              }
            }}
            className="lg:col-span-7 rounded-2xl liquid-glass p-6 space-y-4"
          >
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">{t('routineBuilder')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">{t('routineName')}</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  placeholder="e.g. Upper Body Power"
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">{t('estMinutes')}</label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={routineEstMin}
                  onChange={(e) => setRoutineEstMin(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm font-mono-tabular text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">{t('descriptionOptional')}</label>
              <input
                type="text"
                maxLength={300}
                value={routineDesc}
                onChange={(e) => setRoutineDesc(e.target.value)}
                placeholder="Heavy compound lifts followed by hypertrophy accessories."
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  {t('exercisesCount', { count: routineExercises.length })}
                </span>
                <button
                  type="button"
                  onClick={() => setRoutinePickerOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#8CE62E] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('addExercise')}
                </button>
              </div>

              {routinePickerOpen && (
                <div className="p-3 rounded-xl liquid-glass-input max-h-56 overflow-y-auto divide-y divide-slate-200 dark:divide-white/10">
                  {allExercises.map((ex) => {
                    const exLabel = tx(ex.id, ex.name);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          setRoutineExercises((prev) => [
                            ...prev,
                            {
                              exerciseId: ex.id,
                              exerciseName: ex.name,
                              muscleGroup: ex.muscleGroup,
                              targetSets: 3,
                              targetReps: 10,
                              restSeconds: 90,
                            },
                          ]);
                          setRoutinePickerOpen(false);
                        }}
                        className="w-full py-2 px-2 text-start text-xs flex items-center justify-between gap-2 hover:text-[#8CE62E]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ExercisePhoto
                            src={getExercisePhotoUrl(ex.id, ex.muscleGroup, allExercises)}
                            alt={exLabel}
                            className="w-9 h-9 rounded-lg shrink-0"
                          />
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{exLabel}</span>
                        </div>
                        <span className="text-slate-400 shrink-0">{tm(ex.muscleGroup)}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {routineExercises.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-[#2A3F32] rounded-xl">
                  {t('addFirstExerciseDesc')}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-white/10">
                  {routineExercises.map((item, idx) => {
                    const itemLabel = tx(item.exerciseId, item.exerciseName);
                    return (
                      <div key={`${item.exerciseId}_${idx}`} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ExercisePhoto
                            src={getExercisePhotoUrl(item.exerciseId, item.muscleGroup, allExercises)}
                            alt={itemLabel}
                            className="w-10 h-10 rounded-lg shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{itemLabel}</p>
                            <p className="text-xs text-slate-500">{tm(item.muscleGroup)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={15}
                            value={item.targetSets}
                            onChange={(e) => {
                              const next = [...routineExercises];
                              next[idx] = { ...item, targetSets: Number(e.target.value) };
                              setRoutineExercises(next);
                            }}
                            className="w-16 px-2 py-1 rounded-lg liquid-glass-input text-xs font-mono-tabular text-center"
                            title="Target sets"
                          />
                          <span className="text-xs text-slate-400">×</span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={item.targetReps}
                            onChange={(e) => {
                              const next = [...routineExercises];
                              next[idx] = { ...item, targetReps: Number(e.target.value) };
                              setRoutineExercises(next);
                            }}
                            className="w-16 px-2 py-1 rounded-lg liquid-glass-input text-xs font-mono-tabular text-center"
                            title="Target reps"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onOpenVideoModal({
                                title: t('videoTutorial'),
                                items: [
                                  {
                                    exerciseId: item.exerciseId,
                                    exerciseName: item.exerciseName,
                                    muscleGroup: item.muscleGroup,
                                  },
                                ],
                              })
                            }
                            className="p-1.5 rounded-lg bg-[#8CE62E]/12 text-[#8CE62E] hover:bg-[#8CE62E] hover:text-[#060A08] transition-colors"
                            title={t('watchVideo')}
                            aria-label={t('watchVideo')}
                          >
                            <Video className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRoutineExercises((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1.5 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingRoutine || !routineName.trim() || routineExercises.length === 0}
              className="w-full py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {savingRoutine ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {t('saveRoutine')}
            </button>
          </form>

          {/* Saved Routines List */}
          <div className="lg:col-span-5 rounded-2xl liquid-glass p-6 space-y-4">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
              {t('savedRoutines', { count: routines.length })}
            </h2>
            {errorMsg ? (
              <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-800/60 rounded-xl px-3.5 py-2.5">
                {errorMsg}
              </p>
            ) : null}
            {routines.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                {t('createRoutineSubtitle')}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/10">
                {routines.map((r) => {
                  const leadEx = r.exercises[0];
                  const thumbUrl = leadEx
                    ? getExercisePhotoUrl(leadEx.exerciseId, leadEx.muscleGroup, allExercises)
                    : getExercisePhotoUrl('', r.targetMuscles[0], allExercises);
                  return (
                    <div key={r.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <ExercisePhoto
                            src={thumbUrl}
                            alt={r.name}
                            className="w-11 h-11 rounded-xl border border-slate-200 dark:border-white/12 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{r.name}</p>
                            <p className="text-xs text-slate-500 truncate">
                              {t('exercisesCount', { count: r.exercises.length })} · ~{r.estimatedMinutes} min ·{' '}
                              {r.targetMuscles.map((m) => tm(m)).join(', ')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {r.exercises.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenVideoModal({
                                  title: r.name,
                                  items: r.exercises.map((ex) => ({
                                    exerciseId: ex.exerciseId,
                                    exerciseName: ex.exerciseName,
                                    muscleGroup: ex.muscleGroup,
                                  })),
                                })
                              }
                              className="p-1.5 rounded-lg bg-[#8CE62E]/12 text-[#8CE62E] hover:bg-[#8CE62E] hover:text-[#060A08] transition-colors"
                              title={t('watchVideo')}
                              aria-label={t('watchVideo')}
                            >
                              <Video className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => onStartRoutine(r)}
                            className="px-3 py-1.5 rounded-lg liquid-cta text-[#060A08] text-xs font-bold"
                          >
                            {t('start')}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              setErrorMsg('');
                              try {
                                await deleteWorkoutRoutine(r.id);
                                await onRefreshWorkoutsAndRoutines();
                              } catch (err) {
                                setErrorMsg(err instanceof Error ? err.message : 'Could not delete routine.');
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                            title="Delete routine"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 13: Workout History
  // -------------------------------------------------------------------------
  if (screen === 'workout_history') {
    const queuedIds = new Set(pendingSyncQueue.map((q) => q.localId));
    const nowMs = Date.now();
    const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

    const getSessionTimeMs = (w: WorkoutSession): number => {
      const ts = w.createdAt as unknown as { toDate?: () => Date } | Date | null | undefined;
      if (ts && typeof (ts as { toDate?: () => Date }).toDate === 'function') {
        return (ts as { toDate: () => Date }).toDate().getTime();
      }
      if (ts instanceof Date) {
        return ts.getTime();
      }
      if (w.dayKey) {
        const parsed = Date.parse(`${w.dayKey}T12:00:00`);
        if (!Number.isNaN(parsed)) return parsed;
      }
      return 0;
    };

    const getPrMeta = (w: WorkoutSession) => {
      const prExercises: Array<{
        exerciseId: string;
        exerciseName: string;
        weight: number;
        reps: number;
        isAllTimeBest: boolean;
      }> = [];

      for (const ex of w.exercises) {
        const isAllTimeBest = personalRecords[ex.exerciseId]?.workoutId === w.id;
        const prSets = ex.sets.filter((s) => s.isPR);
        if (prSets.length > 0) {
          const best = prSets.reduce((acc, s) => (s.weight >= acc.weight ? s : acc), prSets[0]);
          prExercises.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            weight: best.weight,
            reps: best.reps,
            isAllTimeBest,
          });
        } else if (isAllTimeBest && ex.sets.length > 0) {
          const best = ex.sets.reduce((acc, s) => (s.weight >= acc.weight ? s : acc), ex.sets[0]);
          prExercises.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            weight: best.weight,
            reps: best.reps,
            isAllTimeBest: true,
          });
        }
      }

      const effectivePrCount = Math.max(w.prsCount || 0, prExercises.length);
      const timeMs = getSessionTimeMs(w);
      const ageMs = timeMs > 0 ? Math.max(0, nowMs - timeMs) : Number.POSITIVE_INFINITY;
      const isRecent = effectivePrCount > 0 && ageMs <= FOURTEEN_DAYS_MS;
      const isRecent30 = effectivePrCount > 0 && ageMs <= THIRTY_DAYS_MS;
      const hasAllTimeBest = prExercises.some((p) => p.isAllTimeBest);

      return {
        effectivePrCount,
        prExercises,
        isRecent,
        isRecent30,
        hasAllTimeBest,
      };
    };

    const workoutMetaMap = new Map<string, ReturnType<typeof getPrMeta>>();
    let totalPrWorkouts = 0;
    let recent30PrCount = 0;
    let recent30Sessions = 0;

    for (const w of workouts) {
      const meta = getPrMeta(w);
      workoutMetaMap.set(w.id, meta);
      if (meta.effectivePrCount > 0) {
        totalPrWorkouts += 1;
      }
      if (meta.isRecent30) {
        recent30PrCount += meta.effectivePrCount;
        recent30Sessions += 1;
      }
    }

    const filteredWorkouts = workouts.filter((w) => {
      const meta = workoutMetaMap.get(w.id);
      if (historyPrOnly && (!meta || meta.effectivePrCount === 0)) {
        return false;
      }
      const query = historySearch.trim().toLowerCase();
      if (!query) return true;
      return (
        w.title.toLowerCase().includes(query) ||
        w.exercises.some(
          (e) =>
            e.exerciseName.toLowerCase().includes(query) ||
            tx(e.exerciseId, e.exerciseName).toLowerCase().includes(query)
        )
      );
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('workoutHistoryTitle')}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('recordedSessionsCount', { count: workouts.length })}
              {pendingSyncQueue.length > 0 ? ` · ${t('queuedOfflineCount', { count: pendingSyncQueue.length })}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {pendingSyncQueue.length > 0 && isOnline && (
              <button
                onClick={() => void onSyncOfflineWorkouts()}
                disabled={isSyncingOffline}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingOffline ? 'animate-spin' : ''}`} />
                {t('syncOfflineSessions', { count: pendingSyncQueue.length })}
              </button>
            )}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder={t('filterTitleExercise')}
                className="w-full ps-10 pe-4 py-2.5 rounded-xl liquid-glass text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Celebratory Recent PR Milestones Banner */}
        {recent30PrCount > 0 && (
          <button
            type="button"
            onClick={() => setHistoryPrOnly((prev) => !prev)}
            className="w-full text-start relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/12 via-[#8CE62E]/10 to-emerald-500/10 p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-amber-400/60 transition-all group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative shrink-0 w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-[#060A08] flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Trophy className="w-6 h-6" />
                <Sparkles className="w-3.5 h-3.5 absolute -top-1 -end-1 text-amber-200 drop-shadow" />
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-white truncate">
                  {t('recentPrBannerTitle', { count: recent30PrCount })}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300/90 mt-0.5">
                  {t('recentPrBannerSubtitle', { sessions: recent30Sessions })}
                </p>
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-bold whitespace-nowrap group-hover:bg-amber-400/25 transition-colors">
              <Sparkles className="w-3.5 h-3.5" />
              {historyPrOnly ? t('allSessions') : t('prMilestonesTab', { count: totalPrWorkouts })}
            </span>
          </button>
        )}

        {/* Filter tabs: All / PR Milestones */}
        {totalPrWorkouts > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHistoryPrOnly(false)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                !historyPrOnly
                  ? 'bg-[#8CE62E] text-[#060A08]'
                  : 'liquid-glass text-slate-600 dark:text-slate-300 hover:border-[#8CE62E]/50'
              }`}
            >
              {t('allSessions')} ({workouts.length})
            </button>
            <button
              type="button"
              onClick={() => setHistoryPrOnly(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                historyPrOnly
                  ? 'bg-gradient-to-r from-amber-400 to-[#8CE62E] text-[#060A08] shadow-sm shadow-amber-400/20'
                  : 'liquid-glass-subtle border-amber-400/35 text-amber-300 hover:border-amber-400/60'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              {t('prMilestonesTab', { count: totalPrWorkouts })}
            </button>
          </div>
        )}

        {filteredWorkouts.length === 0 ? (
          <div className="rounded-2xl liquid-glass p-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {historyPrOnly ? t('noPrWorkoutsYet') : t('noWorkoutsYet')}
            </p>
            <button
              onClick={() => (historyPrOnly ? setHistoryPrOnly(false) : onNavigate('active_workout'))}
              className="px-5 py-2.5 rounded-xl bg-[#8CE62E] text-[#060A08] text-xs font-bold"
            >
              {historyPrOnly ? t('allSessions') : t('startWorkout')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredWorkouts.map((w) => {
              const isPendingOffline = w.id.startsWith('offline_') || queuedIds.has(w.id);
              const meta = workoutMetaMap.get(w.id) || {
                effectivePrCount: w.prsCount || 0,
                prExercises: [],
                isRecent: false,
                isRecent30: false,
                hasAllTimeBest: false,
              };
              const hasPr = meta.effectivePrCount > 0;
              const isHatTrick = meta.effectivePrCount >= 3;
              const isDouble = meta.effectivePrCount === 2;

              const cardAccentClass = hasPr
                ? isHatTrick
                  ? meta.isRecent
                    ? 'border-amber-400/60 shadow-[0_0_24px_-10px_rgba(251,191,36,0.45)] hover:border-amber-300'
                    : 'border-amber-400/35 hover:border-amber-400/60'
                  : meta.isRecent
                  ? 'border-[#8CE62E]/55 shadow-[0_0_24px_-10px_rgba(140,230,46,0.38)] hover:border-[#8CE62E]'
                  : 'border-[#8CE62E]/35 hover:border-[#8CE62E]/60'
                : 'border-slate-200 dark:border-white/12 hover:border-[#8CE62E]/50';

              const badgeTierClass = isHatTrick
                ? `bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-[#060A08] shadow-sm shadow-amber-400/25 ${
                    meta.isRecent ? 'pr-shimmer' : ''
                  }`
                : isDouble
                ? `bg-gradient-to-r from-[#8CE62E] via-emerald-300 to-[#8CE62E] text-[#060A08] shadow-sm shadow-[#8CE62E]/25 ${
                    meta.isRecent ? 'pr-shimmer' : ''
                  }`
                : 'bg-[#8CE62E]/15 border border-[#8CE62E]/50 text-[#8CE62E]';

              const milestoneLabel = isHatTrick
                ? t('prBadgeHatTrick')
                : isDouble
                ? t('prBadgeDouble')
                : t('prBadgeSingle');

              return (
                <div
                  key={w.id}
                  className={`relative overflow-hidden rounded-2xl liquid-glass p-5 space-y-3 transition-all ${cardAccentClass}`}
                >
                  {/* Subtle top celebratory gradient ribbon for PR workouts */}
                  {hasPr && (
                    <div
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-1 ${
                        isHatTrick
                          ? 'bg-gradient-to-r from-amber-400 via-yellow-200 to-orange-500'
                          : isDouble
                          ? 'bg-gradient-to-r from-[#8CE62E] via-emerald-300 to-teal-400'
                          : 'bg-gradient-to-r from-[#8CE62E]/80 via-emerald-400/80 to-transparent'
                      }`}
                    />
                  )}

                  {/* Celebratory Milestone Badge Strip */}
                  {hasPr && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold tracking-wide whitespace-nowrap ${badgeTierClass}`}
                      >
                        {isHatTrick ? (
                          <Trophy className="w-3.5 h-3.5" />
                        ) : isDouble ? (
                          <Sparkles className="w-3.5 h-3.5" />
                        ) : (
                          <Award className="w-3.5 h-3.5" />
                        )}
                        <span>{milestoneLabel}</span>
                        <span className="opacity-80">·</span>
                        <span className="font-mono-tabular">
                          {t('prBadgeCount', { count: meta.effectivePrCount })}
                        </span>
                      </span>

                      {meta.hasAllTimeBest && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/12 border border-amber-400/40 text-amber-300 whitespace-nowrap">
                          <Crown className="w-3 h-3" />
                          {t('allTimeBest')}
                        </span>
                      )}

                      {meta.isRecent && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/12 border border-emerald-400/35 text-emerald-300 whitespace-nowrap">
                          <Sparkles className="w-2.5 h-2.5" />
                          {t('recentMilestone')}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <button
                      onClick={() => {
                        onSelectWorkout(w);
                        onNavigate('workout_details');
                      }}
                      className="flex items-center gap-3 text-start min-w-0 flex-1"
                    >
                      <ExercisePhoto
                        src={getExercisePhotoUrl(
                          w.exercises[0]?.exerciseId || '',
                          w.exercises[0]?.muscleGroup,
                          allExercises
                        )}
                        alt={w.title}
                        className="w-12 h-12 rounded-xl border border-slate-200 dark:border-white/12 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                          {w.dayKey} · {formatRelativeTime(w.createdAt)}
                          {isPendingOffline ? ` · ${t('pendingCloudSync')}` : ''}
                        </p>
                        <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white truncate mt-0.5">
                          {w.title}
                        </h3>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {w.exercises.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenVideoModal({
                              title: w.title,
                              items: w.exercises.map((ex) => ({
                                exerciseId: ex.exerciseId,
                                exerciseName: ex.exerciseName,
                                muscleGroup: ex.muscleGroup,
                              })),
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#8CE62E]/12 hover:bg-[#8CE62E] text-[#66B814] dark:text-[#8CE62E] hover:text-[#060A08] border border-[#8CE62E]/30 text-xs font-bold transition-colors"
                          title={t('watchVideo')}
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{t('watchVideo')}</span>
                        </button>
                      )}
                      <button
                        onClick={() => onRepeatWorkout(w)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg liquid-glass-subtle hover:bg-[#8CE62E] hover:text-[#060A08] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors shrink-0"
                      >
                        <Repeat className="w-3.5 h-3.5" />
                        {t('repeat')}
                      </button>
                    </div>
                  </div>

                  {/* Highlighted PR lift chips */}
                  {meta.prExercises.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {meta.prExercises.slice(0, 3).map((prEx) => (
                        <button
                          key={prEx.exerciseId}
                          type="button"
                          onClick={() => {
                            onSelectWorkout(w);
                            onNavigate('workout_details');
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium max-w-full transition-colors ${
                            prEx.isAllTimeBest
                              ? 'bg-amber-500/10 border border-amber-400/30 text-amber-200 hover:bg-amber-500/20'
                              : 'bg-[#8CE62E]/10 border border-[#8CE62E]/25 text-slate-700 dark:text-slate-100 hover:bg-[#8CE62E]/20'
                          }`}
                        >
                          <Trophy
                            className={`w-3 h-3 shrink-0 ${
                              prEx.isAllTimeBest ? 'text-amber-300' : 'text-[#8CE62E]'
                            }`}
                          />
                          <span className="truncate">{tx(prEx.exerciseId, prEx.exerciseName)}</span>
                          <span className="font-mono-tabular font-bold shrink-0 text-[#8CE62E]">
                            {displayWeight(prEx.weight, unit)}
                            {unit} × {prEx.reps}
                          </span>
                        </button>
                      ))}
                      {meta.prExercises.length > 3 && (
                        <span className="inline-flex items-center px-2 py-1 rounded-lg liquid-glass-subtle text-[10px] font-semibold text-slate-400">
                          {t('morePrsCount', { count: meta.prExercises.length - 3 })}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono-tabular pt-2 border-t border-slate-100 dark:border-white/12">
                    <div>
                      <span className="text-slate-400 block">{t('duration')}</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{formatDuration(w.durationSeconds)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{t('volume')}</span>
                      <span className="font-semibold text-[#8CE62E]">{formatVolume(w.totalVolume, unit)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{t('exercisesPrs')}</span>
                      <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1">
                        <span>{w.exerciseCount} /</span>
                        <span
                          className={
                            hasPr
                              ? `inline-flex items-center gap-0.5 font-bold ${
                                  isHatTrick ? 'text-amber-300' : 'text-[#8CE62E]'
                                }`
                              : ''
                          }
                        >
                          {hasPr && <Trophy className="w-3 h-3" />}
                          {meta.effectivePrCount}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 14: Workout Details
  // -------------------------------------------------------------------------
  if (screen === 'workout_details' && selectedWorkout) {
    const chartData = selectedWorkout.exercises.map((ex) => ({
      name: tx(ex.exerciseId, ex.exerciseName).split(' ').slice(0, 2).join(' '),
      volume: Math.round(ex.sets.reduce((acc, s) => acc + displayWeight(s.weight, unit) * s.reps, 0)),
    }));

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => onNavigate('workout_history')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            {t('backToHistory')}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {selectedWorkout.exercises.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onOpenVideoModal({
                    title: selectedWorkout.title,
                    items: selectedWorkout.exercises.map((ex) => ({
                      exerciseId: ex.exerciseId,
                      exerciseName: ex.exerciseName,
                      muscleGroup: ex.muscleGroup,
                    })),
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 border-[#8CE62E]/45 transition-colors text-slate-900 dark:text-white text-xs font-bold"
              >
                <Video className="w-3.5 h-3.5 text-[#8CE62E]" />
                {t('watchVideo')}
              </button>
            )}
            <button
              onClick={() => onRepeatWorkout(selectedWorkout)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
            >
              <Repeat className="w-3.5 h-3.5" />
              {t('repeatWorkout')}
            </button>
            {!selectedWorkout.id.startsWith('offline_') && (
              <button
                type="button"
                onClick={async () => {
                  setErrorMsg('');
                  try {
                    await deleteWorkoutSession(selectedWorkout.id);
                    await onRefreshWorkoutsAndRoutines();
                    onNavigate('workout_history');
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Could not delete workout.');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs font-semibold hover:bg-rose-900/50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('delete')}
              </button>
            )}
          </div>
        </div>

        {errorMsg ? (
          <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-800/60 rounded-xl px-3.5 py-2.5">
            {errorMsg}
          </p>
        ) : null}

        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono-tabular text-[#8CE62E]">
                {selectedWorkout.dayKey} · +{selectedWorkout.xpEarned} XP
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white mt-0.5">
                {selectedWorkout.title}
              </h1>
              {selectedWorkout.description ? (
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{selectedWorkout.description}</p>
              ) : null}
              {selectedWorkout.notes ? <p className="text-sm text-slate-400 mt-1">{selectedWorkout.notes}</p> : null}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-white/12">
            <div>
              <p className="text-xs text-slate-400">{t('duration')}</p>
              <p className="text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                {formatDuration(selectedWorkout.durationSeconds)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{t('totalVolume')}</p>
              <p className="text-xl font-bold font-mono-tabular text-[#8CE62E]">
                {formatVolume(selectedWorkout.totalVolume, unit)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{t('setsReps')}</p>
              <p className="text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                {selectedWorkout.totalSets} / {selectedWorkout.totalReps}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{t('prsHit')}</p>
              <p className="text-xl font-bold font-mono-tabular text-emerald-400">{selectedWorkout.prsCount}</p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            {selectedWorkout.exercises.map((ex, idx) => {
              const exTitle = tx(ex.exerciseId, ex.exerciseName);
              return (
                <div
                  key={`${ex.exerciseId}_${idx}`}
                  className="rounded-2xl liquid-glass p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ExercisePhoto
                        src={getExercisePhotoUrl(ex.exerciseId, ex.muscleGroup, allExercises)}
                        alt={exTitle}
                        className="w-11 h-11 rounded-xl border border-slate-200 dark:border-white/12 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {ex.supersetGroup && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#8CE62E]/20 border border-[#8CE62E]/40 text-[10px] font-mono-tabular font-extrabold text-[#66B814] dark:text-[#8CE62E] shrink-0">
                              <Link2 className="w-2.5 h-2.5" />
                              {ex.supersetGroup}
                              {selectedWorkout.exercises
                                .slice(0, idx + 1)
                                .filter((e) => e.supersetGroup === ex.supersetGroup).length}
                            </span>
                          )}
                          <h3 className="text-base font-bold font-display text-slate-900 dark:text-white truncate">{exTitle}</h3>
                        </div>
                        <span className="text-xs text-[#8CE62E] font-medium">{tm(ex.muscleGroup)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenVideoModal({
                          title: selectedWorkout.title,
                          initialIndex: idx,
                          items: selectedWorkout.exercises.map((item) => ({
                            exerciseId: item.exerciseId,
                            exerciseName: item.exerciseName,
                            muscleGroup: item.muscleGroup,
                          })),
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#8CE62E]/12 hover:bg-[#8CE62E] text-[#66B814] dark:text-[#8CE62E] hover:text-[#060A08] border border-[#8CE62E]/30 text-xs font-bold shrink-0 transition-colors"
                    >
                      <Video className="w-3.5 h-3.5" />
                      {t('watchVideo')}
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-white/10">
                    {ex.sets.map((s) => (
                      <div
                        key={s.id}
                        className={`py-2 px-2 -mx-2 rounded-lg flex items-center justify-between text-sm font-mono-tabular ${
                          s.isPR ? 'bg-amber-400/8 border border-amber-400/20 my-1' : ''
                        }`}
                      >
                        <span className="text-slate-400">
                          {t('colSet')} {s.setNumber}
                        </span>
                        <span className="text-slate-900 dark:text-white font-semibold">
                          {displayWeight(s.weight, unit)} {unit} × {s.reps} {t('colReps')}
                        </span>
                        {s.isPR ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-[#8CE62E] text-[#060A08] text-[10px] font-extrabold tracking-wide">
                            <Trophy className="w-3 h-3" />
                            PR
                          </span>
                        ) : (
                          <span className="text-xs text-[#8CE62E] font-medium">
                            {`${Math.round(displayWeight(s.weight, unit) * s.reps)} ${unit}`}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl liquid-glass p-5 space-y-3">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                {t('volumeBreakdown', { unit })}
              </h2>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1511',
                        borderColor: '#1E2D24',
                        borderRadius: '12px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="volume" fill="#8CE62E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl liquid-glass p-5 space-y-3">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                {t('shareWorkoutSocialFeed')}
              </h2>
              <textarea
                rows={2}
                maxLength={400}
                value={shareCaptionModal}
                onChange={(e) => setShareCaptionModal(e.target.value)}
                placeholder={t('sessionNotesPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              />
              {shareSuccess ? <p className="text-xs text-[#8CE62E]">{shareSuccess}</p> : null}
              <button
                type="button"
                disabled={sharingPost || !isOnline}
                onClick={async () => {
                  setSharingPost(true);
                  try {
                    await onShareWorkoutToFeed(selectedWorkout, shareCaptionModal);
                    setShareSuccess('Shared to the Social Activity Feed!');
                    setShareCaptionModal('');
                  } finally {
                    setSharingPost(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Share2 className="w-3.5 h-3.5" />
                {sharingPost ? '...' : t('shareWorkoutPost')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
