import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOptimisticPaymentUpsert,
  applyOptimisticSubmissionPatch,
  applyOptimisticSubmissionUpsert,
  enqueueOutboxItem,
  getPendingOutbox,
  getPendingOutboxCount,
  isSnapshotFresh,
  readSnapshotEntry,
  removeOutboxItem,
  subscribeOutboxChanges,
  updateOutboxItemError,
  writeSnapshotEntry,
  type StorageLike,
} from '../src/lib/offlineSyncCache.ts';
import type { KarmaPayment, KarmaSubmission } from '../src/types/models.ts';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => {
      map.set(key, val);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('offlineSyncCache — persistent TTL snapshots', () => {
  it('writes and reads snapshot with fetchedAt and checks freshness', () => {
    const storage = createMemoryStorage();
    const t0 = 1_700_000_000_000;
    writeSnapshotEntry('directory:approved', [{ id: 'a1' }], t0, storage);

    const entry = readSnapshotEntry<{ id: string }[]>('directory:approved', storage);
    assert.ok(entry);
    assert.equal(entry.value[0].id, 'a1');
    assert.equal(entry.fetchedAt, t0);

    assert.equal(isSnapshotFresh(entry, 15 * 60_000, t0 + 5 * 60_000), true);
    assert.equal(isSnapshotFresh(entry, 15 * 60_000, t0 + 16 * 60_000), false);
  });

  it('reads legacy v1 snapshot as stale (fetchedAt = 0)', () => {
    const storage = createMemoryStorage();
    storage.setItem('suryapunj_live_cache_v1_feed:all', JSON.stringify([{ id: 'f1' }]));

    const entry = readSnapshotEntry<{ id: string }[]>('feed:all', storage);
    assert.ok(entry);
    assert.equal(entry.value[0].id, 'f1');
    assert.equal(entry.fetchedAt, 0);
    assert.equal(isSnapshotFresh(entry, 15 * 60_000), false);
  });
});

describe('offlineSyncCache — pending outbox and optimistic updates', () => {
  it('enqueues, updates error, notifies subscribers, and removes items', () => {
    const storage = createMemoryStorage();
    let notifications = 0;
    const unsub = subscribeOutboxChanges(() => {
      notifications++;
    });

    const sub: KarmaSubmission = {
      id: 'pending-sub-1',
      refCode: 'JSP-MAT-9999',
      formType: 'matrimonial',
      submittedByUid: 'u1',
      submittedByEmail: 'u1@example.com',
      submittedByName: 'Test User',
      status: 'pending',
      createdAt: '2026-12-08T10:00:00.000Z',
      pendingSync: true,
    };

    enqueueOutboxItem(
      {
        id: 'op-1',
        type: 'create_submission',
        createdAt: sub.createdAt,
        tempId: sub.id,
        submission: sub,
      },
      storage
    );

    assert.equal(getPendingOutboxCount(storage), 1);
    assert.equal(notifications, 1);

    updateOutboxItemError('op-1', 'Quota exceeded', storage);
    assert.equal(getPendingOutbox(storage)[0].lastError, 'Quota exceeded');

    removeOutboxItem('op-1', storage);
    assert.equal(getPendingOutboxCount(storage), 0);
    unsub();
  });

  it('applies optimistic submission upsert and patch', () => {
    const initial: KarmaSubmission[] = [
      {
        id: 's1',
        refCode: 'JSP-MAT-0001',
        formType: 'matrimonial',
        submittedByUid: 'u1',
        submittedByEmail: 'u1@example.com',
        submittedByName: 'A',
        status: 'pending',
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ];

    const added: KarmaSubmission = {
      ...initial[0],
      id: 'pending-sub-2',
      refCode: 'JSP-MAT-0002',
      pendingSync: true,
    };

    const upserted = applyOptimisticSubmissionUpsert(initial, added);
    assert.equal(upserted.length, 2);
    assert.equal(upserted[0].id, 'pending-sub-2');

    const patched = applyOptimisticSubmissionPatch(upserted, 's1', { status: 'approved' });
    const target = patched.find((x) => x.id === 's1');
    assert.equal(target?.status, 'approved');
    assert.equal(target?.pendingSync, true);
  });

  it('applies optimistic payment upsert without duplicates', () => {
    const p1: KarmaPayment = {
      id: 'pay-1',
      uid: 'u1',
      userEmail: 'u1@example.com',
      userName: 'User',
      amount: 500,
      utrNumber: '123456',
      screenshotUrl: 'https://example.com/qr.png',
      status: 'pending',
      createdAt: '2026-12-08T00:00:00.000Z',
      pendingSync: true,
    };
    const list = applyOptimisticPaymentUpsert([p1], p1);
    assert.equal(list.length, 1);
    assert.equal(list[0].pendingSync, true);
  });
});
