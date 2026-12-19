import React from 'react';

export function MuscleDiagram({ highlightRegions }: { highlightRegions: string[] }) {
  const has = (region: string) => highlightRegions.includes(region);
  const activeFill = '#8CE62E';
  const inactiveFill = '#16231C';
  const stroke = '#283C30';

  return (
    <div className="grid grid-cols-2 gap-4 bg-slate-900/80 dark:bg-[#0A110D] border border-slate-800 dark:border-white/12 rounded-2xl p-4">
      <div className="flex flex-col items-center">
        <span className="text-xs font-medium text-slate-400 mb-2">Anterior (Front)</span>
        <svg viewBox="0 0 120 200" className="w-28 h-44" aria-label="Anterior muscle map">
          {/* Head & Neck */}
          <circle cx="60" cy="20" r="11" fill={inactiveFill} stroke={stroke} strokeWidth="1.5" />
          <rect x="54" y="31" width="12" height="8" rx="3" fill={inactiveFill} />
          {/* Shoulders */}
          <ellipse cx="33" cy="48" rx="10" ry="9" fill={has('shoulders') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <ellipse cx="87" cy="48" rx="10" ry="9" fill={has('shoulders') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Chest */}
          <path d="M40 42 Q60 46 60 58 Q45 62 39 54 Z" fill={has('chest') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <path d="M80 42 Q60 46 60 58 Q75 62 81 54 Z" fill={has('chest') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Biceps */}
          <rect x="24" y="57" width="11" height="24" rx="5" fill={has('biceps') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="85" y="57" width="11" height="24" rx="5" fill={has('biceps') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Forearms */}
          <rect x="21" y="83" width="9" height="24" rx="4" fill={inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="90" y="83" width="9" height="24" rx="4" fill={inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Abs */}
          <rect x="47" y="61" width="26" height="36" rx="6" fill={has('abs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <line x1="60" y1="62" x2="60" y2="96" stroke="#0F172A" strokeWidth="1.2" />
          <line x1="48" y1="72" x2="72" y2="72" stroke="#0F172A" strokeWidth="1.2" />
          <line x1="48" y1="84" x2="72" y2="84" stroke="#0F172A" strokeWidth="1.2" />
          {/* Quads / Legs */}
          <rect x="41" y="102" width="16" height="44" rx="7" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="63" y="102" width="16" height="44" rx="7" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Shins */}
          <rect x="43" y="149" width="12" height="38" rx="5" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="65" y="149" width="12" height="38" rx="5" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
        </svg>
      </div>
      <div className="flex flex-col items-center">
        <span className="text-xs font-medium text-slate-400 mb-2">Posterior (Back)</span>
        <svg viewBox="0 0 120 200" className="w-28 h-44" aria-label="Posterior muscle map">
          <circle cx="60" cy="20" r="11" fill={inactiveFill} stroke={stroke} strokeWidth="1.5" />
          {/* Upper Back & Lats */}
          <path d="M38 42 L82 42 L74 84 L46 84 Z" fill={has('back') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Rear Delts */}
          <ellipse cx="33" cy="48" rx="9" ry="8" fill={has('shoulders') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <ellipse cx="87" cy="48" rx="9" ry="8" fill={has('shoulders') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Triceps */}
          <rect x="24" y="57" width="11" height="24" rx="5" fill={has('triceps') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="85" y="57" width="11" height="24" rx="5" fill={has('triceps') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Forearms */}
          <rect x="21" y="83" width="9" height="24" rx="4" fill={inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="90" y="83" width="9" height="24" rx="4" fill={inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Glutes */}
          <rect x="42" y="87" width="17" height="18" rx="6" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="61" y="87" width="17" height="18" rx="6" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Hamstrings */}
          <rect x="42" y="108" width="15" height="38" rx="6" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="63" y="108" width="15" height="38" rx="6" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          {/* Calves */}
          <rect x="43" y="149" width="12" height="36" rx="5" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
          <rect x="65" y="149" width="12" height="36" rx="5" fill={has('legs') ? activeFill : inactiveFill} stroke={stroke} strokeWidth="1.2" />
        </svg>
      </div>
    </div>
  );
}
