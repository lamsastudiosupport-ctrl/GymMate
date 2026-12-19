import { GoogleAuthProvider, reauthenticateWithPopup, signInWithPopup } from 'firebase/auth';
import { collection, doc, getDocs, limit, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import type { HealthMetric } from '../types/gymmate';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { cacheHealthMetricsOffline } from './offlineDb';
import { getDayKey } from './utils';

const GOOGLE_FIT_SCOPES = [
  'https://www.googleapis.com/auth/fitness.activity.read',
  'https://www.googleapis.com/auth/fitness.heart_rate.read',
];

let cachedGoogleFitToken: string | null = null;

export function clearGoogleFitToken(): void {
  cachedGoogleFitToken = null;
}

export function hasGoogleFitSession(): boolean {
  return Boolean(cachedGoogleFitToken);
}

export async function fetchUserHealthMetrics(uid: string): Promise<HealthMetric[]> {
  const path = `users/${uid}/healthMetrics`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(60));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as HealthMetric);
    list.sort((a, b) => a.dayKey.localeCompare(b.dayKey));
    await cacheHealthMetricsOffline(uid, list);
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveHealthMetricsBatch(
  uid: string,
  entries: Array<Omit<HealthMetric, 'userId' | 'updatedAt'>>
): Promise<void> {
  if (entries.length === 0) return;
  const batch = writeBatch(db);
  for (const item of entries.slice(0, 60)) {
    const safeSteps = Math.min(200000, Math.max(0, Math.round(item.steps)));
    const safeHr = Math.min(220, Math.max(0, Math.round(item.restingHeartRate)));
    const safeCal = Math.min(25000, Math.max(0, Math.round(item.activeCalories)));
    const safeDesc = (item.description || '').trim().slice(0, 300);
    batch.set(doc(db, 'users', uid, 'healthMetrics', item.dayKey), {
      userId: uid,
      dayKey: item.dayKey,
      steps: safeSteps,
      restingHeartRate: safeHr,
      activeCalories: safeCal,
      source: item.source,
      ...(safeDesc ? { description: safeDesc } : {}),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/healthMetrics`);
  }
}

export async function authorizeGoogleFit(): Promise<string> {
  const provider = new GoogleAuthProvider();
  GOOGLE_FIT_SCOPES.forEach((scope) => provider.addScope(scope));
  provider.setCustomParameters({ prompt: 'consent' });

  const result = auth.currentUser
    ? await reauthenticateWithPopup(auth.currentUser, provider)
    : await signInWithPopup(auth, provider);

  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Google Fit permission granted, but no OAuth access token was returned.');
  }
  cachedGoogleFitToken = credential.accessToken;
  return credential.accessToken;
}

interface GoogleFitBucket {
  startTimeMillis: string;
  endTimeMillis: string;
  dataset: Array<{
    dataSourceId: string;
    point: Array<{
      value: Array<{ intVal?: number; fpVal?: number }>;
    }>;
  }>;
}

export async function syncFromGoogleFit(uid: string): Promise<{ importedDays: number; metrics: HealthMetric[] }> {
  const token = cachedGoogleFitToken || (await authorizeGoogleFit());

  const endTimeMillis = Date.now();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 13);
  startDate.setHours(0, 0, 0, 0);
  const startTimeMillis = startDate.getTime();

  const response = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      aggregateBy: [
        { dataTypeName: 'com.google.step_count.delta' },
        { dataTypeName: 'com.google.calories.expended' },
        { dataTypeName: 'com.google.heart_rate.bpm' },
      ],
      bucketByTime: { durationMillis: 86400000 },
      startTimeMillis,
      endTimeMillis,
    }),
  });

  if (!response.ok) {
    if (response.status === 401) {
      cachedGoogleFitToken = null;
      throw new Error('Google Fit session expired. Reconnect Google Fit to refresh permissions.');
    }
    if (response.status === 403) {
      throw new Error(
        'Google Fitness API returned 403 Forbidden. Enable the Fitness API in Google Cloud Console and verify Fitness scopes on the OAuth consent screen.'
      );
    }
    const text = await response.text();
    throw new Error(`Google Fit API error (${response.status}): ${text.slice(0, 160)}`);
  }

  const data = (await response.json()) as { bucket?: GoogleFitBucket[] };
  const buckets = data.bucket || [];
  const parsed: Array<Omit<HealthMetric, 'userId' | 'updatedAt'>> = [];

  for (const bucket of buckets) {
    const dayKey = getDayKey(new Date(Number(bucket.startTimeMillis)));
    let steps = 0;
    let activeCalories = 0;
    const hrSamples: number[] = [];

    for (const ds of bucket.dataset || []) {
      const id = ds.dataSourceId || '';
      for (const pt of ds.point || []) {
        const val = pt.value?.[0];
        if (!val) continue;
        if (id.includes('step_count')) {
          steps += val.intVal ?? val.fpVal ?? 0;
        } else if (id.includes('calories')) {
          activeCalories += val.fpVal ?? val.intVal ?? 0;
        } else if (id.includes('heart_rate')) {
          const bpm = val.fpVal ?? val.intVal ?? 0;
          if (bpm > 30 && bpm < 220) hrSamples.push(bpm);
        }
      }
    }

    const restingHeartRate =
      hrSamples.length > 0 ? Math.round(Math.min(...hrSamples)) : 0;

    if (steps > 0 || activeCalories > 0 || restingHeartRate > 0) {
      parsed.push({
        dayKey,
        steps: Math.round(steps),
        activeCalories: Math.round(activeCalories),
        restingHeartRate,
        source: 'google_fit',
      });
    }
  }

  await saveHealthMetricsBatch(uid, parsed);
  const updated = await fetchUserHealthMetrics(uid);
  return { importedDays: parsed.length, metrics: updated };
}

export async function importAppleHealthFile(
  uid: string,
  file: File
): Promise<{ importedDays: number; metrics: HealthMetric[] }> {
  const text = await file.text();
  const byDay = new Map<string, { steps: number; calories: number; hrValues: number[] }>();

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  const cutoffKey = getDayKey(cutoff);

  const ensureDay = (dayKey: string) => {
    let row = byDay.get(dayKey);
    if (!row) {
      row = { steps: 0, calories: 0, hrValues: [] };
      byDay.set(dayKey, row);
    }
    return row;
  };

  if (file.name.toLowerCase().endsWith('.json')) {
    const parsedJson = JSON.parse(text) as Array<{
      date?: string;
      dayKey?: string;
      steps?: number;
      restingHeartRate?: number;
      activeCalories?: number;
    }>;
    for (const item of parsedJson) {
      const key = (item.dayKey || item.date || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const row = ensureDay(key);
      row.steps += Number(item.steps || 0);
      row.calories += Number(item.activeCalories || 0);
      if (item.restingHeartRate) row.hrValues.push(Number(item.restingHeartRate));
    }
  } else {
    // Stream-friendly regex over Apple Health export.xml <Record ... /> elements
    const recordRegex = /<Record\b([^>]+)\/?>/g;
    let match: RegExpExecArray | null;
    while ((match = recordRegex.exec(text)) !== null) {
      const attrs = match[1];
      const typeMatch = /type="([^"]+)"/.exec(attrs);
      if (!typeMatch) continue;
      const recType = typeMatch[1];
      if (
        recType !== 'HKQuantityTypeIdentifierStepCount' &&
        recType !== 'HKQuantityTypeIdentifierRestingHeartRate' &&
        recType !== 'HKQuantityTypeIdentifierActiveEnergyBurned'
      ) {
        continue;
      }

      const dateMatch = /startDate="(\d{4}-\d{2}-\d{2})/.exec(attrs);
      const valMatch = /value="([0-9.]+)"/.exec(attrs);
      if (!dateMatch || !valMatch) continue;
      const dayKey = dateMatch[1];
      if (dayKey < cutoffKey) continue;
      const val = parseFloat(valMatch[1]);
      if (!Number.isFinite(val)) continue;

      const row = ensureDay(dayKey);
      if (recType === 'HKQuantityTypeIdentifierStepCount') {
        row.steps += val;
      } else if (recType === 'HKQuantityTypeIdentifierActiveEnergyBurned') {
        row.calories += val;
      } else if (recType === 'HKQuantityTypeIdentifierRestingHeartRate') {
        row.hrValues.push(val);
      }
    }
  }

  const entries: Array<Omit<HealthMetric, 'userId' | 'updatedAt'>> = [];
  for (const [dayKey, row] of byDay.entries()) {
    const avgHr =
      row.hrValues.length > 0
        ? Math.round(row.hrValues.reduce((a, b) => a + b, 0) / row.hrValues.length)
        : 0;
    entries.push({
      dayKey,
      steps: Math.round(row.steps),
      activeCalories: Math.round(row.calories),
      restingHeartRate: avgHr,
      source: 'apple_health',
    });
  }

  if (entries.length === 0) {
    throw new Error(
      'No matching steps, resting heart rate, or active calorie records found in the last 30 days of this file.'
    );
  }

  await saveHealthMetricsBatch(uid, entries);
  const updated = await fetchUserHealthMetrics(uid);
  return { importedDays: entries.length, metrics: updated };
}
