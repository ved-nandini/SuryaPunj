import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isFirestoreQuotaError,
  isFirestoreRecoverableReadError,
  stripUndefined,
} from '../src/lib/firestoreUtils.ts';

describe('Firestore quota error detection', () => {
  it('detects Firebase resource-exhausted error codes', () => {
    assert.equal(isFirestoreQuotaError({ code: 'resource-exhausted', message: 'Quota' }), true);
    assert.equal(
      isFirestoreQuotaError({ code: 'firestore/resource-exhausted', message: 'Quota' }),
      true
    );
  });

  it('detects AI Studio free-tier database daily read quota error message', () => {
    const err = new Error(
      "Quota limit exceeded. Retry after quota limits are reset or enable billing for this project to avoid quota checks. Cause - Quota exceeded for quota metric 'Free daily read units per project (free tier database)' and limit 'Free daily read units per project (free tier database) per day' of service 'firestore.googleapis.com' for consumer 'project_number:29303633532'."
    );
    assert.equal(isFirestoreQuotaError(err), true);
    assert.equal(isFirestoreRecoverableReadError(err), true);
  });

  it('treats unavailable as recoverable read error but not quota error', () => {
    const err = { code: 'unavailable', message: 'Service temporarily unavailable' };
    assert.equal(isFirestoreQuotaError(err), false);
    assert.equal(isFirestoreRecoverableReadError(err), true);
  });

  it('does not treat permission-denied as recoverable quota error', () => {
    const err = { code: 'permission-denied', message: 'Missing or insufficient permissions.' };
    assert.equal(isFirestoreQuotaError(err), false);
    assert.equal(isFirestoreRecoverableReadError(err), false);
  });

  it('stripUndefined removes undefined fields recursively', () => {
    const cleaned = stripUndefined({
      a: 1,
      b: undefined,
      nested: { x: 'ok', y: undefined },
    });
    assert.deepEqual(cleaned, { a: 1, nested: { x: 'ok' } });
  });
});
