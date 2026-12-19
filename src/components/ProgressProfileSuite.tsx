import React, { useMemo, useRef, useState } from 'react';
import { deleteUser, signOut } from 'firebase/auth';
import {
  Activity,
  AlertTriangle,
  Award,
  Bell,
  CheckCheck,
  Flame,
  Footprints,
  HeartPulse,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Save,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ACHIEVEMENTS_CATALOG,
  AVATAR_PRESETS,
  EXPERIENCE_LEVEL_LABELS,
  FITNESS_GOAL_LABELS,
} from '../data/exercises';
import { auth } from '../lib/firebase';
import { LanguageSelector, useI18n } from '../lib/i18n';
import {
  deleteUserAccountData,
  markAllNotificationsRead,
  markNotificationRead,
  updateUserSettings,
} from '../lib/gymmateService';
import { clearGoogleFitToken, importAppleHealthFile, syncFromGoogleFit } from '../lib/healthSync';
import { clearActiveWorkoutOffline } from '../lib/offlineDb';
import {
  calculateLevelFromXP,
  displayWeight,
  estimate1RM,
  formatDuration,
  formatRelativeTime,
  formatVolume,
  getDayKey,
} from '../lib/utils';
import type {
  AppScreen,
  Competition,
  ExerciseDefinition,
  ExperienceLevel,
  FitnessGoal,
  HealthMetric,
  NotificationItem,
  PersonalRecord,
  PublicProfile,
  UserAccount,
  UserAchievement,
  WeightUnit,
  WorkoutSession,
} from '../types/gymmate';
import { AvatarBadge } from './BrandMark';

interface ProgressProfileSuiteProps {
  screen: AppScreen;
  account: UserAccount;
  profile: PublicProfile;
  workouts: WorkoutSession[];
  personalRecords: Record<string, PersonalRecord>;
  achievements: UserAchievement[];
  notifications: NotificationItem[];
  friendsCount: number;
  joinedCompetitions: Competition[];
  allExercises: ExerciseDefinition[];
  healthMetrics: HealthMetric[];
  onHealthMetricsUpdated: React.Dispatch<React.SetStateAction<HealthMetric[]>>;
  isDarkTheme: boolean;
  onToggleTheme: (dark: boolean) => void;
  onRefreshAll: () => Promise<void>;
  onNavigate: (screen: AppScreen) => void;
}

export function ProgressProfileSuite({
  screen,
  account,
  profile,
  workouts,
  personalRecords,
  achievements,
  notifications,
  friendsCount,
  joinedCompetitions,
  allExercises,
  healthMetrics,
  onHealthMetricsUpdated,
  isDarkTheme,
  onToggleTheme,
  onRefreshAll,
  onNavigate,
}: ProgressProfileSuiteProps) {
  const { lang, t, tg, te, tx } = useI18n();
  const unit = account.weightUnit;
  const levelInfo = calculateLevelFromXP(profile.xp);

  // Progress Analytics state
  const [timeframe, setTimeframe] = useState<'weekly' | 'monthly'>('weekly');
  const [selectedExId, setSelectedExId] = useState('barbell_bench_press');

  // Health Sync State (Google Fit & Apple Health)
  const [syncingGoogleFit, setSyncingGoogleFit] = useState(false);
  const [importingApple, setImportingApple] = useState(false);
  const [healthSyncMsg, setHealthSyncMsg] = useState('');
  const [healthSyncErr, setHealthSyncErr] = useState('');
  const appleFileRef = useRef<HTMLInputElement | null>(null);

  // Settings & Profile edit state
  const [displayName, setDisplayName] = useState(account.displayName);
  const [bio, setBio] = useState(account.bio);
  const [avatarUrl, setAvatarUrl] = useState(account.avatarUrl);
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(account.fitnessGoal);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(account.experienceLevel);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(account.weightUnit);
  const [defaultRestSeconds, setDefaultRestSeconds] = useState(account.defaultRestSeconds);
  const [isPublicProfile, setIsPublicProfile] = useState(account.isPublicProfile);
  const [shareWorkoutsDefault, setShareWorkoutsDefault] = useState(account.shareWorkoutsDefault);
  const [showOnGlobalLeaderboard, setShowOnGlobalLeaderboard] = useState(account.showOnGlobalLeaderboard);
  const [notifyFriendRequests, setNotifyFriendRequests] = useState(account.notifyFriendRequests);
  const [notifyCompetitions, setNotifyCompetitions] = useState(account.notifyCompetitions);
  const [notifyAchievements, setNotifyAchievements] = useState(account.notifyAchievements);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleGoogleFitSync = async () => {
    setHealthSyncErr('');
    setHealthSyncMsg('');
    setSyncingGoogleFit(true);
    try {
      const res = await syncFromGoogleFit(account.uid);
      onHealthMetricsUpdated(res.metrics);
      setHealthSyncMsg(
        res.importedDays > 0
          ? `Google Fit synced ${res.importedDays} day(s) of steps, calories, and heart rate.`
          : 'Connected to Google Fit — no new activity datapoints found for the last 14 days.'
      );
    } catch (err) {
      setHealthSyncErr(err instanceof Error ? err.message : 'Unable to sync with Google Fit.');
    } finally {
      setSyncingGoogleFit(false);
    }
  };

  const handleAppleHealthFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setHealthSyncErr('');
    setHealthSyncMsg('');
    setImportingApple(true);
    try {
      const res = await importAppleHealthFile(account.uid, file);
      onHealthMetricsUpdated(res.metrics);
      setHealthSyncMsg(`Imported ${res.importedDays} day(s) from Apple Health (${file.name}).`);
    } catch (err) {
      setHealthSyncErr(err instanceof Error ? err.message : 'Failed to parse Apple Health file.');
    } finally {
      setImportingApple(false);
    }
  };

  // Analytics Calculations
  const analyticsData = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const periodDays = timeframe === 'weekly' ? 7 : 30;
    const currentStart = now - periodDays * dayMs;
    const prevStart = now - periodDays * 2 * dayMs;

    let currentVol = 0;
    let prevVol = 0;
    let currentCount = 0;
    let prevCount = 0;
    let currentDuration = 0;

    const bucketMap = new Map<string, { label: string; volume: number; workouts: number }>();
    for (let i = periodDays - 1; i >= 0; i--) {
      const dt = new Date(now - i * dayMs);
      const key = getDayKey(dt);
      bucketMap.set(key, {
        label: timeframe === 'weekly' ? dt.toLocaleDateString(lang, { weekday: 'short' }) : key.slice(5),
        volume: 0,
        workouts: 0,
      });
    }

    workouts.forEach((w) => {
      const ts = w.createdAt?.toMillis?.() || 0;
      if (ts >= currentStart) {
        currentVol += w.totalVolume;
        currentCount += 1;
        currentDuration += w.durationSeconds;
        const bucket = bucketMap.get(w.dayKey);
        if (bucket) {
          bucket.volume += unit === 'lbs' ? Math.round(w.totalVolume * 2.20462) : Math.round(w.totalVolume);
          bucket.workouts += 1;
        }
      } else if (ts >= prevStart) {
        prevVol += w.totalVolume;
        prevCount += 1;
      }
    });

    const volDeltaPct = prevVol > 0 ? Math.round(((currentVol - prevVol) / prevVol) * 100) : currentVol > 0 ? 100 : 0;
    const countDelta = currentCount - prevCount;

    const exerciseCurve = [...workouts]
      .reverse()
      .map((w) => {
        const matched = w.exercises.find((e) => e.exerciseId === selectedExId);
        if (!matched || matched.sets.length === 0) return null;
        const topW = Math.max(...matched.sets.map((s) => s.weight));
        const top1RM = Math.max(...matched.sets.map((s) => estimate1RM(s.weight, s.reps)));
        return {
          date: w.dayKey.slice(5),
          maxWeight: displayWeight(topW, unit),
          est1RM: displayWeight(top1RM, unit),
        };
      })
      .filter((x): x is { date: string; maxWeight: number; est1RM: number } => x !== null);

    return {
      currentVol,
      prevVol,
      volDeltaPct,
      currentCount,
      prevCount,
      countDelta,
      currentDuration,
      series: Array.from(bucketMap.values()),
      exerciseCurve,
    };
  }, [workouts, timeframe, selectedExId, unit, lang]);

  const healthSummary = useMemo(() => {
    const windowDays = timeframe === 'weekly' ? 7 : 30;
    const sliced = healthMetrics.slice(-windowDays);
    const latest = sliced[sliced.length - 1] || null;
    const avgSteps =
      sliced.length > 0 ? Math.round(sliced.reduce((a, b) => a + b.steps, 0) / sliced.length) : 0;
    const hrRows = sliced.filter((m) => m.restingHeartRate > 0);
    const avgHr =
      hrRows.length > 0 ? Math.round(hrRows.reduce((a, b) => a + b.restingHeartRate, 0) / hrRows.length) : 0;
    const avgCal =
      sliced.length > 0 ? Math.round(sliced.reduce((a, b) => a + b.activeCalories, 0) / sliced.length) : 0;

    return {
      sliced: sliced.map((m) => ({
        date: m.dayKey.slice(5),
        steps: m.steps,
        calories: m.activeCalories,
        restingHr: m.restingHeartRate,
      })),
      latest,
      avgSteps,
      avgHr,
      avgCal,
    };
  }, [healthMetrics, timeframe]);

  // -------------------------------------------------------------------------
  // Screen 27: Achievements
  // -------------------------------------------------------------------------
  if (screen === 'achievements') {
    const unlockedMap = new Map(achievements.map((a) => [a.achievementId, a]));
    const metricValues = {
      totalWorkouts: profile.totalWorkouts,
      currentStreak: profile.currentStreak,
      totalVolume: profile.totalVolume,
      friendsCount,
      competitionsJoined: joinedCompetitions.length,
      prsCount: Object.keys(personalRecords).length,
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              {t('achievementsTitle')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {achievements.length} / {ACHIEVEMENTS_CATALOG.length} · {t('levelLabel', { level: levelInfo.level })}
            </p>
          </div>
          <button
            onClick={() => onNavigate('progress_analytics')}
            className="px-4 py-2.5 rounded-xl liquid-glass-subtle text-xs font-semibold text-slate-800 dark:text-white whitespace-nowrap"
          >
            {t('viewProgressAnalytics')}
          </button>
        </div>

        {/* XP & Level Card */}
        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#8CE62E]/15 border border-[#8CE62E]/35 flex items-center justify-center text-[#8CE62E]">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#8CE62E]">{t('achievements')}</p>
                <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">
                  {t('levelLabel', { level: levelInfo.level })} · {profile.xp.toLocaleString()} XP
                </h2>
              </div>
            </div>
            <span className="text-xs font-mono-tabular text-slate-400">
              {levelInfo.nextLevelXP - levelInfo.currentLevelXP} XP to Level {levelInfo.level + 1}
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-100 dark:bg-[#18251D] overflow-hidden">
            <div className="h-full bg-[#8CE62E] transition-all" style={{ width: `${levelInfo.progressPct}%` }} />
          </div>
        </section>

        {/* Badges Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENTS_CATALOG.map((def) => {
            const unlocked = unlockedMap.get(def.id);
            const currentVal = metricValues[def.metricKey];
            const pct = Math.min(100, Math.round((currentVal / def.targetValue) * 100));

            return (
              <div
                key={def.id}
                className={`rounded-2xl border p-5 space-y-3 transition-colors ${
                  unlocked
                    ? 'liquid-glass border-[#8CE62E]/55'
                    : 'liquid-glass-subtle opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      unlocked
                        ? 'bg-[#8CE62E] text-[#060A08] shadow-lg shadow-[#8CE62E]/25'
                        : 'liquid-glass-subtle text-slate-400'
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono-tabular font-semibold text-[#8CE62E]">+{def.xpReward} XP</span>
                </div>

                <div>
                  <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">{def.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{def.description}</p>
                </div>

                <div className="space-y-1 pt-1">
                  <div className="flex justify-between text-xs font-mono-tabular text-slate-400">
                    <span>{unlocked ? 'Unlocked' : 'In Progress'}</span>
                    <span>
                      {Math.min(currentVal, def.targetValue).toLocaleString()} / {def.targetValue.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#18251D] overflow-hidden">
                    <div
                      className={`h-full ${unlocked ? 'bg-[#8CE62E]' : 'bg-[#5A991B]'}`}
                      style={{ width: `${unlocked ? 100 : pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 28: Progress Analytics & Health Data Sync
  // -------------------------------------------------------------------------
  if (screen === 'progress_analytics') {
    const prList = Object.values(personalRecords).sort((a, b) => b.estimated1RM - a.estimated1RM);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              {t('progressAnalyticsTitle')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('progressAnalyticsSubtitle')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl liquid-glass">
              {(['weekly', 'monthly'] as const).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    timeframe === tf ? 'bg-[#8CE62E] text-[#060A08]' : 'text-slate-500 hover:text-white'
                  }`}
                >
                  {t(tf)}
                </button>
              ))}
            </div>
            <button
              onClick={() => onNavigate('achievements')}
              className="px-4 py-2 rounded-xl liquid-glass-subtle text-xs font-semibold text-slate-800 dark:text-white whitespace-nowrap"
            >
              {t('achievements')}
            </button>
          </div>
        </div>

        {/* Comparison KPIs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl liquid-glass p-5 space-y-1">
            <span className="text-xs text-slate-400">{t('trainingVolume')}</span>
            <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
              {formatVolume(analyticsData.currentVol, unit)}
            </p>
            <p className={`text-xs font-mono-tabular ${analyticsData.volDeltaPct >= 0 ? 'text-[#8CE62E]' : 'text-rose-400'}`}>
              {analyticsData.volDeltaPct >= 0 ? '+' : ''}
              {analyticsData.volDeltaPct}%
            </p>
          </div>

          <div className="rounded-2xl liquid-glass p-5 space-y-1">
            <span className="text-xs text-slate-400">{t('sessionFrequency')}</span>
            <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
              {analyticsData.currentCount}
            </p>
            <p className={`text-xs font-mono-tabular ${analyticsData.countDelta >= 0 ? 'text-[#8CE62E]' : 'text-rose-400'}`}>
              {analyticsData.countDelta >= 0 ? '+' : ''}
              {analyticsData.countDelta}
            </p>
          </div>

          <div className="rounded-2xl liquid-glass p-5 space-y-1">
            <span className="text-xs text-slate-400">{t('duration')}</span>
            <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
              {formatDuration(analyticsData.currentDuration)}
            </p>
            <p className="text-xs text-slate-500 font-mono-tabular">
              {formatDuration(profile.totalDurationSeconds)}
            </p>
          </div>

          <div className="rounded-2xl liquid-glass p-5 space-y-1">
            <span className="text-xs text-slate-400">{t('workoutStreak')}</span>
            <p className="text-2xl font-bold font-mono-tabular text-[#8CE62E] flex items-center gap-1.5">
              <Flame className="w-5 h-5" />
              {profile.currentStreak}d
            </p>
            <p className="text-xs text-slate-500 font-mono-tabular">{t('bestStreak', { count: profile.longestStreak })}</p>
          </div>
        </section>

        {/* Health Data Synchronization (Google Fit + Apple Health) */}
        <section className="rounded-2xl liquid-glass border-[#8CE62E]/45 p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#8CE62E]" />
                {t('healthSyncTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('healthSyncSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={syncingGoogleFit}
                onClick={handleGoogleFitSync}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold disabled:opacity-60 whitespace-nowrap"
              >
                {syncingGoogleFit ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                {t('syncGoogleFit')}
              </button>

              <input
                ref={appleFileRef}
                type="file"
                accept=".xml,.json,text/xml,application/json"
                onChange={handleAppleHealthFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={importingApple}
                onClick={() => appleFileRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-slate-800 dark:text-white text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
              >
                {importingApple ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#8CE62E]" />}
                {t('importAppleHealth')}
              </button>
            </div>
          </div>

          {healthSyncMsg ? (
            <p className="text-xs text-[#D9FF9E] liquid-glass-subtle border-[#8CE62E]/50 rounded-xl px-4 py-2.5">
              {healthSyncMsg}
            </p>
          ) : null}

          {healthSyncErr ? (
            <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-xl px-4 py-2.5">
              {healthSyncErr}
            </p>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl liquid-glass-subtle p-4 space-y-1">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Footprints className="w-3.5 h-3.5 text-[#8CE62E]" />
                {t('avgDailySteps')}
              </span>
              <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                {healthSummary.avgSteps > 0 ? healthSummary.avgSteps.toLocaleString() : '—'}
              </p>
              <p className="text-[11px] text-slate-500 font-mono-tabular">
                {healthSummary.latest ? `${healthSummary.latest.dayKey}: ${healthSummary.latest.steps.toLocaleString()}` : '—'}
              </p>
            </div>

            <div className="rounded-xl liquid-glass-subtle p-4 space-y-1">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-[#8CE62E]" />
                {t('avgRestingHr')}
              </span>
              <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                {healthSummary.avgHr > 0 ? `${healthSummary.avgHr} bpm` : '—'}
              </p>
              <p className="text-[11px] text-slate-500 font-mono-tabular">
                {healthSummary.latest?.restingHeartRate
                  ? `${healthSummary.latest.restingHeartRate} bpm`
                  : '—'}
              </p>
            </div>

            <div className="rounded-xl liquid-glass-subtle p-4 space-y-1">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#8CE62E]" />
                {t('avgActiveBurn')}
              </span>
              <p className="text-2xl font-bold font-mono-tabular text-[#8CE62E]">
                {healthSummary.avgCal > 0 ? `${healthSummary.avgCal.toLocaleString()} kcal` : '—'}
              </p>
              <p className="text-[11px] text-slate-500 font-mono-tabular">
                {healthSummary.latest ? healthSummary.latest.source.replace('_', ' ') : 'Google Fit / Apple Health'}
              </p>
            </div>
          </div>

          {healthSummary.sliced.length === 0 ? (
            <div className="rounded-xl liquid-glass-subtle border-dashed border-white/20 p-5 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
              <p className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#8CE62E]" />
                How Health Sync Works on Web
              </p>
              <p>
                Click <strong>Sync Google Fit</strong> to connect via Google OAuth and automatically import steps, calories, and heart rate. Because Apple HealthKit has no browser JavaScript API, export your data from <em>iPhone Health App &rarr; Profile &rarr; Export All Health Data</em> and upload <code className="text-[#8CE62E]">export.xml</code> here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-400">Daily Steps &amp; Active Calories</h3>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={healthSummary.sliced}>
                      <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                      <Bar dataKey="steps" name="Steps" fill="#8CE62E" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-400">Resting Heart Rate (bpm) &amp; Active Calories</h3>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={healthSummary.sliced}>
                      <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                      <Line type="monotone" dataKey="calories" name="Active kcal" stroke="#8CE62E" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="restingHr" name="Resting HR (bpm)" stroke="#38BDF8" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-white/12">
            {t('healthDisclaimer')}
          </p>
        </section>

        {/* Workout Volume & Frequency Charts Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-2xl liquid-glass p-6 space-y-4">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t('trainingVolumeTrend', { unit })}
            </h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analyticsData.series}>
                  <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Area type="monotone" dataKey="volume" stroke="#8CE62E" fill="#8CE62E" fillOpacity={0.2} strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl liquid-glass p-6 space-y-4">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">{t('sessionFrequency')}</h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData.series}>
                  <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1511',
                      borderColor: '#1E2D24',
                      borderRadius: '12px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="workouts" name={t('navWorkout')} fill="#8CE62E" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Exercise-Specific Strength Progression */}
        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#8CE62E]" />
                {t('exerciseStrengthProgression')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('maxWeight')} &amp; {t('est1RM')}
              </p>
            </div>
            <select
              value={selectedExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              className="px-3.5 py-2 rounded-xl liquid-glass-input text-xs font-medium text-slate-900 dark:text-white"
            >
              {allExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {tx(ex.id, ex.name)}
                </option>
              ))}
            </select>
          </div>

          {analyticsData.exerciseCurve.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No workouts logged yet for this exercise.</p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analyticsData.exerciseCurve}>
                  <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Line type="monotone" dataKey="maxWeight" name={`${t('maxWeight')} (${unit})`} stroke="#8CE62E" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="est1RM" name={`${t('est1RM')} (${unit})`} stroke="#22C55E" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Personal Records Table */}
        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
            {t('allPersonalRecords', { count: prList.length })}
          </h2>
          {prList.length === 0 ? (
            <p className="text-sm text-slate-500">{t('completeSetsForPr')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="text-xs text-slate-400 border-b border-slate-200 dark:border-white/12">
                    <th className="py-2.5 pe-4 font-medium text-start">{t('exerciseName')}</th>
                    <th className="py-2.5 pe-4 font-medium text-end">{t('maxWeight')}</th>
                    <th className="py-2.5 pe-4 font-medium text-end">{t('bestReps')}</th>
                    <th className="py-2.5 font-medium text-end">{t('est1RM')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/10 font-mono-tabular text-sm">
                  {prList.map((pr) => (
                    <tr key={pr.exerciseId}>
                      <td className="py-3 pe-4 font-sans font-semibold text-slate-900 dark:text-white">
                        <span>{tx(pr.exerciseId, pr.exerciseName)}</span>
                        {pr.description ? (
                          <span className="block text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                            {pr.description}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 pe-4 text-end text-[#8CE62E] font-bold">
                        {displayWeight(pr.maxWeight, unit)} {unit}
                      </td>
                      <td className="py-3 pe-4 text-end text-slate-600 dark:text-slate-300">{pr.bestReps}</td>
                      <td className="py-3 text-end text-emerald-400 font-semibold">
                        {displayWeight(pr.estimated1RM, unit)} {unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 29: Notifications
  // -------------------------------------------------------------------------
  if (screen === 'notifications') {
    const unreadCount = notifications.filter((n) => !n.read).length;

    const routeForType = (n: NotificationItem): AppScreen => {
      if (n.type === 'friend_request') return 'friend_requests';
      if (n.type === 'friend_accepted' || n.type === 'friend_workout') return 'friends_list';
      if (n.type === 'competition_invite') return 'competition_invitations';
      if (n.type === 'competition_starting' || n.type === 'competition_result') return 'competition_lobby';
      if (n.type === 'achievement') return 'achievements';
      if (n.type === 'personal_record') return 'progress_analytics';
      return 'home';
    };

    return (
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('notificationsTitle')}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{unreadCount} unread</p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={async () => {
                await markAllNotificationsRead(notifications);
                await onRefreshAll();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-glass-subtle hover:bg-[#8CE62E] hover:text-[#060A08] text-xs font-bold text-slate-800 dark:text-white transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              {t('markAllRead')}
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-2xl liquid-glass p-10 text-center space-y-2">
            <Bell className="w-10 h-10 text-[#8CE62E] mx-auto" />
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">All caught up</h2>
            <p className="text-sm text-slate-500">
              Friend requests, competition invites, PR alerts, and badge unlocks appear here.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl liquid-glass divide-y divide-slate-100 dark:divide-white/10">
            {notifications.map((n) => (
              <button
                key={n.id}
                onClick={async () => {
                  if (!n.read) {
                    await markNotificationRead(n.id);
                    await onRefreshAll();
                  }
                  onNavigate(routeForType(n));
                }}
                className={`w-full p-5 text-start flex items-start justify-between gap-4 hover:bg-white/40 dark:hover:bg-white/8 transition-colors first:rounded-t-2xl last:rounded-b-2xl ${
                  !n.read ? 'bg-[#8CE62E]/5' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</span>
                    {!n.read ? <span className="text-xs font-bold text-[#8CE62E]">•</span> : null}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-300">{n.body}</p>
                </div>
                <span className="text-xs text-slate-400 font-mono-tabular whitespace-nowrap shrink-0">
                  {formatRelativeTime(n.createdAt)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 30: Settings & Privacy
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <AvatarBadge avatarUrl={avatarUrl} displayName={displayName} size="xl" ring />
          <div>
            <p className="text-xs font-mono text-[#8CE62E] font-semibold">
              @{account.username} · {t('levelLabel', { level: levelInfo.level })}
            </p>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              {t('profileSettingsTitle')}
            </h1>
            <p className="text-xs text-slate-500">{account.email}</p>
          </div>
        </div>

        <button
          onClick={() => {
            clearGoogleFitToken();
            void signOut(auth);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/60 text-xs font-bold text-rose-300 whitespace-nowrap w-fit"
        >
          <LogOut className="w-4 h-4" />
          {t('logOut')}
        </button>
      </div>

      {settingsMsg ? (
        <div className="rounded-xl liquid-glass-subtle border-[#8CE62E]/50 px-4 py-3 text-sm text-[#D9FF9E] flex items-center gap-2">
          <UserCheck className="w-4 h-4 shrink-0 text-[#8CE62E]" />
          {settingsMsg}
        </div>
      ) : null}

      {/* Connected Health Apps Shortcut */}
      <section className="rounded-2xl liquid-glass p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#8CE62E]" />
            {t('connectedHealthIntegrations')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('healthSyncSubtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('progress_analytics')}
          className="px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap shrink-0"
        >
          {t('manageHealthSync')}
        </button>
      </section>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSavingSettings(true);
          setSettingsMsg('');
          try {
            await updateUserSettings(
              account.uid,
              {
                displayName: displayName.trim() || account.username,
                bio: bio.trim(),
                avatarUrl,
                fitnessGoal,
                experienceLevel,
                weightUnit,
                defaultRestSeconds,
                isPublicProfile,
                shareWorkoutsDefault,
                showOnGlobalLeaderboard,
                notifyFriendRequests,
                notifyCompetitions,
                notifyAchievements,
              },
              {
                displayName: displayName.trim() || account.username,
                bio: bio.trim(),
                avatarUrl,
                fitnessGoal,
                experienceLevel,
                isPublic: isPublicProfile,
                showOnGlobalLeaderboard,
              }
            );
            await onRefreshAll();
            setSettingsMsg('Settings saved.');
          } finally {
            setSavingSettings(false);
          }
        }}
        className="space-y-6"
      >
        {/* Edit Profile */}
        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">{t('editProfile')}</h2>

          <div className="grid grid-cols-6 gap-2 max-w-md">
            {AVATAR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setAvatarUrl(preset.id)}
                className={`h-10 rounded-xl bg-gradient-to-br ${preset.bg} text-xs font-bold text-white border-2 transition-all ${
                  avatarUrl === preset.id ? 'border-[#8CE62E] scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                {preset.code}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">{t('displayName')}</label>
              <input
                type="text"
                required
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">{t('fitnessGoal')}</label>
              <select
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value as FitnessGoal)}
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              >
                {(Object.keys(FITNESS_GOAL_LABELS) as FitnessGoal[]).map((k) => (
                  <option key={k} value={k}>
                    {tg(k)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">{t('experienceLevel')}</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              >
                {(Object.keys(EXPERIENCE_LEVEL_LABELS) as ExperienceLevel[]).map((k) => (
                  <option key={k} value={k}>
                    {te(k)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">{t('weightUnit')}</label>
              <select
                value={weightUnit}
                onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="lbs">Pounds (lbs)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">{t('restTimeLabel')} (s)</label>
              <input
                type="number"
                min={15}
                max={600}
                value={defaultRestSeconds}
                onChange={(e) => setDefaultRestSeconds(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm font-mono-tabular text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">{t('bioOptional')}</label>
            <textarea
              rows={2}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
            />
          </div>
        </section>

        {/* Privacy, Language & Appearance */}
        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#8CE62E]" />
              {t('privacyAppearance')}
            </h2>
            <div className="flex items-center gap-2">
              <LanguageSelector />
              <button
                type="button"
                onClick={() => onToggleTheme(!isDarkTheme)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl liquid-glass-subtle text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {isDarkTheme ? <Moon className="w-3.5 h-3.5 text-[#8CE62E]" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
                {isDarkTheme ? t('darkMode') : t('lightMode')}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-white/12">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{t('appLanguage')}</p>
              <p className="text-xs text-slate-500">English · العربية (RTL) · Español · Français · Deutsch</p>
            </div>
            <LanguageSelector />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {[
              {
                label: 'Public Profile & Username Search',
                desc: 'Allow other athletes to discover your @username and view public stats.',
                val: isPublicProfile,
                set: setIsPublicProfile,
              },
              {
                label: 'Share Workouts to Feed by Default',
                desc: 'Pre-select sharing completed sessions to the social feed.',
                val: shareWorkoutsDefault,
                set: setShareWorkoutsDefault,
              },
              {
                label: 'Appear on Global Leaderboard',
                desc: 'Include your XP and volume on worldwide leaderboards.',
                val: showOnGlobalLeaderboard,
                set: setShowOnGlobalLeaderboard,
              },
              {
                label: 'Friend Request Alerts',
                desc: 'Receive notifications when athletes send or accept friend requests.',
                val: notifyFriendRequests,
                set: setNotifyFriendRequests,
              },
              {
                label: 'Competition Alerts',
                desc: 'Receive notifications for competition invites and standings updates.',
                val: notifyCompetitions,
                set: setNotifyCompetitions,
              },
              {
                label: 'Achievement & PR Alerts',
                desc: 'Notify when you unlock badges or beat personal records.',
                val: notifyAchievements,
                set: setNotifyAchievements,
              },
            ].map((row) => (
              <label key={row.label} className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{row.label}</p>
                  <p className="text-xs text-slate-500">{row.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={row.val}
                  onChange={(e) => row.set(e.target.checked)}
                  className="w-4 h-4 accent-[#8CE62E] shrink-0"
                />
              </label>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs font-semibold hover:bg-rose-900/50"
          >
            <Trash2 className="w-4 h-4" />
            {t('deleteAccount')}
          </button>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold shadow-lg shadow-[#8CE62E]/25 disabled:opacity-60"
          >
            {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {t('saveChanges')}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-white/12 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="hover:text-[#8CE62E] transition-colors"
          >
            {t('aboutLink')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="hover:text-[#8CE62E] transition-colors"
          >
            {t('contactLink')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="hover:text-[#8CE62E] transition-colors"
          >
            {t('privacyLink')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('terms')}
            className="hover:text-[#8CE62E] transition-colors"
          >
            {t('termsLink')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('delete_account')}
            className="hover:text-[#8CE62E] transition-colors"
          >
            {t('deleteAccountLink')}
          </button>
        </div>
      </form>

      {/* Account Deletion Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md liquid-glass-elevated border-rose-500/45 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-5 h-5" />
                <h2 className="text-lg font-bold font-display">Delete Account</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteError('');
                  setDeleteConfirmText('');
                  setShowDeleteModal(false);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This permanently removes your account profile, workouts, routines, posts, personal records, health metrics, public username claim, and authentication login. Type{' '}
              <span className="font-mono font-bold text-rose-400">DELETE</span> to confirm.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => {
                setDeleteConfirmText(e.target.value);
                if (deleteError) setDeleteError('');
              }}
              placeholder="Type DELETE"
              className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm font-mono text-slate-900 dark:text-white"
            />
            {deleteError ? (
              <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/70 rounded-xl px-3.5 py-2.5 leading-relaxed">
                {deleteError}
              </p>
            ) : null}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setDeleteError('');
                  setDeleteConfirmText('');
                  setShowDeleteModal(false);
                }}
                className="flex-1 py-2.5 rounded-xl liquid-glass-subtle text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmText !== 'DELETE' || deletingAccount}
                onClick={async () => {
                  const user = auth.currentUser;
                  if (!user) return;
                  setDeleteError('');
                  setDeletingAccount(true);
                  try {
                    const tokenResult = await user.getIdTokenResult();
                    const authTimeMs = Number(tokenResult.claims?.auth_time || 0) * 1000;
                    if (authTimeMs > 0 && Date.now() - authTimeMs > 4 * 60 * 1000) {
                      setDeleteError(
                        'For security, deleting your account requires a recent sign-in. Please log out, sign back in, and try again so your account and data are removed cleanly.'
                      );
                      return;
                    }
                    clearGoogleFitToken();
                    await deleteUserAccountData(account.uid, account.usernameLower);
                    await clearActiveWorkoutOffline(account.uid).catch(() => {});
                    try {
                      localStorage.removeItem(`gymmate_acct_${account.uid}`);
                      localStorage.removeItem(`gymmate_pub_${account.uid}`);
                      localStorage.removeItem(`gymmate_blocked_${account.uid}`);
                    } catch {
                      // Ignore storage restrictions
                    }
                    await deleteUser(user);
                  } catch (err) {
                    const code = (err as { code?: string })?.code || '';
                    if (code === 'auth/requires-recent-login') {
                      setDeleteError(
                        'For security, please log out, sign back in, and repeat account deletion to finish removing your login.'
                      );
                    } else {
                      setDeleteError(
                        err instanceof Error ? err.message : 'Unable to delete account right now. Please try again.'
                      );
                    }
                  } finally {
                    setDeletingAccount(false);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold disabled:opacity-40"
              >
                {deletingAccount ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
