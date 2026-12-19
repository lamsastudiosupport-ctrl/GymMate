import type { Timestamp } from 'firebase/firestore';

export type FitnessGoal =
  | 'build_muscle'
  | 'lose_fat'
  | 'increase_strength'
  | 'improve_endurance'
  | 'general_fitness';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced' | 'athlete';

export type WeightUnit = 'kg' | 'lbs';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Legs'
  | 'Abs'
  | 'Full Body';

export type CompetitionType =
  | 'consistency'
  | 'workouts'
  | 'strength'
  | 'volume'
  | 'weekly'
  | 'monthly';

export type CompetitionVisibility = 'public' | 'private';

export type CompetitionStatus = 'upcoming' | 'active' | 'completed';

export type NotificationType =
  | 'friend_request'
  | 'friend_accepted'
  | 'competition_invite'
  | 'competition_starting'
  | 'competition_result'
  | 'friend_workout'
  | 'achievement'
  | 'personal_record';

export interface UserAccount {
  uid: string;
  email: string;
  username: string;
  usernameLower: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  weightUnit: WeightUnit;
  defaultRestSeconds: number;
  isPublicProfile: boolean;
  shareWorkoutsDefault: boolean;
  showOnGlobalLeaderboard: boolean;
  notifyFriendRequests: boolean;
  notifyCompetitions: boolean;
  notifyAchievements: boolean;
  profileCompleted: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PublicProfile {
  uid: string;
  username: string;
  usernameLower: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  isPublic: boolean;
  showOnGlobalLeaderboard: boolean;
  totalWorkouts: number;
  totalVolume: number;
  totalDurationSeconds: number;
  currentStreak: number;
  longestStreak: number;
  xp: number;
  level: number;
  weeklyWorkouts: number;
  weeklyVolume: number;
  monthlyWorkouts: number;
  monthlyVolume: number;
  badgesCount: number;
  lastWorkoutDay: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WorkoutSetLog {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  completed: boolean;
  isPR?: boolean;
}

export interface WorkoutExerciseLog {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  notes: string;
  restSeconds: number;
  supersetGroup?: string;
  sets: WorkoutSetLog[];
}

export interface WorkoutSession {
  id: string;
  userId: string;
  routineId: string;
  title: string;
  notes: string;
  description?: string;
  dayKey: string;
  durationSeconds: number;
  totalVolume: number;
  totalSets: number;
  totalReps: number;
  exerciseCount: number;
  prsCount: number;
  xpEarned: number;
  isPublic: boolean;
  exerciseIds: string[];
  exercises: WorkoutExerciseLog[];
  createdAt: Timestamp;
}

export interface RoutineExerciseItem {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  targetSets: number;
  targetReps: number;
  restSeconds: number;
  supersetGroup?: string;
}

export interface WorkoutRoutine {
  id: string;
  userId: string;
  name: string;
  description: string;
  targetMuscles: MuscleGroup[];
  exercises: RoutineExerciseItem[];
  estimatedMinutes: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PersonalRecord {
  userId: string;
  exerciseId: string;
  exerciseName: string;
  maxWeight: number;
  bestReps: number;
  bestVolume: number;
  estimated1RM: number;
  workoutId: string;
  description?: string;
  updatedAt: Timestamp;
}

export type AppLanguage = 'en' | 'ar' | 'es' | 'fr' | 'de';

export interface ExerciseDefinition {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: string[];
  equipment: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  instructions: string[];
  tips: string;
  imageUrl: string;
  videoId?: string;
  videoUrl?: string;
  isCustom?: boolean;
  description?: string;
  highlightRegions: string[];
}

export interface FeaturedWorkoutProgram {
  id: string;
  title: string;
  subtitle: string;
  focusMuscle: MuscleGroup;
  estimatedMinutes: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  imageUrl: string;
  exercises: RoutineExerciseItem[];
}

export interface FriendRequest {
  id: string;
  fromUid: string;
  toUid: string;
  fromUsername: string;
  fromDisplayName: string;
  fromAvatarUrl: string;
  toUsername: string;
  toDisplayName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Friendship {
  id: string;
  users: string[];
  userA: string;
  userB: string;
  createdAt: Timestamp;
}

export interface ActivityPost {
  id: string;
  userId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  workoutId: string;
  workoutTitle: string;
  durationSeconds: number;
  totalVolume: number;
  totalSets: number;
  prsCount: number;
  caption: string;
  description?: string;
  visibility: 'public' | 'friends';
  likesCount: number;
  commentsCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PostComment {
  id: string;
  userId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  text: string;
  createdAt: Timestamp;
}

export interface Competition {
  id: string;
  title: string;
  description: string;
  creatorId: string;
  creatorUsername: string;
  visibility: CompetitionVisibility;
  type: CompetitionType;
  fitnessGoal: 'all' | FitnessGoal;
  goalTarget: number;
  targetExerciseId: string;
  targetExerciseName: string;
  rulesSummary: string;
  status: CompetitionStatus;
  startDate: Timestamp;
  endDate: Timestamp;
  participantCount: number;
  maxParticipants: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CompetitionParticipant {
  userId: string;
  competitionId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  score: number;
  workoutsLogged: number;
  workoutDays: string[];
  totalVolume: number;
  baselineLift: number;
  bestLift: number;
  joinedAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CompetitionInvite {
  id: string;
  competitionId: string;
  competitionTitle: string;
  competitionType: CompetitionType;
  fromUid: string;
  fromUsername: string;
  toUid: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'consistency' | 'volume' | 'social' | 'competition' | 'strength';
  xpReward: number;
  targetValue: number;
  metricKey: 'totalWorkouts' | 'currentStreak' | 'totalVolume' | 'friendsCount' | 'competitionsJoined' | 'prsCount';
}

export interface UserAchievement {
  userId: string;
  achievementId: string;
  title: string;
  description: string;
  xpReward: number;
  unlockedAt: Timestamp;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  senderUid: string;
  senderUsername: string;
  type: NotificationType;
  title: string;
  body: string;
  relatedId: string;
  read: boolean;
  createdAt: Timestamp;
}

export type HealthDataSource = 'google_fit' | 'apple_health' | 'manual';

export interface HealthMetric {
  userId: string;
  dayKey: string;
  steps: number;
  restingHeartRate: number;
  activeCalories: number;
  source: HealthDataSource;
  description?: string;
  updatedAt?: Timestamp | string;
}

export interface PendingWorkoutSync {
  localId: string;
  uid: string;
  title: string;
  notes: string;
  description?: string;
  routineId: string;
  dayKey: string;
  durationSeconds: number;
  totalVolume: number;
  totalSets: number;
  totalReps: number;
  prsCount: number;
  exercises: WorkoutExerciseLog[];
  isPublic: boolean;
  shareToFeed: boolean;
  feedCaption: string;
  queuedAt: number;
}

export type AppScreen =
  | 'splash'
  | 'signup'
  | 'login'
  | 'forgot_password'
  | 'email_verification'
  | 'username_selection'
  | 'profile_setup'
  | 'home'
  | 'active_workout'
  | 'exercise_library'
  | 'exercise_details'
  | 'machine_scanner'
  | 'create_routine'
  | 'workout_history'
  | 'workout_details'
  | 'friends_list'
  | 'user_search'
  | 'friend_requests'
  | 'public_profile'
  | 'social_feed'
  | 'competition_lobby'
  | 'create_competition'
  | 'competition_invitations'
  | 'public_competitions'
  | 'competition_details'
  | 'live_leaderboard'
  | 'global_leaderboard'
  | 'achievements'
  | 'progress_analytics'
  | 'notifications'
  | 'settings'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'delete_account';
