import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  Star,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AVATAR_PRESETS,
  EXPERIENCE_LEVEL_LABELS,
  FITNESS_GOAL_LABELS,
  HERO_ARENA_IMAGE,
} from '../data/exercises';
import { auth, googleProvider } from '../lib/firebase';
import { completeUserOnboarding, isUsernameAvailable } from '../lib/gymmateService';
import { LanguageSelector, useI18n } from '../lib/i18n';
import type { AppScreen, ExperienceLevel, FitnessGoal, WeightUnit } from '../types/gymmate';
import { AvatarBadge, BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthOnboardingProps {
  screen: AppScreen;
  firebaseUser: User | null;
  onNavigate: (screen: AppScreen) => void;
  onOnboardingComplete: () => Promise<void>;
}

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in this Firebase project. Enable Authentication > Sign-in method > Email/Password in the Firebase Console, or continue instantly with Google.';
  }
  if (code === 'auth/email-already-in-use') return 'An account with this email already exists. Try logging in instead.';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password. Please verify your credentials.';
  }
  if (code === 'auth/weak-password') return 'Password must be at least 6 characters.';
  if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
  if (code === 'auth/popup-closed-by-user') return 'Google sign-in popup was closed before finishing.';
  if (code === 'auth/too-many-requests') return 'Too many attempts. Please wait a moment before trying again.';
  return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
}

export function AuthOnboarding({
  screen,
  firebaseUser,
  onNavigate,
  onOnboardingComplete,
}: AuthOnboardingProps) {
  const { t, tg, te } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Username & Profile setup state
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [displayName, setDisplayName] = useState(firebaseUser?.displayName || '');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('emerald');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('build_muscle');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('intermediate');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both an email address and password.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg(t('mustAcceptTerms'));
      return;
    }
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await sendEmailVerification(cred.user);
      setInfoMsg('Verification link sent to your inbox.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email address and password.');
      return;
    }
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim()) {
      setErrorMsg('Please enter your account email address.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg(`Password reset email sent to ${email.trim()}. Check your inbox.`);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!firebaseUser) return;
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      await firebaseUser.reload();
      if (auth.currentUser?.emailVerified) {
        onNavigate('username_selection');
      } else {
        setErrorMsg('Your email is not verified yet. Open the link in your inbox, then tap refresh.');
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      await sendEmailVerification(firebaseUser);
      setInfoMsg(`Verification email re-sent to ${firebaseUser.email}.`);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUsernameChange = async (raw: string) => {
    const cleaned = raw.replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24);
    setUsername(cleaned);
    setErrorMsg('');
    if (cleaned.length < 3) {
      setUsernameStatus(cleaned.length === 0 ? 'idle' : 'invalid');
      return;
    }
    setUsernameStatus('checking');
    try {
      const ok = await isUsernameAvailable(cleaned);
      setUsernameStatus(ok ? 'available' : 'taken');
    } catch {
      setUsernameStatus('idle');
    }
  };

  const handleUsernameContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (username.length < 3 || !/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
      setErrorMsg('Username must be 3–24 characters using letters, numbers, or underscores.');
      return;
    }
    setBusy(true);
    try {
      const ok = await isUsernameAvailable(username);
      if (!ok) {
        setUsernameStatus('taken');
        setErrorMsg('That username is already claimed. Choose another handle.');
        return;
      }
      if (!displayName && firebaseUser?.displayName) {
        setDisplayName(firebaseUser.displayName);
      }
      onNavigate('profile_setup');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to verify username.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!username || username.length < 3) {
      onNavigate('username_selection');
      return;
    }
    setErrorMsg('');
    setBusy(true);
    try {
      await completeUserOnboarding({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        username,
        displayName: displayName.trim() || username,
        bio,
        avatarUrl,
        fitnessGoal,
        experienceLevel,
        weightUnit,
      });
      await onOnboardingComplete();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save your profile.');
    } finally {
      setBusy(false);
    }
  };

  // Screen 1: Splash Screen
  if (screen === 'splash') {
    const showcaseCards = [
      { label: t('trackWorkoutsFeature'), icon: BarChart3 },
      { label: t('competeFeature'), icon: Trophy },
      { label: t('connectFeature'), icon: Users },
      { label: t('reachGoalsFeature'), icon: Star },
    ];

    return (
      <div className="min-h-screen relative text-slate-100 flex flex-col overflow-hidden dark">
        <div className="liquid-canvas" aria-hidden="true">
          <div className="liquid-orb -top-28 start-[15%] w-[34rem] h-[34rem] bg-[#8CE62E]/30" />
          <div className="liquid-orb liquid-orb-2 top-[22%] -end-20 w-[30rem] h-[30rem] bg-cyan-400/25" />
          <div className="liquid-orb bottom-[-4rem] start-[30%] w-[28rem] h-[28rem] bg-emerald-400/26" />
        </div>

        <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <BrandMark />
            <span className="text-xl font-extrabold font-display tracking-tight text-white">
              Gym<span className="text-[#8CE62E]">Mate</span>
            </span>
          </div>
          <nav className="hidden sm:flex items-center gap-6 text-sm font-semibold">
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="text-slate-300 hover:text-[#8CE62E] transition-colors whitespace-nowrap shrink-0"
            >
              {t('aboutLink')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="text-slate-300 hover:text-[#8CE62E] transition-colors whitespace-nowrap shrink-0"
            >
              {t('contactLink')}
            </button>
          </nav>
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <PWAInstallButton compact />
            <LanguageSelector compact />
            <button
              onClick={() => onNavigate('login')}
              className="px-4 py-2 text-sm font-semibold text-slate-200 hover:text-[#8CE62E] transition-colors whitespace-nowrap shrink-0"
            >
              {t('logIn')}
            </button>
            <button
              onClick={() => onNavigate('signup')}
              className="px-5 py-2.5 rounded-xl liquid-cta text-sm font-bold text-[#060A08] transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-[#8CE62E]/25"
            >
              {t('getStarted')}
            </button>
          </div>
        </header>

        <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-[#8CE62E] tracking-wide">
                {t('platformLabel')}
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display tracking-tight text-white leading-[1.08] [text-wrap:balance]">
                {t('appTagline')}
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                {t('splashSubtitle')}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl liquid-cta text-[#060A08] font-bold text-sm transition-colors shadow-lg shadow-[#8CE62E]/25 disabled:opacity-60 whitespace-nowrap"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {t('continueGoogle')}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('signup')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl liquid-glass-subtle hover:bg-white/14 text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap"
              >
                {t('createEmailAccount')}
              </button>
            </div>

            {errorMsg ? (
              <p className="text-sm text-rose-400 bg-rose-950/40 border border-rose-800/60 rounded-xl px-4 py-3">
                {errorMsg}
              </p>
            ) : null}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {showcaseCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="rounded-2xl liquid-glass p-3.5 flex flex-col items-center text-center gap-2"
                  >
                    <Icon className="w-5 h-5 text-[#8CE62E]" />
                    <span className="text-xs font-semibold text-slate-200 leading-tight">{card.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-white/12 liquid-glass min-h-[360px]">
            <img
              src={HERO_ARENA_IMAGE}
              alt="Modern dark gym training floor"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060A08] via-[#060A08]/45 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#8CE62E]">{t('offlineReadyBadge')}</p>
                <p className="text-lg font-bold font-display text-white">
                  {t('splashCardCaption')}
                </p>
              </div>
            </div>
          </div>
        </main>

        <footer className="relative z-10 border-t border-white/12 bg-[#060A08]/80">
          <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div className="flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span>© 2026 GymMate</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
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
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="hover:text-[#8CE62E] transition-colors"
              >
                {t('logIn')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="hover:text-[#8CE62E] transition-colors"
              >
                {t('getStarted')}
              </button>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // Screens 2–7: Auth & Onboarding Shell
  return (
    <div className="min-h-screen relative text-slate-100 grid grid-cols-1 lg:grid-cols-12 dark">
      <div className="liquid-canvas" aria-hidden="true">
        <div className="liquid-orb -top-28 start-[10%] w-[32rem] h-[32rem] bg-[#8CE62E]/28" />
        <div className="liquid-orb liquid-orb-2 top-[28%] -end-24 w-[32rem] h-[32rem] bg-sky-400/24" />
        <div className="liquid-orb bottom-[-5rem] start-[38%] w-[28rem] h-[28rem] bg-emerald-400/25" />
      </div>

      {/* Left Desktop Showcase Column */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden border-r border-white/12 bg-black/25 backdrop-blur-xl">
        <img
          src={HERO_ARENA_IMAGE}
          alt="GymMate training arena"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060A08] via-[#060A08]/65 to-[#060A08]/40" />
        <div className="relative z-10 flex flex-col justify-between p-10 w-full">
          <button
            onClick={() => onNavigate('splash')}
            className="flex items-center gap-3 w-fit text-left"
          >
            <BrandMark />
            <span className="text-xl font-extrabold font-display text-white">
              Gym<span className="text-[#8CE62E]">Mate</span>
            </span>
          </button>

          <div className="space-y-4">
            <h2 className="text-3xl font-bold font-display text-white leading-tight [text-wrap:balance]">
              Every session counts toward your next milestone.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Your workouts, personal records, friendships, health metrics, and competition scores are securely persisted and synced in real time.
            </p>
          </div>
        </div>
      </div>

      {/* Right Interactive Form Column */}
      <div className="relative z-10 lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md liquid-glass-elevated rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 lg:hidden">
              <BrandMark size="sm" />
              <span className="font-extrabold font-display text-lg text-white">
                Gym<span className="text-[#8CE62E]">Mate</span>
              </span>
            </div>
            <div className="flex items-center gap-2 ms-auto">
              <LanguageSelector compact />
              {(screen === 'signup' || screen === 'login' || screen === 'forgot_password') && (
                <button
                  type="button"
                  onClick={() => onNavigate(screen === 'forgot_password' ? 'login' : 'splash')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {t('back')}
                </button>
              )}
            </div>
          </div>

          {errorMsg ? (
            <div className="rounded-xl bg-rose-950/50 border border-rose-800/70 px-4 py-3 text-sm text-rose-300">
              {errorMsg}
            </div>
          ) : null}

          {infoMsg ? (
            <div className="rounded-xl liquid-glass-subtle border-[#8CE62E]/50 px-4 py-3 text-sm text-[#D9FF9E]">
              {infoMsg}
            </div>
          ) : null}

          {/* Screen 2: Sign Up */}
          {screen === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold font-display text-white">{t('createAccount')}</h1>
                <p className="text-sm text-slate-400 mt-1">Join the GymMate community and start tracking today.</p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">{t('emailAddress')}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-4 py-3 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E] pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-4 py-3 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    if (e.target.checked && errorMsg === t('mustAcceptTerms')) setErrorMsg('');
                  }}
                  className="mt-0.5 w-4 h-4 accent-[#8CE62E] shrink-0"
                />
                <span className="leading-relaxed">
                  {t('acceptTermsLabel')}{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('terms')}
                    className="text-[#8CE62E] hover:underline font-semibold"
                  >
                    {t('termsLink')}
                  </button>
                  {' · '}
                  <button
                    type="button"
                    onClick={() => onNavigate('privacy')}
                    className="text-[#8CE62E] hover:underline font-semibold"
                  >
                    {t('privacyLink')}
                  </button>
                </span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-xl liquid-cta text-[#060A08] font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {t('signUp')}
              </button>

              <div className="relative py-2 flex items-center">
                <div className="flex-1 border-t border-white/12" />
                <span className="px-3 text-xs text-slate-500">{t('orContinueWith')}</span>
                <div className="flex-1 border-t border-white/12" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full py-3 rounded-xl liquid-glass-subtle hover:bg-white/12 transition-colors text-white font-semibold text-sm transition-colors"
              >
                {t('continueGoogle')}
              </button>

              <p className="text-center text-xs text-slate-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setInfoMsg('');
                    onNavigate('login');
                  }}
                  className="text-[#8CE62E] hover:underline font-semibold"
                >
                  {t('logIn')}
                </button>
              </p>

              <div className="pt-2 border-t border-white/12 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
                <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#8CE62E] transition-colors">
                  {t('privacyLink')}
                </button>
                <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#8CE62E] transition-colors">
                  {t('termsLink')}
                </button>
                <button type="button" onClick={() => onNavigate('delete_account')} className="hover:text-[#8CE62E] transition-colors">
                  {t('deleteAccountLink')}
                </button>
              </div>
            </form>
          )}

          {/* Screen 3: Login */}
          {screen === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold font-display text-white">{t('welcomeBack')}</h1>
                <p className="text-sm text-slate-400 mt-1">Sign in to continue training and competing.</p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">{t('emailAddress')}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-300">{t('password')}</label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setInfoMsg('');
                      onNavigate('forgot_password');
                    }}
                    className="text-xs text-[#8CE62E] hover:underline font-medium"
                  >
                    {t('forgotPassword')}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-4 py-3 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E] pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-xl liquid-cta text-[#060A08] font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {t('signIn')}
              </button>

              <div className="relative py-2 flex items-center">
                <div className="flex-1 border-t border-white/12" />
                <span className="px-3 text-xs text-slate-500">{t('orContinueWith')}</span>
                <div className="flex-1 border-t border-white/12" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full py-3 rounded-xl liquid-glass-subtle hover:bg-white/12 transition-colors text-white font-semibold text-sm transition-colors"
              >
                {t('continueGoogle')}
              </button>

              <p className="text-center text-xs text-slate-400">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setInfoMsg('');
                    onNavigate('signup');
                  }}
                  className="text-[#8CE62E] hover:underline font-semibold"
                >
                  {t('createAccount')}
                </button>
              </p>

              <div className="pt-2 border-t border-white/12 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
                <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#8CE62E] transition-colors">
                  {t('privacyLink')}
                </button>
                <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#8CE62E] transition-colors">
                  {t('termsLink')}
                </button>
                <button type="button" onClick={() => onNavigate('delete_account')} className="hover:text-[#8CE62E] transition-colors">
                  {t('deleteAccountLink')}
                </button>
              </div>
            </form>
          )}

          {/* Screen 4: Forgot Password */}
          {screen === 'forgot_password' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#8CE62E]/15 border border-[#8CE62E]/35 flex items-center justify-center text-[#8CE62E]">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold font-display text-white">Reset Password</h1>
                <p className="text-sm text-slate-400 mt-1">
                  Enter your email address and we will send you a password recovery link.
                </p>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-xl liquid-cta text-[#060A08] font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Send Reset Link
              </button>
            </form>
          )}

          {/* Screen 5: Email Verification */}
          {screen === 'email_verification' && (
            <div className="space-y-5 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#8CE62E]/15 border border-[#8CE62E]/35 flex items-center justify-center text-[#8CE62E] mx-auto">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold font-display text-white">Check Your Email</h1>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                  We sent a verification link to <span className="text-white font-medium">{firebaseUser?.email}</span>. Verify your inbox to unlock full GymMate training and competition access.
                </p>
              </div>
              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={handleCheckVerification}
                  disabled={busy}
                  className="w-full py-3 rounded-xl liquid-cta text-[#060A08] font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  Continue
                </button>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={busy}
                  className="w-full py-3 rounded-xl liquid-glass-subtle hover:bg-white/12 transition-colors text-slate-200 font-semibold text-sm transition-colors"
                >
                  Resend Verification Email
                </button>
                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="text-xs text-slate-400 hover:text-white pt-1"
                >
                  Use a different account
                </button>
              </div>
            </div>
          )}

          {/* Screen 6: Username Selection */}
          {screen === 'username_selection' && (
            <form onSubmit={handleUsernameContinue} className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#8CE62E]">Step 1 of 2</p>
                  <h1 className="text-2xl font-bold font-display text-white mt-1">Choose Your Username</h1>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#8CE62E]/15 border border-[#8CE62E]/35 flex items-center justify-center text-[#8CE62E]">
                  <Crown className="w-5 h-5" />
                </div>
              </div>
              <p className="text-sm text-slate-400 -mt-2">
                Pick a unique handle so friends can find you and challenge you on leaderboards.
              </p>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">Username</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8CE62E] font-mono text-sm">@</span>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => void handleUsernameChange(e.target.value)}
                    placeholder="AhmedFit"
                    className="w-full pl-9 pr-10 py-3 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E] font-mono"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {usernameStatus === 'checking' && <Loader2 className="w-4 h-4 text-[#8CE62E] animate-spin" />}
                    {usernameStatus === 'available' && <CheckCircle2 className="w-4 h-4 text-[#8CE62E]" />}
                    {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                      <XCircle className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-400">
                  {usernameStatus === 'available' && <span className="text-[#8CE62E]">@{username} is available!</span>}
                  {usernameStatus === 'taken' && <span className="text-rose-400">@{username} is already taken.</span>}
                  {usernameStatus === 'invalid' && <span className="text-amber-400">Use 3–24 letters, numbers, or underscores.</span>}
                  {(usernameStatus === 'idle' || usernameStatus === 'checking') && 'Letters, numbers, and underscores only (3–24 chars).'}
                </p>
              </div>

              <button
                type="submit"
                disabled={busy || username.length < 3 || usernameStatus === 'taken'}
                className="w-full py-3 rounded-xl liquid-cta text-[#060A08] font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Screen 7: Profile Setup */}
          {screen === 'profile_setup' && (
            <form onSubmit={handleCompleteProfile} className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#8CE62E]">Step 2 of 2 · @{username}</p>
                  <h1 className="text-2xl font-bold font-display text-white mt-0.5">Set Up Your Profile</h1>
                </div>
                <AvatarBadge avatarUrl={avatarUrl} displayName={displayName || username} size="lg" ring />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Avatar Theme</label>
                <div className="grid grid-cols-6 gap-2">
                  {AVATAR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarUrl(preset.id)}
                      className={`h-10 rounded-xl bg-gradient-to-br ${preset.bg} text-xs font-bold text-white border-2 transition-all ${
                        avatarUrl === preset.id ? 'border-[#8CE62E] scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                      title={preset.label}
                    >
                      {preset.code}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Display Name</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Fit"
                  className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">{t('fitnessGoal')}</label>
                  <select
                    value={fitnessGoal}
                    onChange={(e) => setFitnessGoal(e.target.value as FitnessGoal)}
                    className="w-full px-3 py-2.5 rounded-xl liquid-glass-input text-sm text-white focus:outline-none focus:border-[#8CE62E]"
                  >
                    {(Object.keys(FITNESS_GOAL_LABELS) as FitnessGoal[]).map((k) => (
                      <option key={k} value={k}>
                        {tg(k)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">{t('experienceLevel')}</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                    className="w-full px-3 py-2.5 rounded-xl liquid-glass-input text-sm text-white focus:outline-none focus:border-[#8CE62E]"
                  >
                    {(Object.keys(EXPERIENCE_LEVEL_LABELS) as ExperienceLevel[]).map((k) => (
                      <option key={k} value={k}>
                        {te(k)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">{t('bioOptional')}</label>
                  <input
                    type="text"
                    maxLength={280}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Pushing consistency & progressive overload."
                    className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">{t('units')}</label>
                  <div className="grid grid-cols-2 p-1 liquid-glass-input rounded-xl">
                    {(['kg', 'lbs'] as WeightUnit[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setWeightUnit(u)}
                        className={`py-1.5 text-xs font-bold rounded-lg transition-colors ${
                          weightUnit === u ? 'bg-[#8CE62E] text-[#060A08]' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {u.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('username_selection')}
                  className="px-4 py-3 rounded-xl liquid-glass-subtle hover:bg-white/12 transition-colors text-slate-200 text-sm font-semibold"
                >
                  {t('back')}
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-3 rounded-xl liquid-cta text-[#060A08] font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {t('saveProfile')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
