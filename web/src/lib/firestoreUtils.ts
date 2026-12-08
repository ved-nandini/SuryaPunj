import type { Timestamp } from 'firebase/firestore';

/** Convert Firestore Timestamp / Date / ISO string into an ISO-8601 string. */
export function toIsoString(value: unknown, fallback?: string): string {
  if (!value) return fallback ?? new Date().toISOString();
  if (typeof value === 'string') return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof (value as { seconds?: number }).seconds === 'number') {
    return new Date((value as { seconds: number }).seconds * 1000).toISOString();
  }
  return fallback ?? new Date().toISOString();
}

/** Detect Firestore quota exhaustion / daily free-tier read limit errors. */
export function isFirestoreQuotaError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    code === 'resource-exhausted' ||
    code === 'firestore/resource-exhausted' ||
    /quota\s*(limit)?\s*exceeded/i.test(msg) ||
    /free daily read units/i.test(msg) ||
    /RESOURCE_EXHAUSTED/i.test(msg)
  );
}

/** Detect transient Firestore quota or unavailability errors where cached fallback is safe. */
export function isFirestoreRecoverableReadError(err: unknown): boolean {
  if (isFirestoreQuotaError(err)) return true;
  const code = (err as { code?: string })?.code || '';
  return code === 'unavailable' || code === 'firestore/unavailable';
}

/** Recursively omit undefined properties so Firestore rules never see stray keys. */
export function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined) continue;
    if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
      const proto = Object.getPrototypeOf(val);
      if (proto === Object.prototype || proto === null) {
        out[key] = stripUndefined(val as Record<string, unknown>);
        continue;
      }
    }
    out[key] = val;
  }
  return out;
}
