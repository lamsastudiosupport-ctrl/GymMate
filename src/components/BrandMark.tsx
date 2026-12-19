import React from 'react';
import { AVATAR_PRESETS } from '../data/exercises';

export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  return (
    <div
      className={`${dims} rounded-xl bg-gradient-to-br from-[#9DF23F] to-[#74CC1D] flex items-center justify-center shadow-lg shadow-[#8CE62E]/25 shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="w-5 h-5 text-[#060A08]" fill="none">
        <rect x="3" y="10" width="4" height="12" rx="1.5" fill="currentColor" />
        <rect x="8" y="7" width="3.5" height="18" rx="1.5" fill="currentColor" />
        <rect x="11.5" y="14" width="9" height="4" rx="1" fill="currentColor" />
        <rect x="20.5" y="7" width="3.5" height="18" rx="1.5" fill="currentColor" />
        <rect x="25" y="10" width="4" height="12" rx="1.5" fill="currentColor" />
      </svg>
    </div>
  );
}

export function AvatarBadge({
  avatarUrl,
  displayName,
  size = 'md',
  ring = false,
}: {
  avatarUrl?: string;
  displayName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
}) {
  const sizeClass =
    size === 'xs'
      ? 'w-7 h-7 text-xs'
      : size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
      ? 'w-14 h-14 text-lg'
      : size === 'xl'
      ? 'w-20 h-20 text-2xl'
      : 'w-10 h-10 text-sm';

  const ringClass = ring
    ? 'ring-2 ring-[#8CE62E] ring-offset-2 ring-offset-[#060A08]'
    : 'border border-white/15';

  const initials = (displayName || 'GM')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'GM';

  const preset = AVATAR_PRESETS.find((p) => p.id === avatarUrl);
  if (avatarUrl && avatarUrl.startsWith('http')) {
    return (
      <div className={`${sizeClass} rounded-full overflow-hidden bg-[#131E18] ${ringClass} shrink-0 flex items-center justify-center`}>
        <img
          src={avatarUrl}
          alt={displayName || 'Athlete avatar'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>
    );
  }

  const gradient = preset?.bg || 'from-[#8CE62E] to-[#4E9A0F]';
  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br ${gradient} text-white font-display font-bold flex items-center justify-center ${ringClass} shrink-0 select-none`}
    >
      {initials}
    </div>
  );
}

export function ExercisePhoto({
  src,
  alt,
  className = '',
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-gradient-to-br from-[#0F1B14] via-[#132219] to-[#08100C] flex flex-col items-center justify-center gap-1 text-[#8CE62E]/70 p-2 text-center ${className}`}
      >
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <rect x="3" y="10" width="4" height="12" rx="1.5" fill="currentColor" />
          <rect x="8" y="7" width="3.5" height="18" rx="1.5" fill="currentColor" />
          <rect x="11.5" y="14" width="9" height="4" rx="1" fill="currentColor" />
          <rect x="20.5" y="7" width="3.5" height="18" rx="1.5" fill="currentColor" />
          <rect x="25" y="10" width="4" height="12" rx="1.5" fill="currentColor" />
        </svg>
        <span className="text-[10px] font-semibold text-slate-300 line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

