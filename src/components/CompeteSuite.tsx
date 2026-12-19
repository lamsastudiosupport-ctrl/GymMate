import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Globe,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { COMPETITION_BANNER_IMAGE, EXERCISES_LIBRARY, FITNESS_GOAL_LABELS } from '../data/exercises';
import { useI18n } from '../lib/i18n';
import {
  createCompetition,
  fetchCompetitionParticipants,
  fetchGlobalLeaderboard,
  joinCompetition,
  leaveCompetition,
  respondToCompetitionInvite,
} from '../lib/gymmateService';
import { formatTimeRemaining, formatVolume } from '../lib/utils';
import type {
  AppScreen,
  Competition,
  CompetitionInvite,
  CompetitionParticipant,
  CompetitionType,
  FitnessGoal,
  PublicProfile,
  UserAccount,
} from '../types/gymmate';
import { AvatarBadge } from './BrandMark';

interface CompeteSuiteProps {
  screen: AppScreen;
  account: UserAccount;
  profile: PublicProfile;
  friends: PublicProfile[];
  joinedCompetitions: Competition[];
  publicCompetitions: Competition[];
  competitionInvites: CompetitionInvite[];
  selectedCompetition: Competition | null;
  preselectedInviteFriend: PublicProfile | null;
  onSelectCompetition: (comp: Competition) => void;
  onRefreshCompetitions: () => Promise<void>;
  onNavigate: (screen: AppScreen) => void;
}

const COMPETITION_TYPE_INFO: Record<
  CompetitionType,
  { label: string; unitLabel: string; defaultGoal: number; rules: string }
> = {
  consistency: {
    label: 'Consistency Challenge',
    unitLabel: 'workout days',
    defaultGoal: 14,
    rules: 'Earn 1 point per unique calendar day with a verified completed workout. Safe pacing and steady habits win.',
  },
  workouts: {
    label: 'Workout Challenge',
    unitLabel: 'workouts',
    defaultGoal: 12,
    rules: 'Earn 1 point for every completed gym session (minimum 1 verified set and 30s duration).',
  },
  strength: {
    label: 'Strength Progress Challenge',
    unitLabel: 'kg gained',
    defaultGoal: 10,
    rules: 'Score measures verified weight progression on the target exercise above your baseline session.',
  },
  volume: {
    label: 'Training Volume Challenge',
    unitLabel: 'kg volume',
    defaultGoal: 25000,
    rules: 'Total verified weight × reps lifted across all sessions during the competition window.',
  },
  weekly: {
    label: 'Weekly Challenge',
    unitLabel: 'weekly sessions',
    defaultGoal: 4,
    rules: 'Hit the weekly target of completed sessions within the 7-day competition window.',
  },
  monthly: {
    label: 'Monthly Challenge',
    unitLabel: 'monthly sessions',
    defaultGoal: 16,
    rules: 'Accumulate verified training sessions over a full 30-day block.',
  },
};

export function CompeteSuite({
  screen,
  account,
  profile,
  friends,
  joinedCompetitions,
  publicCompetitions,
  competitionInvites,
  selectedCompetition,
  preselectedInviteFriend,
  onSelectCompetition,
  onRefreshCompetitions,
  onNavigate,
}: CompeteSuiteProps) {
  const { t, tg, tm, tx } = useI18n();
  const unit = account.weightUnit;
  const joinedIds = new Set(joinedCompetitions.map((c) => c.id));

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>(preselectedInviteFriend ? 'private' : 'public');
  const [compType, setCompType] = useState<CompetitionType>('consistency');
  const [fitnessGoal, setFitnessGoal] = useState<'all' | FitnessGoal>('all');
  const [goalTarget, setGoalTarget] = useState(14);
  const [targetExerciseId, setTargetExerciseId] = useState('barbell_bench_press');
  const [durationDays, setDurationDays] = useState(14);
  const [selectedFriends, setSelectedFriends] = useState<string[]>(
    preselectedInviteFriend ? [preselectedInviteFriend.uid] : []
  );
  const [creating, setCreating] = useState(false);

  const [goalFilter, setGoalFilter] = useState<'all' | FitnessGoal>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CompetitionType>('all');

  const [participants, setParticipants] = useState<CompetitionParticipant[]>([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [busyCompId, setBusyCompId] = useState<string | null>(null);

  const [globalProfiles, setGlobalProfiles] = useState<PublicProfile[]>([]);
  const [loadingGlobal, setLoadingGlobal] = useState(false);
  const [leaderboardTab, setLeaderboardTab] = useState<'global' | 'friends' | 'weekly' | 'monthly'>('global');

  useEffect(() => {
    if (preselectedInviteFriend) {
      setVisibility('private');
      setSelectedFriends((prev) =>
        prev.includes(preselectedInviteFriend.uid) ? prev : [...prev, preselectedInviteFriend.uid]
      );
    }
  }, [preselectedInviteFriend]);

  useEffect(() => {
    if ((screen === 'competition_details' || screen === 'live_leaderboard') && selectedCompetition) {
      setLoadingParticipants(true);
      fetchCompetitionParticipants(selectedCompetition.id)
        .then(setParticipants)
        .catch(() => setParticipants([]))
        .finally(() => setLoadingParticipants(false));
    }
  }, [screen, selectedCompetition]);

  useEffect(() => {
    if (screen === 'global_leaderboard') {
      setLoadingGlobal(true);
      fetchGlobalLeaderboard()
        .then(setGlobalProfiles)
        .catch(() => setGlobalProfiles([]))
        .finally(() => setLoadingGlobal(false));
    }
  }, [screen]);

  const CompeteTabs = () => (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {(
        [
          ['competition_lobby', t('competeLobbyTab')],
          ['public_competitions', t('publicChallengesTab')],
          ['competition_invitations', t('invitationsTab', { count: competitionInvites.length })],
          ['global_leaderboard', t('globalLeaderboardTab')],
          ['create_competition', t('createChallengeTab')],
        ] as const
      ).map(([target, label]) => (
        <button
          key={target}
          onClick={() => onNavigate(target)}
          className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
            screen === target
              ? 'bg-[#8CE62E] text-[#060A08]'
              : 'liquid-glass text-slate-600 dark:text-slate-300 hover:text-white'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  // Screen 20: Competition Lobby
  if (screen === 'competition_lobby') {
    return (
      <div className="space-y-6">
        <div className="relative rounded-3xl overflow-hidden liquid-glass p-6 sm:p-8">
          <img
            src={COMPETITION_BANNER_IMAGE}
            alt="GymMate competition arena"
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060A08] via-[#060A08]/85 to-[#060A08]/50" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold text-[#8CE62E]">{t('competeHeroBadge')}</p>
              <h1 className="text-2xl sm:text-4xl font-bold font-display text-white">
                {t('competeHeroTitle')}
              </h1>
              <p className="text-sm text-slate-300">
                {t('competeHeroSubtitle')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                onClick={() => onNavigate('public_competitions')}
                className="px-5 py-3 rounded-xl liquid-glass-subtle hover:bg-white/12 transition-colors text-white text-xs font-semibold whitespace-nowrap"
              >
                {t('joinPublic')}
              </button>
              <button
                onClick={() => onNavigate('create_competition')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap shadow-lg shadow-[#8CE62E]/25"
              >
                <Plus className="w-4 h-4" />
                {t('createCompetition')}
              </button>
            </div>
          </div>
        </div>

        <CompeteTabs />

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
              {t('yourActiveCompetitions', { count: joinedCompetitions.length })}
            </h2>
            {competitionInvites.length > 0 && (
              <button
                onClick={() => onNavigate('competition_invitations')}
                className="text-xs font-semibold text-[#8CE62E] hover:underline"
              >
                {t('invitationsTab', { count: competitionInvites.length })}
              </button>
            )}
          </div>

          {joinedCompetitions.length === 0 ? (
            <div className="rounded-2xl liquid-glass p-10 text-center space-y-3">
              <Trophy className="w-10 h-10 text-[#8CE62E] mx-auto" />
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                {t('noActiveCompetitions')}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {t('publicCompetitionsSubtitle')}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  onClick={() => onNavigate('public_competitions')}
                  className="px-5 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
                >
                  {t('browsePublicChallenges')}
                </button>
                <button
                  onClick={() => onNavigate('create_competition')}
                  className="px-5 py-2.5 rounded-xl liquid-glass-subtle text-slate-800 dark:text-white text-xs font-semibold"
                >
                  {t('createCompetition')}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {joinedCompetitions.map((comp) => (
                <button
                  key={comp.id}
                  onClick={() => {
                    onSelectCompetition(comp);
                    onNavigate('competition_details');
                  }}
                  className="text-start rounded-2xl liquid-glass hover:border-[#8CE62E]/50 p-5 space-y-3 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8CE62E] font-medium">
                    <span>{COMPETITION_TYPE_INFO[comp.type]?.label || comp.type}</span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      {comp.visibility === 'private' ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                      {comp.visibility}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white truncate">{comp.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{comp.description}</p>
                  <div className="pt-2 border-t border-slate-100 dark:border-white/12 flex items-center justify-between text-xs font-mono-tabular text-slate-400">
                    <span>{t('athletesCount', { count: comp.participantCount })}</span>
                    <span>{formatTimeRemaining(comp.endDate.toDate())}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Screen 21: Create Competition
  if (screen === 'create_competition') {
    const typeInfo = COMPETITION_TYPE_INFO[compType];

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Create Competition</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Launch a private friend challenge or open a public worldwide competition
          </p>
        </div>

        <CompeteTabs />

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim() || !description.trim()) return;
            setCreating(true);
            try {
              const startDate = new Date();
              const endDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
              const targetEx = EXERCISES_LIBRARY.find((ex) => ex.id === targetExerciseId);
              const invitedFriends = friends.filter((f) => selectedFriends.includes(f.uid));

              const newId = await createCompetition({
                creator: profile,
                title,
                description,
                visibility,
                type: compType,
                fitnessGoal,
                goalTarget: Number(goalTarget) || typeInfo.defaultGoal,
                targetExerciseId: compType === 'strength' ? targetExerciseId : '',
                targetExerciseName: compType === 'strength' ? targetEx?.name || '' : '',
                rulesSummary: typeInfo.rules,
                startDate,
                endDate,
                maxParticipants: visibility === 'private' ? 50 : 1000,
                invitedFriends: visibility === 'private' ? invitedFriends : [],
              });
              await onRefreshCompetitions();
              onSelectCompetition({
                id: newId,
                title,
                description,
                creatorId: profile.uid,
                creatorUsername: profile.username,
                visibility,
                type: compType,
                fitnessGoal,
                goalTarget,
                targetExerciseId: compType === 'strength' ? targetExerciseId : '',
                targetExerciseName: compType === 'strength' ? targetEx?.name || '' : '',
                rulesSummary: typeInfo.rules,
                status: 'active',
                startDate: { toDate: () => startDate } as Competition['startDate'],
                endDate: { toDate: () => endDate } as Competition['endDate'],
                participantCount: 1,
                maxParticipants: visibility === 'private' ? 50 : 1000,
                createdAt: { toDate: () => startDate } as Competition['createdAt'],
                updatedAt: { toDate: () => startDate } as Competition['updatedAt'],
              });
              onNavigate('competition_details');
            } finally {
              setCreating(false);
            }
          }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-7 rounded-2xl liquid-glass p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Competition Name</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Consistency Sprint"
                className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Description</label>
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the challenge goal and expectations..."
                className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Visibility</label>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#060A08] border border-slate-200 dark:border-white/12">
                  <button
                    type="button"
                    onClick={() => setVisibility('private')}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                      visibility === 'private' ? 'bg-[#8CE62E] text-[#060A08]' : 'text-slate-500'
                    }`}
                  >
                    Private (Friends)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('public')}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                      visibility === 'public' ? 'bg-[#8CE62E] text-[#060A08]' : 'text-slate-500'
                    }`}
                  >
                    Public (Worldwide)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Competition Type</label>
                <select
                  value={compType}
                  onChange={(e) => {
                    const nextType = e.target.value as CompetitionType;
                    setCompType(nextType);
                    setGoalTarget(COMPETITION_TYPE_INFO[nextType].defaultGoal);
                    if (nextType === 'weekly') setDurationDays(7);
                    if (nextType === 'monthly') setDurationDays(30);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                >
                  {Object.entries(COMPETITION_TYPE_INFO).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {compType === 'strength' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Target Exercise</label>
                <select
                  value={targetExerciseId}
                  onChange={(e) => setTargetExerciseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                >
                  {EXERCISES_LIBRARY.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {tx(ex.id, ex.name)} ({tm(ex.muscleGroup)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Target ({typeInfo.unitLabel})</label>
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm font-mono-tabular text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Duration (Days)</label>
                <select
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                >
                  <option value={7}>7 Days (Weekly)</option>
                  <option value={14}>14 Days</option>
                  <option value={30}>30 Days (Monthly)</option>
                  <option value={60}>60 Days</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-400">Goal Matchmaking</label>
                <select
                  value={fitnessGoal}
                  onChange={(e) => setFitnessGoal(e.target.value as 'all' | FitnessGoal)}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">{t('all')}</option>
                  {(Object.keys(FITNESS_GOAL_LABELS) as FitnessGoal[]).map((k) => (
                    <option key={k} value={k}>
                      {tg(k)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 rounded-xl liquid-glass-subtle text-xs text-slate-500 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-[#8CE62E] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Verified Scoring Rule
              </p>
              <p>{typeInfo.rules}</p>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            {visibility === 'private' ? (
              <div className="rounded-2xl liquid-glass p-6 space-y-4">
                <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                  Invite Friends ({selectedFriends.length} selected)
                </h2>
                {friends.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Add friends first to send private invitations, or switch to a Public competition.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-white/10 max-h-64 overflow-y-auto">
                    {friends.map((f) => {
                      const checked = selectedFriends.includes(f.uid);
                      return (
                        <label key={f.uid} className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <AvatarBadge avatarUrl={f.avatarUrl} displayName={f.displayName} size="sm" />
                            <div>
                              <p className="text-sm font-semibold text-slate-900 dark:text-white">{f.displayName}</p>
                              <p className="text-xs text-[#8CE62E] font-mono">@{f.username}</p>
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedFriends((prev) => [...prev, f.uid]);
                              } else {
                                setSelectedFriends((prev) => prev.filter((id) => id !== f.uid));
                              }
                            }}
                            className="w-4 h-4 accent-[#8CE62E]"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl liquid-glass p-6 space-y-2">
                <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                  Open Worldwide Matchmaking
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Any GymMate athlete worldwide can discover and join this competition from the Public Challenges directory.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={creating || !title.trim() || !description.trim()}
              className="w-full py-3.5 rounded-xl liquid-cta text-[#060A08] text-sm font-bold shadow-lg shadow-[#8CE62E]/25 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trophy className="w-4 h-4" />}
              Create Competition
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Screen 22: Competition Invitations
  if (screen === 'competition_invitations') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('competitionInvitationsTitle')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Private challenges sent by your friends</p>
        </div>

        <CompeteTabs />

        {competitionInvites.length === 0 ? (
          <div className="rounded-2xl liquid-glass p-10 text-center space-y-3">
            <p className="text-sm text-slate-500">No pending competition invitations right now.</p>
            <button
              onClick={() => onNavigate('public_competitions')}
              className="px-5 py-2.5 rounded-xl bg-[#8CE62E] text-[#060A08] text-xs font-bold"
            >
              {t('browsePublicChallenges')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {competitionInvites.map((inv) => (
              <div
                key={inv.id}
                className="rounded-2xl liquid-glass p-5 space-y-4"
              >
                <div>
                  <p className="text-xs text-[#8CE62E] font-medium">
                    @{inv.fromUsername} · {COMPETITION_TYPE_INFO[inv.competitionType]?.label || inv.competitionType}
                  </p>
                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mt-1">
                    {inv.competitionTitle}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    disabled={busyCompId === inv.id}
                    onClick={async () => {
                      setBusyCompId(inv.id);
                      try {
                        await respondToCompetitionInvite(inv, 'accepted', profile);
                        await onRefreshCompetitions();
                      } finally {
                        setBusyCompId(null);
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {t('accept')}
                  </button>
                  <button
                    disabled={busyCompId === inv.id}
                    onClick={async () => {
                      setBusyCompId(inv.id);
                      try {
                        await respondToCompetitionInvite(inv, 'declined', profile);
                        await onRefreshCompetitions();
                      } finally {
                        setBusyCompId(null);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl liquid-glass-subtle text-slate-400 hover:text-rose-400 text-xs font-semibold"
                  >
                    {t('decline')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Screen 24: Public Competitions
  if (screen === 'public_competitions') {
    const filtered = publicCompetitions.filter((c) => {
      const matchGoal = goalFilter === 'all' || c.fitnessGoal === 'all' || c.fitnessGoal === goalFilter;
      const matchType = typeFilter === 'all' || c.type === typeFilter;
      return matchGoal && matchType;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('publicCompetitionsTitle')}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('publicCompetitionsSubtitle')}
            </p>
          </div>
          <button
            onClick={() => onNavigate('create_competition')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {t('hostPublicChallenge')}
          </button>
        </div>

        <CompeteTabs />

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={goalFilter}
            onChange={(e) => setGoalFilter(e.target.value as 'all' | FitnessGoal)}
            className="px-3.5 py-2 rounded-xl liquid-glass text-xs font-medium text-slate-900 dark:text-white"
          >
            <option value="all">{t('all')}</option>
            {(Object.keys(FITNESS_GOAL_LABELS) as FitnessGoal[]).map((k) => (
              <option key={k} value={k}>
                {tg(k)}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | CompetitionType)}
            className="px-3.5 py-2 rounded-xl liquid-glass text-xs font-medium text-slate-900 dark:text-white"
          >
            <option value="all">{t('all')}</option>
            {Object.entries(COMPETITION_TYPE_INFO).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl liquid-glass p-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No public competitions match those filters yet.
            </p>
            <button
              onClick={() => onNavigate('create_competition')}
              className="px-5 py-2.5 rounded-xl bg-[#8CE62E] text-[#060A08] text-xs font-bold"
            >
              {t('createCompetition')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((comp) => {
              const isJoined = joinedIds.has(comp.id);
              return (
                <div
                  key={comp.id}
                  className="rounded-2xl liquid-glass p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#8CE62E] font-medium">
                      <span>{COMPETITION_TYPE_INFO[comp.type]?.label || comp.type}</span>
                      <span className="font-mono-tabular text-slate-400">{comp.participantCount} {t('joined')}</span>
                    </div>
                    <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">{comp.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{comp.description}</p>
                    <p className="text-xs text-slate-400 font-mono-tabular pt-1">
                      @{comp.creatorUsername} · {formatTimeRemaining(comp.endDate.toDate())}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-white/12">
                    <button
                      onClick={() => {
                        onSelectCompetition(comp);
                        onNavigate('competition_details');
                      }}
                      className="flex-1 py-2 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-xs font-semibold text-slate-800 dark:text-slate-100"
                    >
                      {t('details')}
                    </button>
                    {!isJoined ? (
                      <button
                        disabled={busyCompId === comp.id}
                        onClick={async () => {
                          setBusyCompId(comp.id);
                          try {
                            await joinCompetition(comp.id, profile);
                            await onRefreshCompetitions();
                          } finally {
                            setBusyCompId(null);
                          }
                        }}
                        className="px-4 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
                      >
                        {busyCompId === comp.id ? '...' : t('join')}
                      </button>
                    ) : (
                      <span className="px-3 py-2 text-xs font-semibold text-[#8CE62E]">{t('joined')}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Screen 23 & 25: Competition Details + Live Leaderboard
  if ((screen === 'competition_details' || screen === 'live_leaderboard') && selectedCompetition) {
    const typeInfo = COMPETITION_TYPE_INFO[selectedCompetition.type];
    const isJoined = participants.some((p) => p.userId === profile.uid);
    const myIndex = participants.findIndex((p) => p.userId === profile.uid);
    const myRecord = myIndex >= 0 ? participants[myIndex] : null;
    const progressPct = myRecord
      ? Math.min(100, Math.round((myRecord.score / Math.max(1, selectedCompetition.goalTarget)) * 100))
      : 0;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => onNavigate('competition_lobby')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            {t('competeLobbyTab')}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate(screen === 'live_leaderboard' ? 'competition_details' : 'live_leaderboard')}
              className="px-4 py-2 rounded-xl liquid-glass-subtle text-xs font-semibold text-slate-800 dark:text-white"
            >
              {screen === 'live_leaderboard' ? t('details') : t('liveCompetitionLeaderboard')}
            </button>
            {isJoined ? (
              selectedCompetition.creatorId !== profile.uid && (
                <button
                  disabled={busyCompId === selectedCompetition.id}
                  onClick={async () => {
                    setBusyCompId(selectedCompetition.id);
                    try {
                      await leaveCompetition(selectedCompetition.id, profile.uid);
                      await onRefreshCompetitions();
                      const next = await fetchCompetitionParticipants(selectedCompetition.id);
                      setParticipants(next);
                    } finally {
                      setBusyCompId(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs font-semibold"
                >
                  {t('leave')}
                </button>
              )
            ) : (
              <button
                disabled={busyCompId === selectedCompetition.id}
                onClick={async () => {
                  setBusyCompId(selectedCompetition.id);
                  try {
                    await joinCompetition(selectedCompetition.id, profile);
                    await onRefreshCompetitions();
                    const next = await fetchCompetitionParticipants(selectedCompetition.id);
                    setParticipants(next);
                  } finally {
                    setBusyCompId(null);
                  }
                }}
                className="px-5 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
              >
                {t('join')}
              </button>
            )}
          </div>
        </div>

        {/* Hero Banner */}
        <section className="relative rounded-3xl overflow-hidden liquid-glass p-6 sm:p-8">
          <img
            src={COMPETITION_BANNER_IMAGE}
            alt={selectedCompetition.title}
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060A08] via-[#060A08]/80 to-[#060A08]/50" />
          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#8CE62E] font-medium">
              <span>{typeInfo?.label || selectedCompetition.type}</span>
              <span>·</span>
              <span>{selectedCompetition.visibility === 'private' ? 'Private' : 'Public'}</span>
              <span>·</span>
              <span>@{selectedCompetition.creatorUsername}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold font-display text-white">{selectedCompetition.title}</h1>
            <p className="text-sm text-slate-300 max-w-2xl">{selectedCompetition.description}</p>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-mono-tabular text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#8CE62E]" />
                {selectedCompetition.startDate.toDate().toLocaleDateString()} –{' '}
                {selectedCompetition.endDate.toDate().toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-400" />
                {formatTimeRemaining(selectedCompetition.endDate.toDate())}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#8CE62E]" />
                {t('athletesCount', { count: participants.length })}
              </span>
            </div>
          </div>
        </section>

        {screen === 'competition_details' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 rounded-2xl liquid-glass p-6 space-y-4">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">{t('yourProgress')}</h2>
              {myRecord ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 font-mono-tabular">
                    <div>
                      <span className="text-xs text-slate-400 block">{t('currentRank')}</span>
                      <span className="text-2xl font-bold text-[#8CE62E]">#{myIndex + 1}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">{t('score')}</span>
                      <span className="text-2xl font-bold text-slate-900 dark:text-white">
                        {myRecord.score.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">{t('navWorkout')}</span>
                      <span className="text-2xl font-bold text-slate-900 dark:text-white">
                        {myRecord.workoutsLogged}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-mono-tabular text-slate-400">
                      <span>
                        {selectedCompetition.goalTarget.toLocaleString()} {typeInfo?.unitLabel}
                      </span>
                      <span>{progressPct}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#18251D] overflow-hidden">
                      <div className="h-full bg-[#8CE62E] transition-all" style={{ width: `${progressPct}%` }} />
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  Join this competition to automatically sync your completed workouts into the live standings.
                </p>
              )}
            </div>

            <div className="lg:col-span-6 rounded-2xl liquid-glass p-6 space-y-3">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#8CE62E]" />
                Scoring Rules &amp; Integrity
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedCompetition.rulesSummary}
              </p>
              {selectedCompetition.targetExerciseName ? (
                <p className="text-xs font-medium text-[#8CE62E]">
                  {tx(selectedCompetition.targetExerciseId || '', selectedCompetition.targetExerciseName)}
                </p>
              ) : null}
              <p className="text-xs text-slate-500">
                Anti-cheat verification: Each saved workout ID can only be scored once per competition.
              </p>
            </div>
          </section>
        )}

        {/* Live Standings Table */}
        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
              {t('liveCompetitionLeaderboard')}
            </h2>
            <span className="text-xs text-slate-400 font-mono-tabular">
              {typeInfo?.unitLabel || 'pts'}
            </span>
          </div>

          {loadingParticipants ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 text-[#8CE62E] animate-spin" />
            </div>
          ) : participants.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No participants found yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {participants.map((p, idx) => {
                const isMe = p.userId === profile.uid;
                return (
                  <div
                    key={p.userId}
                    className={`py-3.5 px-3 rounded-xl flex items-center justify-between gap-4 ${
                      isMe ? 'bg-[#8CE62E]/12 border border-[#8CE62E]/35' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-7 text-center font-mono-tabular text-sm font-bold ${
                          idx === 0
                            ? 'text-amber-400'
                            : idx === 1
                            ? 'text-slate-300'
                            : idx === 2
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <AvatarBadge avatarUrl={p.avatarUrl} displayName={p.displayName} size="sm" ring={isMe} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {p.displayName} {isMe ? '★' : ''}
                        </p>
                        <p className="text-xs text-[#8CE62E] font-mono">@{p.username}</p>
                      </div>
                    </div>

                    <div className="text-end font-mono-tabular shrink-0">
                      <p className="text-base font-bold text-slate-900 dark:text-white">
                        {p.score.toLocaleString()} {typeInfo?.unitLabel || 'pts'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p.workoutsLogged} · {formatVolume(p.totalVolume, unit)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Screen 26: Global Leaderboard
  const sortedGlobalRows = useMemo(() => {
    const friendSet = new Set([...friends.map((f) => f.uid), profile.uid]);
    let base = [...globalProfiles];
    if (leaderboardTab === 'friends') {
      const merged = new Map<string, PublicProfile>();
      base.filter((p) => friendSet.has(p.uid)).forEach((p) => merged.set(p.uid, p));
      friends.forEach((f) => merged.set(f.uid, f));
      merged.set(profile.uid, profile);
      base = Array.from(merged.values());
    }
    if (leaderboardTab === 'weekly') {
      return base.sort((a, b) => b.weeklyVolume - a.weeklyVolume || b.weeklyWorkouts - a.weeklyWorkouts);
    }
    if (leaderboardTab === 'monthly') {
      return base.sort((a, b) => b.monthlyVolume - a.monthlyVolume || b.monthlyWorkouts - a.monthlyWorkouts);
    }
    return base.sort((a, b) => b.xp - a.xp || b.totalVolume - a.totalVolume);
  }, [globalProfiles, friends, profile, leaderboardTab]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('globalLeaderboardTitle')}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t('competeHeroSubtitle')}
        </p>
      </div>

      <CompeteTabs />

      <div className="flex items-center gap-1.5 p-1 rounded-xl liquid-glass w-fit">
        {(
          [
            ['global', 'Global XP'],
            ['friends', 'Friends'],
            ['weekly', 'Weekly Volume'],
            ['monthly', 'Monthly Volume'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setLeaderboardTab(k)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              leaderboardTab === k ? 'bg-[#8CE62E] text-[#060A08]' : 'text-slate-500 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="rounded-2xl liquid-glass p-6">
        {loadingGlobal ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 text-[#8CE62E] animate-spin" />
          </div>
        ) : sortedGlobalRows.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">No athletes opted into public leaderboards yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {sortedGlobalRows.map((athlete, idx) => {
              const isMe = athlete.uid === profile.uid;
              const metricText =
                leaderboardTab === 'weekly'
                  ? `${formatVolume(athlete.weeklyVolume, unit)} · ${athlete.weeklyWorkouts} sessions`
                  : leaderboardTab === 'monthly'
                  ? `${formatVolume(athlete.monthlyVolume, unit)} · ${athlete.monthlyWorkouts} sessions`
                  : `${athlete.xp.toLocaleString()} XP · Lvl ${athlete.level}`;

              return (
                <div
                  key={athlete.uid}
                  className={`py-3.5 px-3 rounded-xl flex items-center justify-between gap-4 ${
                    isMe ? 'bg-[#8CE62E]/12 border border-[#8CE62E]/35' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-7 text-center font-mono-tabular text-sm font-bold ${
                        idx === 0
                          ? 'text-amber-400'
                          : idx === 1
                          ? 'text-slate-300'
                          : idx === 2
                          ? 'text-amber-600'
                          : 'text-slate-500'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <AvatarBadge avatarUrl={athlete.avatarUrl} displayName={athlete.displayName} size="sm" ring={isMe} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {athlete.displayName} {isMe ? '(You)' : ''}
                      </p>
                      <p className="text-xs text-[#8CE62E] font-mono">@{athlete.username}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular shrink-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{metricText}</p>
                    <p className="text-xs text-slate-500">{athlete.currentStreak}d streak</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
