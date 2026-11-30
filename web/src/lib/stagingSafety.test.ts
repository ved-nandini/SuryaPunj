import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('Staging (/testing/) Firebase & Read-Only Safety Boundary', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  it('activates synthetic read-only mode with zero live Firebase connection when VITE_DEPLOY_TARGET=staging', async () => {
    vi.stubEnv('VITE_DEPLOY_TARGET', 'staging');
    vi.stubEnv('VITE_APP_ENV', 'staging');
    vi.stubEnv('VITE_STAGING_READ_ONLY', 'true');
    vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', 'false');
    vi.stubEnv('VITE_FIREBASE_API_KEY', '');
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', '');

    const fb = await import('./firebase');
    expect(fb.isStagingEnv).toBe(true);
    expect(fb.isStagingReadOnly).toBe(true);
    expect(fb.isSafeSyntheticStaging).toBe(true);
    expect(fb.isFirebaseConfigured).toBe(false);
    expect(fb.firebaseConfigError).toBeNull();
    expect(fb.db).toBeNull();
    expect(fb.storage).toBeNull();

    const store = await import('./storeService');
    const feed = await store.listKarmaFeed();
    expect(feed.length).toBeGreaterThan(0);

    await expect(store.updateKarmaConfig({ directoryFeeInr: 999 })).rejects.toThrow(/STAGING READ-ONLY/);
    await expect(
      store.submitKarmaPayment({
        uid: 'tester',
        userEmail: 'tester@example.com',
        userName: 'Tester',
        amount: 500,
        utrNumber: '123456789012',
        screenshotUrl: 'https://example.com/a.jpg',
      })
    ).rejects.toThrow(/STAGING READ-ONLY/);
    await expect(
      store.submitStaffAttendance({
        uid: 'tester',
        userEmail: 'tester@example.com',
        userName: 'Tester',
        userRole: 'staff',
        segmentId: 'sea',
        segmentName: 'SEA',
        designation: 'Teacher',
        attendanceType: 'check_in',
        latitude: 21.23,
        longitude: 76.22,
        accuracyMeters: 10,
        locationAddress: 'Shahpur',
        photoUrl: 'data:image/jpeg;base64,AA==',
        notes: 'Staging test check-in',
      })
    ).rejects.toThrow(/STAGING READ-ONLY/);
    await expect(store.saveRoleAssignment('x@example.com', 'admin', ['sea'])).rejects.toThrow(
      /STAGING READ-ONLY/
    );
  }, 15000);

  it('refuses remote Firebase credentials inside non-Emulator Staging mode', async () => {
    vi.stubEnv('VITE_DEPLOY_TARGET', 'staging');
    vi.stubEnv('VITE_APP_ENV', 'staging');
    vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', 'false');
    vi.stubEnv('VITE_FIREBASE_API_KEY', 'should-be-blocked');
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'gen-lang-client-0277009091');

    const fb = await import('./firebase');
    expect(fb.isFirebaseConfigured).toBe(false);
    expect(fb.firebaseConfigError).toContain('refuses live remote Firebase credentials');
    expect(fb.app).toBeNull();
  });
});
