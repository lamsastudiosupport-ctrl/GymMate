import type { WeightUnit } from '../types/gymmate';

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function displayWeight(kgValue: number, unit: WeightUnit): number {
  if (unit === 'lbs') {
    return Math.round(kgValue * 2.20462 * 10) / 10;
  }
  return Math.round(kgValue * 10) / 10;
}

export function toKg(displayValue: number, unit: WeightUnit): number {
  if (unit === 'lbs') {
    return Math.round((displayValue / 2.20462) * 100) / 100;
  }
  return Math.round(displayValue * 100) / 100;
}

export function formatVolume(kgValue: number, unit: WeightUnit = 'kg'): string {
  const converted = unit === 'lbs' ? kgValue * 2.20462 : kgValue;
  return `${Math.round(converted).toLocaleString()} ${unit}`;
}

export function estimate1RM(weightKg: number, reps: number): number {
  if (reps <= 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function getDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPrevDayKey(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getDayKey(dt);
}

export function calculateLevelFromXP(xp: number): { level: number; currentLevelXP: number; nextLevelXP: number; progressPct: number } {
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
  const currentThreshold = (level - 1) * (level - 1) * 100;
  const nextThreshold = level * level * 100;
  const span = Math.max(1, nextThreshold - currentThreshold);
  const progressPct = Math.min(100, Math.max(0, Math.round(((xp - currentThreshold) / span) * 100)));
  return {
    level,
    currentLevelXP: xp - currentThreshold,
    nextLevelXP: span,
    progressPct,
  };
}

export function formatRelativeTime(dateInput: Date | { toDate?: () => Date } | null | undefined): string {
  if (!dateInput) return 'Just now';
  const date = typeof (dateInput as { toDate?: () => Date }).toDate === 'function'
    ? (dateInput as { toDate: () => Date }).toDate()
    : dateInput instanceof Date
    ? dateInput
    : new Date();
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

export function formatTimeRemaining(endDate: Date): string {
  const diff = endDate.getTime() - Date.now();
  if (diff <= 0) return 'Ended';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hrs = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hrs}h remaining`;
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hrs}h ${mins}m remaining`;
}

export function getFriendshipDocId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}
