import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Footprints,
  Play,
  Plus,
  Trophy,
  Users,
  Video,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FEATURED_WORKOUT_PROGRAMS, getExercisePhotoUrl } from '../data/exercises';
import { useI18n } from '../lib/i18n';
import {
  calculateLevelFromXP,
  displayWeight,
  formatDuration,
  formatRelativeTime,
  formatVolume,
  getDayKey,
} from '../lib/utils';
import type {
  ActivityPost,
  AppScreen,
  Competition,
  ExerciseDefinition,
  FeaturedWorkoutProgram,
  HealthMetric,
  PersonalRecord,
  PublicProfile,
  UserAccount,
  WorkoutRoutine,
  WorkoutSession,
} from '../types/gymmate';
import { AvatarBadge, ExercisePhoto } from './BrandMark';
import type { VideoModalItem } from './ExerciseVideoModal';

interface HomeDashboardProps {
  account: UserAccount;
  profile: PublicProfile;
  workouts: WorkoutSession[];
  routines: WorkoutRoutine[];
  personalRecords: Record<string, PersonalRecord>;
  feedPosts: ActivityPost[];
  joinedCompetitions: Competition[];
  healthMetrics: HealthMetric[];
  allExercises: ExerciseDefinition[];
  hasActiveWorkout: boolean;
  onQuickStartWorkout: () => void;
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onStartFeaturedProgram: (program: FeaturedWorkoutProgram) => void;
  onOpenVideoModal: (payload: { title?: string; items: VideoModalItem[]; initialIndex?: number }) => void;
  onOpenWorkout: (workout: WorkoutSession) => void;
  onOpenCompetition: (comp: Competition) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function HomeDashboard({
  account,
  profile,
  workouts,
  routines,
  personalRecords,
  feedPosts,
  joinedCompetitions,
  healthMetrics,
  allExercises,
  hasActiveWorkout,
  onQuickStartWorkout,
  onStartRoutine,
  onStartFeaturedProgram,
  onOpenVideoModal,
  onOpenWorkout,
  onOpenCompetition,
  onNavigate,
}: HomeDashboardProps) {
  const { lang, t, tm, td, tp, tx } = useI18n();
  const unit = account.weightUnit;
  const levelInfo = calculateLevelFromXP(profile.xp);
  const todayKey = getDayKey(new Date());

  const weeklyStats = useMemo(() => {
    const now = new Date();
    const days: { label: string; dayKey: string; volume: number; workouts: number; durationSeconds: number }[] = [];
    const weekStartMs = now.getTime() - 6 * 24 * 60 * 60 * 1000;

    for (let i = 6; i >= 0; i--) {
      const dt = new Date(now);
      dt.setDate(now.getDate() - i);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      const dayKey = `${y}-${m}-${d}`;
      const label = dt.toLocaleDateString(lang, { weekday: 'short' });
      days.push({ label, dayKey, volume: 0, workouts: 0, durationSeconds: 0 });
    }

    let weekWorkouts = 0;
    let weekVolume = 0;
    let todayMinutes = 0;

    workouts.forEach((w) => {
      if (w.dayKey === todayKey) {
        todayMinutes += Math.round(w.durationSeconds / 60);
      }
      const ts = w.createdAt?.toMillis?.() || 0;
      if (ts >= weekStartMs - 86400000) {
        const match = days.find((d) => d.dayKey === w.dayKey);
        if (match) {
          match.volume += unit === 'lbs' ? Math.round(w.totalVolume * 2.20462) : Math.round(w.totalVolume);
          match.workouts += 1;
          match.durationSeconds += w.durationSeconds;
          weekWorkouts += 1;
          weekVolume += w.totalVolume;
        }
      }
    });

    return { days, weekWorkouts, weekVolume, todayMinutes };
  }, [workouts, unit, todayKey, lang]);

  const todayHealth = useMemo(() => {
    return (
      healthMetrics.find((m) => m.dayKey === todayKey) ||
      (healthMetrics.length > 0 ? healthMetrics[healthMetrics.length - 1] : null)
    );
  }, [healthMetrics, todayKey]);

  // Daily goal ring based on real completed weekly sessions toward a 4-session/week target + daily active steps
  const goalPct = useMemo(() => {
    const workoutScore = Math.min(100, Math.round((weeklyStats.weekWorkouts / 4) * 100));
    if (todayHealth && todayHealth.steps > 0) {
      const stepsScore = Math.min(100, Math.round((todayHealth.steps / 8000) * 100));
      return Math.round((workoutScore + stepsScore) / 2);
    }
    return workoutScore;
  }, [weeklyStats.weekWorkouts, todayHealth]);

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (goalPct / 100) * ringCircumference;

  const topPRs = useMemo(() => {
    return Object.values(personalRecords)
      .sort((a, b) => b.estimated1RM - a.estimated1RM)
      .slice(0, 4);
  }, [personalRecords]);

  const recentWorkouts = workouts.slice(0, 4);
  const friendFeedPreview = feedPosts.filter((p) => p.userId !== profile.uid).slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Top Welcome Hero + Daily Goal Ring */}
      <section className="relative overflow-hidden rounded-3xl liquid-glass p-6 sm:p-7">
        <div className="pointer-events-none hidden dark:block absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#8CE62E]/10 blur-3xl" />
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* Circular Neon Lime Goal Ring (matches Home Dashboard showcase) */}
            <div className="flex items-center gap-5">
              <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-slate-200 dark:text-[#18251D]"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    stroke="#8CE62E"
                    strokeWidth="8"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-extrabold font-mono-tabular text-slate-900 dark:text-white leading-none">
                    {goalPct}%
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    {t('weeklyGoal')}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <AvatarBadge avatarUrl={profile.avatarUrl} displayName={profile.displayName} size="md" ring />
                  <div>
                    <p className="text-xs font-semibold text-[#66B814] dark:text-[#8CE62E]">
                      {t('levelLabel', { level: levelInfo.level })} · {profile.xp.toLocaleString()} XP
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
                      {t('helloUser', { username: profile.username })}
                    </h1>
                  </div>
                </div>

                <div className="max-w-xs space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                    <span>{t('keepPushing')}</span>
                    <span>
                      {levelInfo.currentLevelXP} / {levelInfo.nextLevelXP} XP
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-[#18251D] overflow-hidden">
                    <div
                      className="h-full bg-[#8CE62E] transition-all duration-300"
                      style={{ width: `${levelInfo.progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Health Telemetry + Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="grid grid-cols-3 gap-3 px-4 py-3 rounded-2xl liquid-glass-subtle font-mono-tabular">
              <div>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-[#8CE62E]" />
                  {t('calories')}
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {todayHealth ? `${todayHealth.activeCalories}` : '—'}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Footprints className="w-3 h-3 text-[#8CE62E]" />
                  {t('steps')}
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {todayHealth ? todayHealth.steps.toLocaleString() : '—'}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#8CE62E]" />
                  {t('today')}
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {weeklyStats.todayMinutes}m
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => onNavigate('create_routine')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                {t('routineBtn')}
              </button>
              <button
                onClick={onQuickStartWorkout}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold shadow-lg shadow-[#8CE62E]/25 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                {hasActiveWorkout ? t('resumeWorkout') : t('startWorkout')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl liquid-glass p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t('totalWorkouts')}</span>
            <Dumbbell className="w-4 h-4 text-[#8CE62E]" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900 dark:text-white">
            {profile.totalWorkouts}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
            {t('completedThisWeek', { count: weeklyStats.weekWorkouts })}
          </p>
        </div>

        <div className="rounded-2xl liquid-glass p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t('workoutStreak')}</span>
            <Flame className="w-4 h-4 text-[#8CE62E]" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900 dark:text-white">
            {profile.currentStreak} <span className="text-sm font-normal text-slate-400">{t('days')}</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
            {t('bestStreak', { count: profile.longestStreak })}
          </p>
        </div>

        <div className="rounded-2xl liquid-glass p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t('trainingVolume')}</span>
            <Activity className="w-4 h-4 text-[#8CE62E]" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900 dark:text-white">
            {formatVolume(profile.totalVolume, unit)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
            {t('thisWeek', { val: formatVolume(weeklyStats.weekVolume, unit) })}
          </p>
        </div>

        <div className="rounded-2xl liquid-glass p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t('personalRecords')}</span>
            <Award className="w-4 h-4 text-[#8CE62E]" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900 dark:text-white">
            {Object.keys(personalRecords).length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('trackedExercisesPrs')}</p>
        </div>
      </section>

      {/* Guided Workout Programs (Real Gym Photography) */}
      <section className="rounded-2xl liquid-glass p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
              {t('featuredWorkouts')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('featuredWorkoutsDesc')}</p>
          </div>
          <button
            onClick={() => onNavigate('exercise_library')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66B814] dark:text-[#8CE62E] hover:underline whitespace-nowrap"
          >
            {t('viewAllExercises', { count: 48 })}
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURED_WORKOUT_PROGRAMS.map((prog) => (
            <div
              key={prog.id}
              className="group rounded-2xl liquid-glass-subtle hover:border-[#8CE62E]/60 overflow-hidden flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="relative h-36 w-full overflow-hidden bg-slate-900">
                  <ExercisePhoto
                    src={prog.imageUrl}
                    alt={tp(prog.id, 'title', prog.title)}
                    className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09100C] via-[#09100C]/30 to-transparent" />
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
                    className="absolute top-2.5 end-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 hover:bg-[#8CE62E] text-white hover:text-[#060A08] border border-white/15 text-[10px] font-bold backdrop-blur-sm transition-colors"
                    title={t('watchVideo')}
                  >
                    <Video className="w-3 h-3" />
                    {t('playTutorial')}
                  </button>
                  <div className="absolute bottom-2.5 start-3 end-3 flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[#8CE62E]">{tm(prog.focusMuscle)}</span>
                    <span className="text-slate-200 font-mono-tabular">~{prog.estimatedMinutes} min</span>
                  </div>
                </div>
                <div className="p-4 space-y-1">
                  <h3 className="text-sm font-bold font-display text-slate-900 dark:text-white truncate">
                    {tp(prog.id, 'title', prog.title)}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {tp(prog.id, 'subtitle', prog.subtitle)}
                  </p>
                </div>
              </div>
              <div className="px-4 pb-4 pt-2 border-t border-slate-200/70 dark:border-white/12 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                  {t('exercisesCount', { count: prog.exercises.length })} · {td(prog.difficulty)}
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
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg liquid-glass-subtle hover:bg-slate-300 dark:hover:bg-[#1E2D24] text-slate-800 dark:text-slate-100 text-xs font-semibold whitespace-nowrap"
                  >
                    <Video className="w-3 h-3 text-[#8CE62E]" />
                    {t('watchVideo')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartFeaturedProgram(prog)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap"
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

      {/* Main Content Split: Weekly Volume Chart + Today's Workout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Chart */}
        <div className="lg:col-span-7 rounded-2xl liquid-glass p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                {t('weeklyTrainingVolume')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('sevenDayVolumeDesc', { unit })}
              </p>
            </div>
            <button
              onClick={() => onNavigate('progress_analytics')}
              className="text-xs font-semibold text-[#66B814] dark:text-[#8CE62E] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              {t('fullAnalytics')}
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyStats.days} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(140,230,46,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0D1511',
                    borderColor: '#1E2D24',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown) => [`${Number(val || 0).toLocaleString()} ${unit}`, t('volume')]}
                />
                <Bar dataKey="volume" fill="#8CE62E" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Today's Workout / Saved Routines */}
        <div className="lg:col-span-5 rounded-2xl liquid-glass p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                {t('todaysWorkout')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('launchRoutineOrEmpty')}
              </p>
            </div>
            <button
              onClick={() => onNavigate('exercise_library')}
              className="text-xs font-semibold text-[#66B814] dark:text-[#8CE62E] hover:underline whitespace-nowrap"
            >
              {t('navExercises')}
            </button>
          </div>

          {routines.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-3 border-t border-slate-100 dark:border-white/12">
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xs">
                {t('createRoutineSubtitle')}
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                <button
                  onClick={() => onNavigate('create_routine')}
                  className="px-4 py-2 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-xs font-semibold text-slate-800 dark:text-white transition-colors"
                >
                  {t('createRoutineTitle')}
                </button>
                <button
                  onClick={onQuickStartWorkout}
                  className="px-4 py-2 rounded-xl liquid-cta text-xs font-bold text-[#060A08] transition-colors"
                >
                  {t('startWorkout')}
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {routines.slice(0, 3).map((routine) => {
                const leadEx = routine.exercises[0];
                const thumbUrl = leadEx
                  ? getExercisePhotoUrl(leadEx.exerciseId, leadEx.muscleGroup, allExercises)
                  : getExercisePhotoUrl('', routine.targetMuscles[0], allExercises);
                return (
                  <div key={routine.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ExercisePhoto
                        src={thumbUrl}
                        alt={routine.name}
                        className="w-11 h-11 rounded-xl border border-slate-200 dark:border-white/12 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {routine.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {t('exercisesCount', { count: routine.exercises.length })} · ~{routine.estimatedMinutes} min
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {routine.exercises.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenVideoModal({
                              title: routine.name,
                              items: routine.exercises.map((ex) => ({
                                exerciseId: ex.exerciseId,
                                exerciseName: ex.exerciseName,
                                muscleGroup: ex.muscleGroup,
                              })),
                            })
                          }
                          className="p-2 rounded-xl liquid-glass-subtle hover:bg-slate-200 dark:hover:bg-[#1E2D24] text-[#8CE62E]"
                          title={t('watchVideo')}
                          aria-label={t('watchVideo')}
                        >
                          <Video className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => onStartRoutine(routine)}
                        className="px-3.5 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        {t('start')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Bottom 3-Column Strip: Recent Workouts · Personal Records · Active Competitions */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activities */}
        <div className="rounded-2xl liquid-glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t('recentActivities')}
            </h2>
            <button
              onClick={() => onNavigate('workout_history')}
              className="text-xs font-semibold text-[#66B814] dark:text-[#8CE62E] hover:underline"
            >
              {t('viewAll')}
            </button>
          </div>
          {recentWorkouts.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">{t('noWorkoutsYet')}</p>
              <button
                onClick={onQuickStartWorkout}
                className="text-xs font-semibold text-[#8CE62E] hover:underline"
              >
                {t('logFirstWorkout')}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {recentWorkouts.map((w) => {
                const leadEx = w.exercises[0];
                const thumbUrl = getExercisePhotoUrl(
                  leadEx?.exerciseId || '',
                  leadEx?.muscleGroup,
                  allExercises
                );
                return (
                  <div
                    key={w.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                  >
                    <button
                      onClick={() => onOpenWorkout(w)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-start hover:opacity-85 transition-opacity"
                    >
                      <ExercisePhoto
                        src={thumbUrl}
                        alt={w.title}
                        className="w-10 h-10 rounded-xl border border-slate-200 dark:border-white/12 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{w.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                          {formatRelativeTime(w.createdAt)} · {formatDuration(w.durationSeconds)} · {formatVolume(w.totalVolume, unit)}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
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
                          className="p-1.5 rounded-lg liquid-glass-subtle hover:bg-[#1E2D24] text-[#8CE62E]"
                          title={t('watchVideo')}
                          aria-label={t('watchVideo')}
                        >
                          <Video className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenWorkout(w)}
                        className="p-1 text-slate-500 hover:text-white"
                        aria-label={t('details')}
                      >
                        <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Personal Records */}
        <div className="rounded-2xl liquid-glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t('personalRecords')}
            </h2>
            <button
              onClick={() => onNavigate('progress_analytics')}
              className="text-xs font-semibold text-[#66B814] dark:text-[#8CE62E] hover:underline"
            >
              {t('details')}
            </button>
          </div>
          {topPRs.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('completeSetsForPr')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {topPRs.map((pr) => (
                <div key={pr.exerciseId} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {tx(pr.exerciseId, pr.exerciseName)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                      {t('est1RM')} {displayWeight(pr.estimated1RM, unit)} {unit}
                    </p>
                  </div>
                  <span className="text-sm font-bold font-mono-tabular text-[#66B814] dark:text-[#8CE62E] whitespace-nowrap">
                    {displayWeight(pr.maxWeight, unit)} {unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Competitions */}
        <div className="rounded-2xl liquid-glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t('activeCompetitions')}
            </h2>
            <button
              onClick={() => onNavigate('competition_lobby')}
              className="text-xs font-semibold text-[#66B814] dark:text-[#8CE62E] hover:underline"
            >
              {t('arena')}
            </button>
          </div>
          {joinedCompetitions.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('noActiveCompetitions')}
              </p>
              <button
                onClick={() => onNavigate('public_competitions')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8CE62E] hover:underline"
              >
                <Trophy className="w-3.5 h-3.5" />
                {t('browsePublicChallenges')}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {joinedCompetitions.slice(0, 3).map((comp) => (
                <button
                  key={comp.id}
                  onClick={() => onOpenCompetition(comp)}
                  className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-start hover:opacity-85 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {comp.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {comp.type} · {t('athletesCount', { count: comp.participantCount })}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 shrink-0 rtl:rotate-180" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Friends Activity Preview */}
      <section className="rounded-2xl liquid-glass p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t('communityActivity')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('recentSharedWorkouts')}
            </p>
          </div>
          <button
            onClick={() => onNavigate('social_feed')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66B814] dark:text-[#8CE62E] hover:underline whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5" />
            {t('openSocialFeed')}
          </button>
        </div>

        {friendFeedPreview.length === 0 ? (
          <div className="py-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 dark:border-white/12">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('connectWithFriendsHint')}
            </p>
            <button
              onClick={() => onNavigate('user_search')}
              className="px-4 py-2 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-xs font-semibold text-slate-800 dark:text-white whitespace-nowrap"
            >
              {t('findAthletes')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {friendFeedPreview.map((post) => (
              <button
                key={post.id}
                onClick={() => onNavigate('social_feed')}
                className="text-start p-4 rounded-xl liquid-glass-subtle hover:border-[#8CE62E]/50 transition-colors space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <AvatarBadge avatarUrl={post.authorAvatarUrl} displayName={post.authorDisplayName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      @{post.authorUsername}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(post.createdAt)}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-medium text-[#66B814] dark:text-[#8CE62E] truncate">
                  {post.workoutTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {t('setsLabel', { count: post.totalSets })} · {formatVolume(post.totalVolume, unit)}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
