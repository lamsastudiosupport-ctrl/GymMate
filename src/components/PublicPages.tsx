import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Dumbbell,
  HeartPulse,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { HERO_ARENA_IMAGE } from '../data/exercises';
import { LanguageSelector, useI18n } from '../lib/i18n';
import type { AppScreen } from '../types/gymmate';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

export const SUPPORT_EMAIL = 'lamsa.studio.support@gmail.com';

export type PublicPageType = 'about' | 'contact' | 'privacy' | 'terms' | 'delete_account';

interface PublicPagesProps {
  page: PublicPageType;
  isAuthenticated: boolean;
  defaultName?: string;
  defaultEmail?: string;
  onNavigate: (screen: AppScreen) => void;
}

export function PublicPages({
  page,
  isAuthenticated,
  defaultName = '',
  defaultEmail = '',
  onNavigate,
}: PublicPagesProps) {
  const { t } = useI18n();
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [draftPrepared, setDraftPrepared] = useState(false);

  const topicLabels: Record<string, string> = useMemo(
    () => ({
      general: t('topicGeneral'),
      bug: t('topicBug'),
      account: t('topicAccount'),
      partnership: t('topicPartnership'),
    }),
    [t]
  );

  const formattedSubject = `[GymMate] ${topicLabels[topic] || t('topicGeneral')}${name.trim() ? ` — ${name.trim()}` : ''}`;
  const formattedBody = [
    `Name: ${name.trim() || 'Not provided'}`,
    `Email: ${email.trim() || 'Not provided'}`,
    `Topic: ${topicLabels[topic] || t('topicGeneral')}`,
    '',
    message.trim(),
  ].join('\n');

  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(formattedSubject)}&body=${encodeURIComponent(formattedBody)}`;

  const copyText = async (text: string, onDone: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    onDone(true);
    window.setTimeout(() => onDone(false), 2200);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setDraftPrepared(true);
    const link = document.createElement('a');
    link.href = mailtoHref;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const pillars = [
    {
      icon: Dumbbell,
      title: t('aboutPillar1Title'),
      body: t('aboutPillar1Body'),
    },
    {
      icon: Trophy,
      title: t('aboutPillar2Title'),
      body: t('aboutPillar2Body'),
    },
    {
      icon: HeartPulse,
      title: t('aboutPillar3Title'),
      body: t('aboutPillar3Body'),
    },
  ];

  const pageContent =
    page === 'about' ? (
      <div className="space-y-10">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <p className="text-sm font-semibold text-[#8CE62E] tracking-wide">{t('aboutEyebrow')}</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white leading-[1.1] [text-wrap:balance]">
              {t('aboutTitle')}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {t('aboutSubtitle')}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl liquid-cta text-[#060A08] font-bold text-sm transition-colors shadow-lg shadow-[#8CE62E]/20"
                >
                  {t('getStarted')}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 border border-slate-200 dark:border-white/12 text-slate-900 dark:text-slate-100 font-semibold text-sm transition-colors"
              >
                <Mail className="w-4 h-4 text-[#8CE62E]" />
                {t('contactLink')}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-3xl overflow-hidden liquid-glass min-h-[260px]">
            <img src={HERO_ARENA_IMAGE} alt="GymMate training environment" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060A08] via-[#060A08]/40 to-transparent" />
            <div className="absolute bottom-5 start-5 end-5">
              <p className="text-xs font-semibold text-[#8CE62E]">{t('offlineReadyBadge')}</p>
              <p className="text-base font-bold font-display text-white mt-0.5">{t('appTagline')}</p>
            </div>
          </div>
        </section>

        {/* Mission */}
        <section className="rounded-3xl liquid-glass p-6 sm:p-8 space-y-3">
          <h2 className="text-2xl font-bold font-display text-slate-900 dark:text-white">{t('aboutMissionTitle')}</h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {t('aboutMissionBody')}
          </p>
        </section>

        {/* Core Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl liquid-glass p-6 space-y-3"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#8CE62E]/15 border border-[#8CE62E]/35 flex items-center justify-center text-[#8CE62E]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">{pillar.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{pillar.body}</p>
              </div>
            );
          })}
        </section>

        {/* Privacy & CTA */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl liquid-glass p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#8CE62E]/15 border border-[#8CE62E]/35 flex items-center justify-center text-[#8CE62E] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">{t('aboutPrivacyTitle')}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{t('aboutPrivacyBody')}</p>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl liquid-glass border-[#8CE62E]/45 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold font-display text-white">{t('aboutCtaTitle')}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{t('aboutCtaBody')}</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {!isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="px-4 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
                >
                  {t('createAccount')}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-4 py-2.5 rounded-xl liquid-glass-subtle hover:bg-white/12 transition-colors text-white text-xs font-semibold"
              >
                {t('contactLink')}
              </button>
            </div>
          </div>
        </section>
      </div>
    ) : page === 'privacy' ? (
      <article className="max-w-4xl space-y-6 rounded-3xl liquid-glass p-6 sm:p-10">
        <div className="space-y-2 border-b border-slate-200 dark:border-white/12 pb-5">
          <p className="text-xs font-semibold text-[#8CE62E] tracking-wide">Legal &amp; Data Safety</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 dark:text-white">
            {t('privacyLink')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Last updated: December 19, 2026</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">1. Data We Collect</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            GymMate collects only the information needed to provide workout tracking and social competition features:
            account email address and authentication UID (stored privately and never exposed on public profiles), unique
            username, display name, fitness goal, experience level, optional bio, workout logs, personal records,
            custom exercises, routines, friendships, competition scores, and any posts or comments you choose to share.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            2. Health &amp; Fitness Data (Google Fit / Health Connect / Apple Health)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            When you explicitly connect Google Fit or import Apple Health data, GymMate reads daily step counts,
            resting heart rate, and active calories solely to display your personal progress analytics inside the app.
            Health data is never sold, shared with advertisers, used for credit or marketing profiling, or transferred
            to third parties outside your account storage.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">3. Offline Local Storage</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            To support offline gym workouts, active workout drafts, rest timers, cached routines, and pending workouts
            are stored locally on your device using IndexedDB and localStorage until synced or cleared when you delete
            your account.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            4. Privacy Controls &amp; Data Security
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            All network communication uses HTTPS encryption. Private account data is strictly separated from public
            athlete profiles and protected by database security rules. You can toggle profile visibility, default
            workout sharing, and global leaderboard inclusion at any time from Settings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            5. Data Retention &amp; Account Deletion
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            You may permanently delete your account and associated records directly inside the app via{' '}
            <button
              type="button"
              onClick={() => onNavigate('delete_account')}
              className="text-[#8CE62E] font-semibold hover:underline"
            >
              Account Deletion
            </button>{' '}
            or by emailing{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#8CE62E] font-semibold hover:underline">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </section>
      </article>
    ) : page === 'terms' ? (
      <article className="max-w-4xl space-y-6 rounded-3xl liquid-glass p-6 sm:p-10">
        <div className="space-y-2 border-b border-slate-200 dark:border-white/12 pb-5">
          <p className="text-xs font-semibold text-[#8CE62E] tracking-wide">Terms &amp; Community Safety</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 dark:text-white">
            {t('termsLink')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Last updated: December 19, 2026</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            1. Fitness &amp; Medical Disclaimer
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            GymMate provides general workout tracking, exercise references, and fitness analytics for informational
            purposes only. It is not medical advice, diagnosis, or treatment. Always consult a qualified physician or
            healthcare provider before beginning any new exercise routine, especially if you have pre-existing health
            conditions or injuries. Stop exercising immediately if you feel pain, dizziness, or shortness of breath.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            2. User-Generated Content &amp; Zero-Tolerance Policy
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            GymMate has zero tolerance for objectionable content, harassment, hate speech, threats, impersonation,
            sexually explicit material, self-harm promotion, or spam in usernames, bios, workout notes, social posts, or
            comments. Any violation may result in immediate content removal and account suspension.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            3. Reporting &amp; Blocking Users
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            You can report objectionable posts or block abusive users directly from the Social Feed so their content is
            immediately hidden. You may also delete your own posts and comments, or escalate urgent safety concerns to{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#8CE62E] font-semibold hover:underline">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            4. Fair Competition Integrity
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Competition rankings must reflect real completed workouts. Submitting fabricated logs, exploiting bugs, or
            attempting unauthorized access to other users’ accounts or data is strictly prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">5. Eligibility &amp; Account</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            You must be at least 13 years old (or the minimum age required in your country) to create a GymMate account.
            You are responsible for keeping your login credentials secure.
          </p>
        </section>
      </article>
    ) : page === 'delete_account' ? (
      <article className="max-w-4xl space-y-6 rounded-3xl liquid-glass p-6 sm:p-10">
        <div className="space-y-2 border-b border-slate-200 dark:border-white/12 pb-5">
          <p className="text-xs font-semibold text-[#8CE62E] tracking-wide">Google Play Data Safety</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 dark:text-white">
            {t('deleteAccountLink')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            How to permanently delete your GymMate account and all associated personal data.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            Option 1: Delete Directly Inside the App (Immediate)
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <li>Sign in to your GymMate account.</li>
            <li>Open <strong>Profile &amp; Settings</strong>.</li>
            <li>Click <strong>Delete Account</strong> at the bottom of the Settings page.</li>
            <li>Type <span className="font-mono font-bold text-rose-400">DELETE</span> and confirm.</li>
          </ol>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold"
            >
              Go to Settings
            </button>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            Option 2: Request Deletion by Email
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            If you cannot sign in, email{' '}
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[GymMate] Account Deletion Request')}`}
              className="text-[#8CE62E] font-semibold hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>{' '}
            from your registered email address with the subject line <strong>[GymMate] Account Deletion Request</strong>{' '}
            and your username. Requests are processed within 7 business days.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            What Data Is Permanently Removed
          </h2>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>Authentication account, email address, and unique username claim</li>
            <li>Private account settings and public athlete profile</li>
            <li>Logged workouts, saved routines, custom exercises, and personal records</li>
            <li>Synced daily health metrics, achievements, and notifications</li>
            <li>Your social activity posts and locally cached offline IndexedDB data on this device</li>
          </ul>
        </section>
      </article>
    ) : (
      <div className="space-y-8">
        <div className="space-y-3 max-w-2xl">
          <p className="text-sm font-semibold text-[#8CE62E] tracking-wide">{t('contactEyebrow')}</p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white leading-[1.1] [text-wrap:balance]">
            {t('contactTitle')}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">{t('contactSubtitle')}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Direct Contact Details */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl liquid-glass p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#8CE62E]/15 border border-[#8CE62E]/35 flex items-center justify-center text-[#8CE62E] shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('contactEmailLabel')}</p>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="block text-sm font-bold text-slate-900 dark:text-white hover:text-[#8CE62E] break-all transition-colors"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void copyText(SUPPORT_EMAIL, setCopiedEmail)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-xs font-semibold text-slate-900 dark:text-white transition-colors"
              >
                {copiedEmail ? <Check className="w-3.5 h-3.5 text-[#8CE62E]" /> : <Copy className="w-3.5 h-3.5 text-[#8CE62E]" />}
                {copiedEmail ? t('contactCopied') : t('contactCopyEmail')}
              </button>
            </div>

            <div className="rounded-2xl liquid-glass p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#8CE62E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('contactHoursLabel')}</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{t('contactHoursValue')}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-3 border-t border-slate-100 dark:border-white/12">
                <MessageSquare className="w-5 h-5 text-[#8CE62E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('contactResponseLabel')}</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{t('contactResponseValue')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Contact Form */}
          <form
            onSubmit={handleContactSubmit}
            className="lg:col-span-7 rounded-2xl liquid-glass p-6 sm:p-8 space-y-4"
          >
            <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">{t('contactFormTitle')}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-300">
                  {t('contactNameLabel')}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#8CE62E]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-300">
                  {t('contactEmailFieldLabel')}
                </label>
                <input
                  type="email"
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-[#8CE62E]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-300">
                {t('contactTopicLabel')}
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#8CE62E]"
              >
                <option value="general">{t('topicGeneral')}</option>
                <option value="bug">{t('topicBug')}</option>
                <option value="account">{t('topicAccount')}</option>
                <option value="partnership">{t('topicPartnership')}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-300">
                {t('contactMessageLabel')}
              </label>
              <textarea
                rows={5}
                required
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#8CE62E]"
              />
            </div>

            {draftPrepared && (
              <div className="rounded-xl liquid-glass-subtle border-[#8CE62E]/45 p-4 space-y-2">
                <p className="text-sm font-bold text-[#8CE62E]">{t('contactPreparedTitle')}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{t('contactPreparedBody')}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={!message.trim()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {t('contactSendBtn')}
              </button>
              <button
                type="button"
                disabled={!message.trim()}
                onClick={() => void copyText(`${formattedSubject}\n\n${formattedBody}`, setCopiedMsg)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-slate-900 dark:text-white text-sm font-semibold disabled:opacity-50 transition-colors"
              >
                {copiedMsg ? <Check className="w-4 h-4 text-[#8CE62E]" /> : <Copy className="w-4 h-4 text-[#8CE62E]" />}
                {copiedMsg ? t('contactCopied') : t('contactCopyMsgBtn')}
              </button>
            </div>
          </form>
        </div>
      </div>
    );

  // Authenticated view renders inside the main app shell
  if (isAuthenticated) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            {t('backToHome')}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['about', t('aboutLink')],
                ['contact', t('contactLink')],
                ['privacy', t('privacyLink')],
                ['terms', t('termsLink')],
                ['delete_account', t('deleteAccountLink')],
              ] as Array<[PublicPageType, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  page === key
                    ? 'bg-[#8CE62E] text-[#060A08]'
                    : 'liquid-glass text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {pageContent}
      </div>
    );
  }

  // Public unauthenticated shell matching the landing page
  return (
    <div className="min-h-screen relative text-slate-100 flex flex-col overflow-hidden dark">
      <div className="liquid-canvas" aria-hidden="true">
        <div className="liquid-orb -top-28 start-[18%] w-[32rem] h-[32rem] bg-[#8CE62E]/26" />
        <div className="liquid-orb liquid-orb-2 top-[25%] -end-24 w-[30rem] h-[30rem] bg-cyan-400/22" />
        <div className="liquid-orb bottom-[-4rem] start-[32%] w-[28rem] h-[28rem] bg-emerald-400/24" />
      </div>

      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('splash')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0"
        >
          <BrandMark />
          <span className="text-xl font-extrabold font-display tracking-tight text-white">
            Gym<span className="text-[#8CE62E]">Mate</span>
          </span>
        </button>

        <nav className="hidden sm:flex items-center gap-6 text-sm font-semibold">
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className={`whitespace-nowrap transition-colors ${
              page === 'about' ? 'text-[#8CE62E]' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t('aboutLink')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className={`whitespace-nowrap transition-colors ${
              page === 'contact' ? 'text-[#8CE62E]' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t('contactLink')}
          </button>
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <PWAInstallButton compact />
          <LanguageSelector compact />
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-3.5 py-2 text-sm font-semibold text-slate-200 hover:text-[#8CE62E] transition-colors whitespace-nowrap shrink-0"
          >
            {t('logIn')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="px-4 py-2.5 rounded-xl liquid-cta text-sm font-bold text-[#060A08] transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-[#8CE62E]/25"
          >
            {t('getStarted')}
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 py-8 lg:py-12">{pageContent}</main>

      <footer className="relative z-10 border-t border-white/12 bg-[#060A08]/80">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span>© 2026 GymMate</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
            <button type="button" onClick={() => onNavigate('splash')} className="hover:text-[#8CE62E] transition-colors">
              {t('navHome')}
            </button>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#8CE62E] transition-colors">
              {t('aboutLink')}
            </button>
            <button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#8CE62E] transition-colors">
              {t('contactLink')}
            </button>
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#8CE62E] transition-colors">
              {t('privacyLink')}
            </button>
            <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#8CE62E] transition-colors">
              {t('termsLink')}
            </button>
            <button type="button" onClick={() => onNavigate('delete_account')} className="hover:text-[#8CE62E] transition-colors">
              {t('deleteAccountLink')}
            </button>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-[#8CE62E] transition-colors">
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
