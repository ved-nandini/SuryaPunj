import type { KarmaPayment, KarmaSubmission, MatrimonialDetails, ModerationStatus } from '../types/models';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface SnapshotEnvelope<T> {
  value: T;
  fetchedAt: number;
}

export type PendingOutboxOperation =
  | {
      id: string;
      type: 'create_submission';
      createdAt: string;
      tempId: string;
      submission: KarmaSubmission;
      lastError?: string;
    }
  | {
      id: string;
      type: 'update_matrimonial';
      createdAt: string;
      docId: string;
      matrimonial: MatrimonialDetails;
      status?: ModerationStatus;
      adminNote?: string;
      lastError?: string;
    }
  | {
      id: string;
      type: 'moderate_submission';
      createdAt: string;
      docId: string;
      status: ModerationStatus;
      adminNote?: string;
      lastError?: string;
    }
  | {
      id: string;
      type: 'submit_payment';
      createdAt: string;
      tempId: string;
      payment: KarmaPayment;
      lastError?: string;
    };

export const LIVE_CACHE_PREFIX_V2 = 'suryapunj_live_cache_v2_';
export const LEGACY_LIVE_CACHE_PREFIX_V1 = 'suryapunj_live_cache_v1_';
export const PENDING_OUTBOX_KEY = 'suryapunj_pending_outbox_v1';

const outboxListeners = new Set<() => void>();

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore environments where localStorage is inaccessible
  }
  return null;
}

function notifyOutboxListeners(): void {
  for (const listener of outboxListeners) {
    try {
      listener();
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function subscribeOutboxChanges(listener: () => void): () => void {
  outboxListeners.add(listener);
  return () => {
    outboxListeners.delete(listener);
  };
}

export function readSnapshotEntry<T>(
  cacheKey: string,
  storage: StorageLike | null = getDefaultStorage()
): SnapshotEnvelope<T> | null {
  if (!storage) return null;
  try {
    const rawV2 = storage.getItem(`${LIVE_CACHE_PREFIX_V2}${cacheKey}`);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as SnapshotEnvelope<T>;
      if (parsed && typeof parsed.fetchedAt === 'number' && 'value' in parsed) {
        return parsed;
      }
    }
    const rawV1 = storage.getItem(`${LEGACY_LIVE_CACHE_PREFIX_V1}${cacheKey}`);
    if (rawV1) {
      return { value: JSON.parse(rawV1) as T, fetchedAt: 0 };
    }
  } catch {
    // Ignore malformed cache entries
  }
  return null;
}

export function isSnapshotFresh(
  entry: SnapshotEnvelope<unknown> | null,
  ttlMs: number,
  now = Date.now()
): boolean {
  if (!entry || entry.fetchedAt <= 0 || ttlMs <= 0) return false;
  return now - entry.fetchedAt < ttlMs;
}

export function markSnapshotsStale(
  prefixes: string[],
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage || typeof window === 'undefined') return;
  try {
    const ls = window.localStorage;
    for (let i = 0; i < ls.length; i += 1) {
      const fullKey = ls.key(i);
      if (!fullKey || !fullKey.startsWith(LIVE_CACHE_PREFIX_V2)) continue;
      const cacheKey = fullKey.slice(LIVE_CACHE_PREFIX_V2.length);
      if (!prefixes.some((p) => cacheKey.startsWith(p))) continue;
      const raw = storage.getItem(fullKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as SnapshotEnvelope<unknown>;
      if (parsed && typeof parsed.fetchedAt === 'number' && parsed.fetchedAt !== 0) {
        storage.setItem(fullKey, JSON.stringify({ ...parsed, fetchedAt: 0 }));
      }
    }
  } catch {
    // Ignore storage iteration errors
  }
}

export function writeSnapshotEntry<T>(
  cacheKey: string,
  value: T,
  now = Date.now(),
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  const storageKey = `${LIVE_CACHE_PREFIX_V2}${cacheKey}`;
  const envelope: SnapshotEnvelope<T> = { value, fetchedAt: now };
  try {
    storage.setItem(storageKey, JSON.stringify(envelope));
  } catch {
    // If base64 images exceed localStorage ~5MB quota, strip large inline data URIs so text records still persist
    if (Array.isArray(value)) {
      try {
        const compact = value.map((item) => {
          if (item && typeof item === 'object' && 'matrimonial' in item) {
            const sub = item as KarmaSubmission;
            const photo = sub.matrimonial?.photoUrl;
            if (photo && photo.startsWith('data:image/') && photo.length > 40_000 && sub.matrimonial) {
              return { ...sub, matrimonial: { ...sub.matrimonial, photoUrl: undefined } };
            }
          }
          return item;
        });
        storage.setItem(storageKey, JSON.stringify({ value: compact, fetchedAt: now }));
      } catch {
        // Ignore storage quota overflow
      }
    }
  }
}

export function getPendingOutbox(
  storage: StorageLike | null = getDefaultStorage()
): PendingOutboxOperation[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(PENDING_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PendingOutboxOperation[]) : [];
  } catch {
    return [];
  }
}

export function getPendingOutboxCount(
  storage: StorageLike | null = getDefaultStorage()
): number {
  return getPendingOutbox(storage).length;
}

function savePendingOutbox(
  items: PendingOutboxOperation[],
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(PENDING_OUTBOX_KEY, JSON.stringify(items));
    notifyOutboxListeners();
  } catch {
    // Ignore storage quota overflow
  }
}

export function enqueueOutboxItem(
  item: PendingOutboxOperation,
  storage: StorageLike | null = getDefaultStorage()
): PendingOutboxOperation[] {
  const existing = getPendingOutbox(storage);
  const next = [...existing, item];
  savePendingOutbox(next, storage);
  return next;
}

export function removeOutboxItem(
  id: string,
  storage: StorageLike | null = getDefaultStorage()
): PendingOutboxOperation[] {
  const existing = getPendingOutbox(storage);
  const next = existing.filter((op) => op.id !== id);
  savePendingOutbox(next, storage);
  return next;
}

export function updateOutboxItemError(
  id: string,
  errorMessage: string,
  storage: StorageLike | null = getDefaultStorage()
): void {
  const existing = getPendingOutbox(storage);
  const next = existing.map((op) => (op.id === id ? { ...op, lastError: errorMessage } : op));
  savePendingOutbox(next, storage);
}

export function applyOptimisticSubmissionUpsert(
  list: KarmaSubmission[],
  submission: KarmaSubmission
): KarmaSubmission[] {
  const filtered = list.filter((item) => item.id !== submission.id);
  return [submission, ...filtered];
}

export function applyOptimisticSubmissionPatch(
  list: KarmaSubmission[],
  docId: string,
  patch: Partial<KarmaSubmission>
): KarmaSubmission[] {
  return list.map((item) =>
    item.id === docId ? { ...item, ...patch, pendingSync: true } : item
  );
}

export function applyOptimisticPaymentUpsert(
  list: KarmaPayment[],
  payment: KarmaPayment
): KarmaPayment[] {
  const filtered = list.filter((item) => item.id !== payment.id);
  return [payment, ...filtered];
}
