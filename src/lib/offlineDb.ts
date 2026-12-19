import type { HealthMetric, PendingWorkoutSync, WorkoutExerciseLog, WorkoutRoutine, WorkoutSession } from '../types/gymmate';

const DB_NAME = 'gymmate_offline_db';
const DB_VERSION = 1;

const STORE_DRAFTS = 'activeDrafts';
const STORE_SYNC_QUEUE = 'syncQueue';
const STORE_CACHE = 'appCache';

export interface PersistedDraftPayload {
  uid: string;
  title: string;
  notes: string;
  routineId: string;
  elapsedSeconds: number;
  paused: boolean;
  exercises: WorkoutExerciseLog[];
  restTimer: {
    active: boolean;
    paused: boolean;
    totalSeconds: number;
    remainingSeconds: number;
    updatedAt: number;
  };
  updatedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openOfflineDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      dbPromise = null;
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        db.createObjectStore(STORE_DRAFTS, { keyPath: 'uid' });
      }
      if (!db.objectStoreNames.contains(STORE_SYNC_QUEUE)) {
        db.createObjectStore(STORE_SYNC_QUEUE, { keyPath: 'localId' });
      }
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => {
        dbPromise = null;
      };
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open IndexedDB'));
    };
  });
  return dbPromise;
}

function makeTimestampShim(ms: number) {
  const safeMs = Number.isFinite(ms) && ms > 0 ? ms : Date.now();
  return {
    toMillis: () => safeMs,
    toDate: () => new Date(safeMs),
  };
}

export async function saveActiveWorkoutOffline(payload: PersistedDraftPayload): Promise<void> {
  try {
    const db = await openOfflineDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, 'readwrite');
      tx.objectStore(STORE_DRAFTS).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback safely to localStorage if IndexedDB is restricted
    try {
      localStorage.setItem(`gymmate_draft_${payload.uid}`, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }
}

export async function loadActiveWorkoutOffline(uid: string): Promise<PersistedDraftPayload | null> {
  try {
    const db = await openOfflineDB();
    const record = await new Promise<PersistedDraftPayload | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, 'readonly');
      const req = tx.objectStore(STORE_DRAFTS).get(uid);
      req.onsuccess = () => resolve(req.result as PersistedDraftPayload | undefined);
      req.onerror = () => reject(req.error);
    });
    if (record) return record;
  } catch {
    // Fallback to localStorage
  }
  try {
    const raw = localStorage.getItem(`gymmate_draft_${uid}`);
    return raw ? (JSON.parse(raw) as PersistedDraftPayload) : null;
  } catch {
    return null;
  }
}

export async function clearActiveWorkoutOffline(uid: string): Promise<void> {
  try {
    const db = await openOfflineDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, 'readwrite');
      tx.objectStore(STORE_DRAFTS).delete(uid);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(`gymmate_draft_${uid}`);
  } catch {
    // Ignore storage access errors
  }
}

export async function enqueueOfflineWorkout(item: PendingWorkoutSync): Promise<void> {
  const db = await openOfflineDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_SYNC_QUEUE, 'readwrite');
    tx.objectStore(STORE_SYNC_QUEUE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPendingSyncQueue(uid: string): Promise<PendingWorkoutSync[]> {
  try {
    const db = await openOfflineDB();
    const all = await new Promise<PendingWorkoutSync[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SYNC_QUEUE, 'readonly');
      const req = tx.objectStore(STORE_SYNC_QUEUE).getAll();
      req.onsuccess = () => resolve((req.result as PendingWorkoutSync[]) || []);
      req.onerror = () => reject(req.error);
    });
    return all.filter((i) => i.uid === uid).sort((a, b) => a.queuedAt - b.queuedAt);
  } catch {
    return [];
  }
}

export async function removePendingSyncItem(localId: string): Promise<void> {
  try {
    const db = await openOfflineDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SYNC_QUEUE, 'readwrite');
      tx.objectStore(STORE_SYNC_QUEUE).delete(localId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

async function putCache(key: string, value: unknown): Promise<void> {
  try {
    const db = await openOfflineDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readwrite');
      tx.objectStore(STORE_CACHE).put({ key, value, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cache failure
  }
}

async function getCache<T>(key: string): Promise<T | null> {
  try {
    const db = await openOfflineDB();
    const row = await new Promise<{ value: T } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readonly');
      const req = tx.objectStore(STORE_CACHE).get(key);
      req.onsuccess = () => resolve(req.result as { value: T } | undefined);
      req.onerror = () => reject(req.error);
    });
    return row ? row.value : null;
  } catch {
    return null;
  }
}

export async function cacheWorkoutsOffline(uid: string, workouts: WorkoutSession[]): Promise<void> {
  const serializable = workouts.map((w) => {
    const createdAtMillis =
      typeof w.createdAt?.toMillis === 'function' ? w.createdAt.toMillis() : Date.now();
    return {
      ...w,
      createdAt: null,
      createdAtMillis,
    };
  });
  await putCache(`workouts_${uid}`, serializable);
}

export async function loadCachedWorkoutsOffline(uid: string): Promise<WorkoutSession[]> {
  const cached = await getCache<Array<WorkoutSession & { createdAtMillis?: number }>>(`workouts_${uid}`);
  if (!cached) return [];
  return cached.map((w) => {
    const { createdAtMillis, ...rest } = w;
    return {
      ...rest,
      createdAt: makeTimestampShim(createdAtMillis || Date.now()) as WorkoutSession['createdAt'],
    };
  });
}

export async function cacheRoutinesOffline(uid: string, routines: WorkoutRoutine[]): Promise<void> {
  const serializable = routines.map((r) => ({
    ...r,
    createdAt: null,
    updatedAt: null,
    createdAtMillis: typeof r.createdAt?.toMillis === 'function' ? r.createdAt.toMillis() : Date.now(),
    updatedAtMillis: typeof r.updatedAt?.toMillis === 'function' ? r.updatedAt.toMillis() : Date.now(),
  }));
  await putCache(`routines_${uid}`, serializable);
}

export async function loadCachedRoutinesOffline(uid: string): Promise<WorkoutRoutine[]> {
  const cached = await getCache<
    Array<WorkoutRoutine & { createdAtMillis?: number; updatedAtMillis?: number }>
  >(`routines_${uid}`);
  if (!cached) return [];
  return cached.map((r) => {
    const { createdAtMillis, updatedAtMillis, ...rest } = r;
    return {
      ...rest,
      createdAt: makeTimestampShim(createdAtMillis || Date.now()) as WorkoutRoutine['createdAt'],
      updatedAt: makeTimestampShim(updatedAtMillis || Date.now()) as WorkoutRoutine['updatedAt'],
    };
  });
}

export async function cacheHealthMetricsOffline(uid: string, metrics: HealthMetric[]): Promise<void> {
  await putCache(`health_${uid}`, metrics);
}

export async function loadCachedHealthMetricsOffline(uid: string): Promise<HealthMetric[]> {
  return (await getCache<HealthMetric[]>(`health_${uid}`)) || [];
}
