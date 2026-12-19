import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  Flag,
  Heart,
  Loader2,
  MessageCircle,
  Search,
  Send,
  Share2,
  Trash2,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import {
  addPostComment,
  checkPostLiked,
  createActivityPost,
  deleteActivityPost,
  fetchPostComments,
  fetchPublicUserWorkouts,
  removeFriendship,
  respondToFriendRequest,
  searchUsersByUsername,
  sendFriendRequest,
  togglePostLike,
} from '../lib/gymmateService';
import { formatDuration, formatRelativeTime, formatVolume } from '../lib/utils';
import type {
  ActivityPost,
  AppScreen,
  FriendRequest,
  PostComment,
  PublicProfile,
  UserAccount,
  WorkoutSession,
} from '../types/gymmate';
import { AvatarBadge } from './BrandMark';

interface SocialSuiteProps {
  screen: AppScreen;
  account: UserAccount;
  profile: PublicProfile;
  friends: PublicProfile[];
  incomingRequests: FriendRequest[];
  outgoingRequests: FriendRequest[];
  feedPosts: ActivityPost[];
  workouts: WorkoutSession[];
  selectedPublicUser: PublicProfile | null;
  onSelectPublicUser: (user: PublicProfile) => void;
  onChallengeFriend: (user: PublicProfile) => void;
  onRefreshSocial: () => Promise<void>;
  onNavigate: (screen: AppScreen) => void;
}

export function SocialSuite({
  screen,
  account,
  profile,
  friends,
  incomingRequests,
  outgoingRequests,
  feedPosts,
  workouts,
  selectedPublicUser,
  onSelectPublicUser,
  onChallengeFriend,
  onRefreshSocial,
  onNavigate,
}: SocialSuiteProps) {
  const { t, tg, te } = useI18n();
  const unit = account.weightUnit;
  const friendUids = new Set(friends.map((f) => f.uid));
  const outgoingUids = new Set(outgoingRequests.map((r) => r.toUid));
  const incomingByUid = new Map(incomingRequests.map((r) => [r.fromUid, r]));

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<PublicProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [publicWorkouts, setPublicWorkouts] = useState<WorkoutSession[]>([]);
  const [loadingPublicWorkouts, setLoadingPublicWorkouts] = useState(false);

  const [feedFilter, setFeedFilter] = useState<'all' | 'friends'>('all');
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentsMap, setCommentsMap] = useState<Record<string, PostComment[]>>({});
  const [commentInput, setCommentInput] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareWorkoutId, setShareWorkoutId] = useState(workouts[0]?.id || '');
  const [shareCaption, setShareCaption] = useState('');
  const [postingShare, setPostingShare] = useState(false);
  const [blockedUids, setBlockedUids] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`gymmate_blocked_${profile.uid}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [moderationNotice, setModerationNotice] = useState('');
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);

  const persistBlocked = (next: string[]) => {
    setBlockedUids(next);
    try {
      localStorage.setItem(`gymmate_blocked_${profile.uid}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleBlockUser = (targetUid: string) => {
    if (targetUid === profile.uid || blockedUids.includes(targetUid)) return;
    persistBlocked([...blockedUids, targetUid]);
    setModerationNotice(t('blockedNotice'));
  };

  const handleUnblockAll = () => {
    persistBlocked([]);
    setModerationNotice('');
  };

  const handleReportPost = (post: ActivityPost) => {
    const subject = encodeURIComponent(`GymMate Moderation Report - Post ${post.id}`);
    const body = encodeURIComponent(
      `Reported Post ID: ${post.id}\nAuthor: @${post.authorUsername} (${post.userId})\nReported by: @${profile.username}\nCaption: ${post.caption}\n\nReason:\n`
    );
    const link = document.createElement('a');
    link.href = `mailto:lamsa.studio.support@gmail.com?subject=${subject}&body=${body}`;
    link.click();
    setModerationNotice(t('reportedNotice'));
  };

  useEffect(() => {
    if (screen === 'user_search' && searchResults.length === 0) {
      setSearching(true);
      searchUsersByUsername('')
        .then((res) => setSearchResults(res.filter((u) => u.uid !== profile.uid)))
        .catch(() => {})
        .finally(() => setSearching(false));
    }
  }, [screen, profile.uid, searchResults.length]);

  useEffect(() => {
    if (screen === 'public_profile' && selectedPublicUser) {
      setLoadingPublicWorkouts(true);
      fetchPublicUserWorkouts(selectedPublicUser.uid)
        .then(setPublicWorkouts)
        .catch(() => setPublicWorkouts([]))
        .finally(() => setLoadingPublicWorkouts(false));
    }
  }, [screen, selectedPublicUser]);

  useEffect(() => {
    if (screen === 'social_feed' && feedPosts.length > 0) {
      Promise.all(
        feedPosts.slice(0, 20).map(async (p) => [p.id, await checkPostLiked(p.id, profile.uid)] as const)
      )
        .then((entries) => {
          const next: Record<string, boolean> = {};
          entries.forEach(([id, liked]) => {
            next[id] = liked;
          });
          setLikedMap(next);
        })
        .catch(() => {});
    }
  }, [screen, feedPosts, profile.uid]);

  const handleRunSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSearching(true);
    try {
      const res = await searchUsersByUsername(searchTerm);
      setSearchResults(res.filter((u) => u.uid !== profile.uid));
    } finally {
      setSearching(false);
    }
  };

  const SocialTabs = () => (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {(
        [
          ['social_feed', t('activityFeedTab')],
          ['friends_list', t('friendsTab', { count: friends.length })],
          ['user_search', t('findUsersTab')],
          ['friend_requests', t('requestsTab', { count: incomingRequests.length })],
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

  // Screen 16: Friends List
  if (screen === 'friends_list') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('friendsTitle')}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('friendsSubtitle')}
            </p>
          </div>
          <button
            onClick={() => onNavigate('user_search')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            {t('addFriend')}
          </button>
        </div>

        <SocialTabs />

        {friends.length === 0 ? (
          <div className="rounded-2xl liquid-glass p-10 text-center space-y-3">
            <Users className="w-10 h-10 text-[#8CE62E] mx-auto" />
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">No friends connected yet</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Search athletes by @username to send friend requests and compare training consistency.
            </p>
            <button
              onClick={() => onNavigate('user_search')}
              className="px-5 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
            >
              {t('findAthletes')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {friends.map((friend) => (
              <div
                key={friend.uid}
                className="rounded-2xl liquid-glass p-5 flex flex-col justify-between gap-4"
              >
                <button
                  onClick={() => {
                    onSelectPublicUser(friend);
                    onNavigate('public_profile');
                  }}
                  className="flex items-center gap-3.5 text-start"
                >
                  <AvatarBadge avatarUrl={friend.avatarUrl} displayName={friend.displayName} size="md" ring />
                  <div className="min-w-0">
                    <p className="text-base font-bold font-display text-slate-900 dark:text-white truncate">
                      {friend.displayName}
                    </p>
                    <p className="text-xs text-[#8CE62E] font-mono">@{friend.username}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular mt-0.5">
                      {t('levelLabel', { level: friend.level })} · {friend.totalWorkouts} · {friend.currentStreak}d
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-white/12">
                  <button
                    onClick={() => onChallengeFriend(friend)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    {t('challenge')}
                  </button>
                  <button
                    disabled={busyId === friend.uid}
                    onClick={async () => {
                      setBusyId(friend.uid);
                      try {
                        await removeFriendship(profile.uid, friend.uid);
                        await onRefreshSocial();
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="p-2 rounded-xl liquid-glass-subtle text-slate-400 hover:text-rose-400"
                    title="Remove friend"
                  >
                    <UserMinus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Screen 17: User Search
  if (screen === 'user_search') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('findAthletesTitle')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('findAthletesSubtitle')}</p>
        </div>

        <SocialTabs />

        <form onSubmit={handleRunSearch} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="@username..."
              className="w-full ps-10 pe-4 py-3 rounded-xl liquid-glass text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#8CE62E]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-6 py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold whitespace-nowrap"
          >
            {searching ? '...' : t('search')}
          </button>
        </form>

        {searching ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 text-[#8CE62E] animate-spin" />
          </div>
        ) : searchResults.length === 0 ? (
          <div className="rounded-2xl liquid-glass p-10 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No matching public profiles found. Try another username prefix.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {searchResults.map((user) => {
              const isFriend = friendUids.has(user.uid);
              const isPendingOut = outgoingUids.has(user.uid);
              const incomingReq = incomingByUid.get(user.uid);

              return (
                <div
                  key={user.uid}
                  className="rounded-2xl liquid-glass p-5 flex items-center justify-between gap-4"
                >
                  <button
                    onClick={() => {
                      onSelectPublicUser(user);
                      onNavigate('public_profile');
                    }}
                    className="flex items-center gap-3.5 text-start min-w-0 flex-1"
                  >
                    <AvatarBadge avatarUrl={user.avatarUrl} displayName={user.displayName} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{user.displayName}</p>
                      <p className="text-xs text-[#8CE62E] font-mono">@{user.username}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {tg(user.fitnessGoal)} · {t('levelLabel', { level: user.level })}
                      </p>
                    </div>
                  </button>

                  {isFriend ? (
                    <span className="text-xs font-semibold text-[#8CE62E] whitespace-nowrap">{t('navFriends')}</span>
                  ) : isPendingOut ? (
                    <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">Requested</span>
                  ) : incomingReq ? (
                    <button
                      disabled={busyId === user.uid}
                      onClick={async () => {
                        setBusyId(user.uid);
                        try {
                          await respondToFriendRequest(incomingReq, 'accepted', profile);
                          await onRefreshSocial();
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap"
                    >
                      {t('accept')}
                    </button>
                  ) : (
                    <button
                      disabled={busyId === user.uid}
                      onClick={async () => {
                        setBusyId(user.uid);
                        try {
                          await sendFriendRequest(profile, user);
                          await onRefreshSocial();
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {t('addFriend')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Screen 18: Friend Requests
  if (screen === 'friend_requests') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('friendRequestsTitle')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('friendRequestsSubtitle')}</p>
        </div>

        <SocialTabs />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl liquid-glass p-6 space-y-4">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t('incomingRequests', { count: incomingRequests.length })}
            </h2>
            {incomingRequests.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No pending incoming friend requests.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/10">
                {incomingRequests.map((req) => (
                  <div key={req.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge avatarUrl={req.fromAvatarUrl} displayName={req.fromDisplayName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {req.fromDisplayName}
                        </p>
                        <p className="text-xs text-[#8CE62E] font-mono">@{req.fromUsername}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        disabled={busyId === req.id}
                        onClick={async () => {
                          setBusyId(req.id);
                          try {
                            await respondToFriendRequest(req, 'accepted', profile);
                            await onRefreshSocial();
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg liquid-cta text-[#060A08] text-xs font-bold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t('accept')}
                      </button>
                      <button
                        disabled={busyId === req.id}
                        onClick={async () => {
                          setBusyId(req.id);
                          try {
                            await respondToFriendRequest(req, 'declined', profile);
                            await onRefreshSocial();
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg liquid-glass-subtle text-slate-500 hover:text-rose-400 text-xs font-semibold"
                      >
                        <X className="w-3.5 h-3.5" />
                        {t('decline')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl liquid-glass p-6 space-y-4">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t('sentRequests', { count: outgoingRequests.length })}
            </h2>
            {outgoingRequests.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No outgoing requests pending.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/10">
                {outgoingRequests.map((req) => (
                  <div key={req.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{req.toDisplayName}</p>
                      <p className="text-xs text-slate-500 font-mono">@{req.toUsername}</p>
                    </div>
                    <span className="text-xs text-slate-400">Pending</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Screen 15: Public User Profile
  if (screen === 'public_profile' && selectedPublicUser) {
    const isSelf = selectedPublicUser.uid === profile.uid;
    const isFriend = friendUids.has(selectedPublicUser.uid);
    const isRequested = outgoingUids.has(selectedPublicUser.uid);

    return (
      <div className="space-y-6">
        <button
          onClick={() => onNavigate('friends_list')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          {t('backToFriends')}
        </button>

        <section className="rounded-3xl liquid-glass p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <AvatarBadge avatarUrl={selectedPublicUser.avatarUrl} displayName={selectedPublicUser.displayName} size="xl" ring />
            <div className="space-y-1">
              <p className="text-xs font-mono text-[#8CE62E] font-semibold">
                @{selectedPublicUser.username} · {t('levelLabel', { level: selectedPublicUser.level })} ·{' '}
                {selectedPublicUser.xp.toLocaleString()} XP
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
                {selectedPublicUser.displayName}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {tg(selectedPublicUser.fitnessGoal)} · {te(selectedPublicUser.experienceLevel)}
              </p>
              {selectedPublicUser.bio ? (
                <p className="text-sm text-slate-600 dark:text-slate-300 pt-1 max-w-xl">{selectedPublicUser.bio}</p>
              ) : null}
            </div>
          </div>

          {!isSelf && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isFriend ? (
                <>
                  <button
                    onClick={() => onChallengeFriend(selectedPublicUser)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
                  >
                    <Trophy className="w-4 h-4" />
                    {t('challenge')}
                  </button>
                  <button
                    onClick={async () => {
                      await removeFriendship(profile.uid, selectedPublicUser.uid);
                      await onRefreshSocial();
                    }}
                    className="px-4 py-2.5 rounded-xl liquid-glass-subtle text-slate-400 hover:text-rose-400 text-xs font-semibold"
                  >
                    {t('delete')}
                  </button>
                </>
              ) : isRequested ? (
                <span className="px-4 py-2.5 rounded-xl liquid-glass-subtle text-slate-400 text-xs font-semibold">
                  Request Sent
                </span>
              ) : (
                <button
                  onClick={async () => {
                    await sendFriendRequest(profile, selectedPublicUser);
                    await onRefreshSocial();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
                >
                  <UserPlus className="w-4 h-4" />
                  {t('addFriend')}
                </button>
              )}
            </div>
          )}
        </section>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl liquid-glass p-5">
            <p className="text-xs text-slate-400">{t('navWorkout')}</p>
            <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white mt-1">
              {selectedPublicUser.totalWorkouts}
            </p>
          </div>
          <div className="rounded-2xl liquid-glass p-5">
            <p className="text-xs text-slate-400">{t('workoutStreak')}</p>
            <p className="text-2xl font-bold font-mono-tabular text-[#8CE62E] mt-1">
              {selectedPublicUser.currentStreak}d
            </p>
          </div>
          <div className="rounded-2xl liquid-glass p-5">
            <p className="text-xs text-slate-400">{t('totalVolume')}</p>
            <p className="text-2xl font-bold font-mono-tabular text-[#8CE62E] mt-1">
              {formatVolume(selectedPublicUser.totalVolume, unit)}
            </p>
          </div>
          <div className="rounded-2xl liquid-glass p-5">
            <p className="text-xs text-slate-400">{t('achievements')}</p>
            <p className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-white mt-1">
              {selectedPublicUser.badgesCount}
            </p>
          </div>
        </section>

        <section className="rounded-2xl liquid-glass p-6 space-y-4">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">{t('publicWorkouts')}</h2>
          {loadingPublicWorkouts ? (
            <Loader2 className="w-5 h-5 text-[#8CE62E] animate-spin" />
          ) : publicWorkouts.length === 0 ? (
            <p className="text-sm text-slate-500">No public workout sessions shared yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {publicWorkouts.map((w) => (
                <div key={w.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{w.title}</p>
                    <p className="text-xs text-slate-500 font-mono-tabular">
                      {w.dayKey} · {formatDuration(w.durationSeconds)} · {t('setsLabel', { count: w.totalSets })}
                    </p>
                  </div>
                  <span className="text-sm font-bold font-mono-tabular text-[#8CE62E]">
                    {formatVolume(w.totalVolume, unit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Screen 19: Social Activity Feed
  const blockedSet = new Set(blockedUids);
  const displayedPosts = feedPosts.filter(
    (p) =>
      !blockedSet.has(p.userId) &&
      (feedFilter === 'all' || p.userId === profile.uid || friendUids.has(p.userId))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('socialFeedTitle')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('socialFeedSubtitle')}
          </p>
        </div>
        <button
          disabled={workouts.length === 0}
          onClick={() => {
            setShareWorkoutId(workouts[0]?.id || '');
            setShowShareModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Share2 className="w-4 h-4" />
          {t('shareWorkoutBtn')}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SocialTabs />
        <div className="flex items-center gap-1 p-1 rounded-xl liquid-glass">
          <button
            onClick={() => setFeedFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              feedFilter === 'all' ? 'bg-[#8CE62E] text-[#060A08]' : 'text-slate-500 hover:text-white'
            }`}
          >
            {t('allCommunity')}
          </button>
          <button
            onClick={() => setFeedFilter('friends')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              feedFilter === 'friends' ? 'bg-[#8CE62E] text-[#060A08]' : 'text-slate-500 hover:text-white'
            }`}
          >
            {t('friendsOnly')}
          </button>
        </div>
      </div>

      {(moderationNotice || blockedUids.length > 0) && (
        <div className="max-w-3xl flex flex-wrap items-center justify-between gap-3 rounded-xl liquid-glass px-4 py-2.5 text-xs text-slate-300">
          <span>{moderationNotice || ''}</span>
          <div className="flex items-center gap-3 ms-auto">
            {blockedUids.length > 0 && (
              <button
                type="button"
                onClick={handleUnblockAll}
                className="font-semibold text-[#8CE62E] hover:underline"
              >
                {t('unblockAllBtn', { count: blockedUids.length })}
              </button>
            )}
            {moderationNotice && (
              <button
                type="button"
                onClick={() => setModerationNotice('')}
                className="text-slate-400 hover:text-white"
                aria-label={t('close')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {displayedPosts.length === 0 ? (
        <div className="rounded-2xl liquid-glass p-10 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('connectWithFriendsHint')}
          </p>
        </div>
      ) : (
        <div className="space-y-4 max-w-3xl">
          {displayedPosts.map((post) => {
            const isLiked = !!likedMap[post.id];
            const isExpanded = expandedPostId === post.id;
            const comments = commentsMap[post.id] || [];

            return (
              <article
                key={post.id}
                className="rounded-2xl liquid-glass p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <AvatarBadge avatarUrl={post.authorAvatarUrl} displayName={post.authorDisplayName} size="md" />
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {post.authorDisplayName}{' '}
                        <span className="font-mono text-xs font-normal text-[#8CE62E]">@{post.authorUsername}</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatRelativeTime(post.createdAt)} · {post.visibility === 'friends' ? t('navFriends') : 'Public'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {post.userId === profile.uid ? (
                      confirmDeletePostId === post.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === post.id}
                            onClick={async () => {
                              setBusyId(post.id);
                              try {
                                await deleteActivityPost(post.id);
                                setConfirmDeletePostId(null);
                                await onRefreshSocial();
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold"
                          >
                            {t('delete')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePostId(null)}
                            className="px-2 py-1 rounded-lg liquid-glass-subtle text-slate-400 text-[11px] font-semibold"
                          >
                            {t('close')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePostId(post.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                          title={t('deletePostConfirm')}
                          aria-label={t('delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReportPost(post)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-amber-400 hover:bg-amber-950/30 transition-colors"
                          title={t('reportBtn')}
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{t('reportBtn')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBlockUser(post.userId)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                          title={t('blockUserBtn')}
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{t('blockUserBtn')}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm text-slate-700 dark:text-slate-200">{post.caption}</p>
                  {post.description ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{post.description}</p>
                  ) : null}
                  <div className="p-4 rounded-xl liquid-glass-input flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#8CE62E] font-medium">{t('todaysWorkout')}</p>
                      <p className="text-base font-bold font-display text-slate-900 dark:text-white">
                        {post.workoutTitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-5 text-xs font-mono-tabular">
                      <div>
                        <span className="text-slate-400 block">{t('duration')}</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {formatDuration(post.durationSeconds)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">{t('volume')}</span>
                        <span className="font-semibold text-[#8CE62E]">{formatVolume(post.totalVolume, unit)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">{t('sets')}</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{post.totalSets}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 pt-2 border-t border-slate-100 dark:border-white/12">
                  <button
                    onClick={async () => {
                      const next = await togglePostLike(post.id, profile.uid, isLiked);
                      setLikedMap((prev) => ({ ...prev, [post.id]: next }));
                      await onRefreshSocial();
                    }}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                      isLiked ? 'text-rose-500' : 'text-slate-500 hover:text-rose-400'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                    <span className="font-mono-tabular">{post.likesCount}</span> {t('likes')}
                  </button>

                  <button
                    onClick={async () => {
                      if (isExpanded) {
                        setExpandedPostId(null);
                      } else {
                        setExpandedPostId(post.id);
                        const list = await fetchPostComments(post.id);
                        setCommentsMap((prev) => ({ ...prev, [post.id]: list }));
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#8CE62E] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="font-mono-tabular">{post.commentsCount}</span> {t('comments')}
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100 dark:border-white/12 space-y-3">
                    {comments.length === 0 ? (
                      <p className="text-xs text-slate-500">No comments yet. Be the first to cheer them on!</p>
                    ) : (
                      <div className="space-y-2.5">
                        {comments
                          .filter((c) => !blockedSet.has(c.userId))
                          .map((c) => (
                            <div key={c.id} className="flex items-start gap-2.5 text-xs">
                              <AvatarBadge avatarUrl={c.authorAvatarUrl} displayName={c.authorDisplayName} size="xs" />
                              <div className="flex-1 liquid-glass-subtle rounded-xl px-3 py-2">
                                <span className="font-semibold text-slate-900 dark:text-white">@{c.authorUsername}</span>{' '}
                                <span className="text-slate-600 dark:text-slate-300">{c.text}</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!commentInput.trim()) return;
                        await addPostComment(post.id, profile, commentInput);
                        setCommentInput('');
                        const list = await fetchPostComments(post.id);
                        setCommentsMap((prev) => ({ ...prev, [post.id]: list }));
                        await onRefreshSocial();
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        maxLength={300}
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        placeholder="Write a comment..."
                        className="flex-1 px-3.5 py-2 rounded-xl liquid-glass-input text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Share Workout Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const w = workouts.find((item) => item.id === shareWorkoutId);
              if (!w) return;
              setPostingShare(true);
              try {
                await createActivityPost({
                  uid: profile.uid,
                  profile,
                  workoutId: w.id,
                  workoutTitle: w.title,
                  durationSeconds: w.durationSeconds,
                  totalVolume: w.totalVolume,
                  totalSets: w.totalSets,
                  prsCount: w.prsCount,
                  caption: shareCaption.trim() || `Completed ${w.title} (${w.totalSets} sets).`,
                  visibility: account.isPublicProfile ? 'public' : 'friends',
                });
                await onRefreshSocial();
                setShowShareModal(false);
                setShareCaption('');
              } finally {
                setPostingShare(false);
              }
            }}
            className="w-full max-w-md liquid-glass rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Share Completed Workout</h2>
              <button type="button" onClick={() => setShowShareModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Select Workout</label>
              <select
                value={shareWorkoutId}
                onChange={(e) => setShareWorkoutId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              >
                {workouts
                  .filter((w) => !w.id.startsWith('offline_'))
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title} ({w.dayKey})
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">Caption</label>
              <textarea
                rows={3}
                maxLength={400}
                value={shareCaption}
                onChange={(e) => setShareCaption(e.target.value)}
                placeholder="Share how the session felt..."
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={postingShare || !shareWorkoutId}
              className="w-full py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold"
            >
              {postingShare ? 'Sharing...' : 'Post to Feed'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
