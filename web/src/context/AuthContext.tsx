import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, db, googleProvider, isFirebaseConfigured, isMasterAdminEmail } from '../lib/firebase';
import { isFirestoreRecoverableReadError, stripUndefined, toIsoString } from '../lib/firestoreUtils';
import type { AdminRoleAssignment, UserProfile, UserRole } from '../types/models';

export interface OnboardingPayload {
  displayName: string;
  phone: string;
  state: string;
  district: string;
  city: string;
  fullAddress: string;
  interestedSegment: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isPreviewMode: boolean;
  firestoreQuotaLimited: boolean;
  loginModalOpen: boolean;
  openLoginModal: (onSuccess?: () => void) => void;
  closeLoginModal: () => void;
  signInWithGoogle: () => Promise<UserProfile | null>;
  signInPreviewEmail: (email: string, displayName?: string) => void;
  completeUserOnboarding: (payload: OnboardingPayload) => Promise<UserProfile>;
  refreshUserProfile: (force?: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  needsOnboarding: boolean;
  realIsMasterAdmin: boolean;
  effectiveRole: UserRole;
  viewAsRole: UserRole | null;
  setViewAsRole: (role: UserRole | null) => void;
  isMasterAdmin: boolean;
  isKarmaAdmin: boolean;
  isStaffOrAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_USER_KEY = 'suryapunj_demo_user';
const LOCAL_USERS_KEY = 'suryapunj_users';
const LOCAL_ROLE_ASSIGNMENTS_KEY = 'suryapunj_role_assignments';
const CACHED_AUTH_PROFILES_KEY = 'suryapunj_cached_auth_profiles_v1';

interface ProfileResolutionResult {
  profile: UserProfile;
  fromQuotaFallback: boolean;
}

const inFlightProfileResolutions = new Map<string, Promise<ProfileResolutionResult>>();
const lastProfileSyncByUid = new Map<string, number>();
const PROFILE_SYNC_COOLDOWN_MS = 15_000;

function readCachedAuthProfile(uid: string, email: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(CACHED_AUTH_PROFILES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, UserProfile>;
    const cached = map[uid];
    if (!cached || cached.uid !== uid) return null;
    if (email && cached.email && cached.email.toLowerCase() !== email.toLowerCase()) return null;
    return cached;
  } catch {
    return null;
  }
}

function writeCachedAuthProfile(profile: UserProfile): void {
  try {
    const raw = localStorage.getItem(CACHED_AUTH_PROFILES_KEY);
    const map: Record<string, UserProfile> = raw ? JSON.parse(raw) : {};
    map[profile.uid] = profile;
    localStorage.setItem(CACHED_AUTH_PROFILES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function getValidFbPhotoUrl(fbUser: User): string | undefined {
  return fbUser.photoURL && /^https?:\/\//i.test(fbUser.photoURL) && fbUser.photoURL.length <= 1000
    ? fbUser.photoURL
    : undefined;
}

function buildQuotaFallbackProfile(fbUser: User): UserProfile {
  const email = (fbUser.email || '').trim().toLowerCase();
  const isMaster = isMasterAdminEmail(email);
  const cached = readCachedAuthProfile(fbUser.uid, email);
  if (cached) {
    return {
      ...cached,
      role: isMaster ? 'master_admin' : cached.role,
      assignedSegments: isMaster ? ['all'] : cached.assignedSegments,
      onboardingCompleted: true,
    };
  }
  const fallbackName = (fbUser.displayName || email.split('@')[0] || 'सूर्य पुंज सदस्य').slice(0, 100);
  return {
    uid: fbUser.uid,
    email,
    displayName: fallbackName,
    photoURL: getValidFbPhotoUrl(fbUser),
    role: isMaster ? 'master_admin' : 'user',
    assignedSegments: isMaster ? ['all'] : [],
    karmaDirectoryPaid: false,
    language: 'hi',
    createdAt: new Date().toISOString(),
    onboardingCompleted: true,
  };
}

export function getStaffAdminLandingRoute(user: UserProfile | null): string {
  if (!user) return '/';
  const segments = user.assignedSegments || [];
  if (user.role === 'master_admin' || segments.includes('all') || segments.includes('karma')) {
    return '/karma/feed';
  }
  const firstSegment = segments.find((s) => Boolean(s && s.trim()));
  if (firstSegment) {
    return `/segment/${firstSegment}`;
  }
  return '/karma/feed';
}

export function isUserOnboardingRequired(user: UserProfile | null): boolean {
  if (!user) return false;
  if (user.role !== 'user' || isMasterAdminEmail(user.email)) return false;
  return !(
    user.onboardingCompleted &&
    user.phone?.trim() &&
    user.state?.trim() &&
    user.district?.trim() &&
    user.city?.trim() &&
    user.fullAddress?.trim()
  );
}

function mapRawUserDoc(raw: Record<string, unknown>, fbUid: string, fallbackEmail: string, fallbackName: string): UserProfile {
  return {
    uid: String(raw.uid || fbUid),
    email: String(raw.email || fallbackEmail),
    displayName: String(raw.displayName || fallbackName || 'सूर्य पुंज सदस्य'),
    photoURL: typeof raw.photoURL === 'string' ? raw.photoURL : undefined,
    role: (raw.role as UserRole) || 'user',
    assignedSegments: Array.isArray(raw.assignedSegments) ? (raw.assignedSegments as string[]) : [],
    segmentRoles: (raw.segmentRoles as Record<string, string>) || undefined,
    staffPermissions: Array.isArray(raw.staffPermissions) ? (raw.staffPermissions as string[]) : undefined,
    karmaDirectoryPaid: Boolean(raw.karmaDirectoryPaid),
    language: raw.language === 'en' ? 'en' : 'hi',
    createdAt: toIsoString(raw.createdAt),
    phone: typeof raw.phone === 'string' ? raw.phone : undefined,
    state: typeof raw.state === 'string' ? raw.state : undefined,
    district: typeof raw.district === 'string' ? raw.district : undefined,
    city: typeof raw.city === 'string' ? raw.city : undefined,
    fullAddress: typeof raw.fullAddress === 'string' ? raw.fullAddress : undefined,
    interestedSegment: typeof raw.interestedSegment === 'string' ? raw.interestedSegment : undefined,
    onboardingCompleted: Boolean(raw.onboardingCompleted),
  };
}

async function safeFetchRoleAssignment(email: string): Promise<{
  found: boolean;
  role: UserRole;
  assignedSegments: string[];
  segmentRoles?: Record<string, string>;
  staffPermissions?: string[];
}> {
  if (!email) {
    return { found: false, role: 'user', assignedSegments: [] };
  }
  try {
    const roleSnap = await getDoc(doc(db!, 'roleAssignments', email));
    if (roleSnap.exists()) {
      const ra = roleSnap.data() as AdminRoleAssignment & {
        segmentRoles?: Record<string, string>;
        staffPermissions?: string[];
      };
      return {
        found: true,
        role: ra.role || 'user',
        assignedSegments: Array.isArray(ra.assignedSegments) ? ra.assignedSegments : [],
        segmentRoles: ra.segmentRoles,
        staffPermissions: ra.staffPermissions,
      };
    }
  } catch {
    // Gracefully fall back to default user role if roleAssignments doc is unreadable
  }
  return { found: false, role: 'user', assignedSegments: [] };
}

function formatFirestoreAuthError(stage: string, err: unknown): Error {
  const code = (err as { code?: string })?.code || '';
  const rawMsg = err instanceof Error ? err.message : String(err);
  if (code === 'permission-denied' || /insufficient permissions/i.test(rawMsg)) {
    return new Error(
      `Firebase permission error (${stage}). Ensure Firestore Rules are published and App Check is configured or unenforced for Cloud Firestore.`
    );
  }
  return err instanceof Error ? err : new Error(rawMsg);
}

async function resolveUserProfileInternal(fbUser: User): Promise<ProfileResolutionResult> {
  const email = (fbUser.email || '').trim().toLowerCase();
  const userRef = doc(db!, 'users', fbUser.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    if (isFirestoreRecoverableReadError(err)) {
      return { profile: buildQuotaFallbackProfile(fbUser), fromQuotaFallback: true };
    }
    throw formatFirestoreAuthError(`users/${fbUser.uid} read`, err);
  }

  const isMaster = isMasterAdminEmail(email);

  if (snap.exists()) {
    const existing = mapRawUserDoc(
      snap.data() as Record<string, unknown>,
      fbUser.uid,
      email,
      fbUser.displayName || 'सूर्य पुंज सदस्य'
    );

    if (isMaster && (existing.role !== 'master_admin' || !existing.assignedSegments.includes('all'))) {
      try {
        await updateDoc(userRef, {
          role: 'master_admin',
          assignedSegments: ['all'],
        });
      } catch {
        // Keep local Master Admin elevation even if update is retried later
      }
      const elevated: UserProfile = {
        ...existing,
        role: 'master_admin',
        assignedSegments: ['all'],
      };
      writeCachedAuthProfile(elevated);
      lastProfileSyncByUid.set(fbUser.uid, Date.now());
      return { profile: elevated, fromQuotaFallback: false };
    }

    if (!isMaster && email) {
      const resolved = await safeFetchRoleAssignment(email);
      if (
        resolved.found &&
        (existing.role !== resolved.role ||
          JSON.stringify(existing.assignedSegments) !== JSON.stringify(resolved.assignedSegments))
      ) {
        try {
          await updateDoc(
            userRef,
            stripUndefined({
              role: resolved.role,
              assignedSegments: resolved.assignedSegments,
              segmentRoles: resolved.segmentRoles,
              staffPermissions: resolved.staffPermissions,
            })
          );
        } catch {
          // Ignore sync failure if rules prevent self-update without matching assignment
        }
        const synced: UserProfile = {
          ...existing,
          role: resolved.role,
          assignedSegments: resolved.assignedSegments,
          segmentRoles: resolved.segmentRoles ?? existing.segmentRoles,
          staffPermissions: resolved.staffPermissions ?? existing.staffPermissions,
        };
        writeCachedAuthProfile(synced);
        lastProfileSyncByUid.set(fbUser.uid, Date.now());
        return { profile: synced, fromQuotaFallback: false };
      }
    }

    writeCachedAuthProfile(existing);
    lastProfileSyncByUid.set(fbUser.uid, Date.now());
    return { profile: existing, fromQuotaFallback: false };
  }

  let assignedRole: UserRole = 'user';
  let assignedSegments: string[] = [];
  let segmentRoles: Record<string, string> | undefined;
  let staffPermissions: string[] | undefined;

  if (isMaster) {
    assignedRole = 'master_admin';
    assignedSegments = ['all'];
  } else if (email) {
    const resolved = await safeFetchRoleAssignment(email);
    assignedRole = resolved.role;
    assignedSegments = resolved.assignedSegments;
    segmentRoles = resolved.segmentRoles;
    staffPermissions = resolved.staffPermissions;
  }

  const validPhotoUrl = getValidFbPhotoUrl(fbUser);

  const fallbackName = (fbUser.displayName || email.split('@')[0] || 'सूर्य पुंज सदस्य').slice(0, 100);

  const createdPayload = stripUndefined({
    uid: fbUser.uid,
    email,
    displayName: fallbackName,
    photoURL: validPhotoUrl,
    role: assignedRole,
    assignedSegments,
    segmentRoles,
    staffPermissions,
    karmaDirectoryPaid: false,
    language: 'hi',
    createdAt: serverTimestamp(),
  });

  try {
    await setDoc(userRef, createdPayload);
  } catch (err) {
    if (isFirestoreRecoverableReadError(err)) {
      return { profile: buildQuotaFallbackProfile(fbUser), fromQuotaFallback: true };
    }
    throw formatFirestoreAuthError(`users/${fbUser.uid} create`, err);
  }

  const createdProfile: UserProfile = {
    uid: fbUser.uid,
    email,
    displayName: fallbackName,
    photoURL: validPhotoUrl,
    role: assignedRole,
    assignedSegments,
    segmentRoles,
    staffPermissions,
    karmaDirectoryPaid: false,
    language: 'hi',
    createdAt: new Date().toISOString(),
  };
  writeCachedAuthProfile(createdProfile);
  lastProfileSyncByUid.set(fbUser.uid, Date.now());
  return { profile: createdProfile, fromQuotaFallback: false };
}

function resolveUserProfileFromFirebase(fbUser: User): Promise<ProfileResolutionResult> {
  const existingPromise = inFlightProfileResolutions.get(fbUser.uid);
  if (existingPromise) return existingPromise;

  const promise = resolveUserProfileInternal(fbUser).finally(() => {
    inFlightProfileResolutions.delete(fbUser.uid);
  });
  inFlightProfileResolutions.set(fbUser.uid, promise);
  return promise;
}

function resolveLocalRoleForEmail(email: string): { role: UserRole; assignedSegments: string[] } {
  const normalized = email.trim().toLowerCase();
  if (isMasterAdminEmail(normalized)) {
    return { role: 'master_admin', assignedSegments: ['all'] };
  }
  try {
    const raw = localStorage.getItem(LOCAL_ROLE_ASSIGNMENTS_KEY);
    const list: AdminRoleAssignment[] = raw ? JSON.parse(raw) : [];
    const match = list.find((a) => a.email.toLowerCase() === normalized);
    if (match) {
      return { role: match.role, assignedSegments: match.assignedSegments || [] };
    }
  } catch {
    // ignore
  }
  return { role: 'user', assignedSegments: [] };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [firestoreQuotaLimited, setFirestoreQuotaLimited] = useState<boolean>(false);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [viewAsRoleState, setViewAsRoleState] = useState<UserRole | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      const raw = localStorage.getItem(DEMO_USER_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as UserProfile;
          const resolved = resolveLocalRoleForEmail(parsed.email);
          const synced: UserProfile = {
            ...parsed,
            role: resolved.role,
            assignedSegments: resolved.assignedSegments,
          };
          setUser(synced);
        } catch {
          localStorage.removeItem(DEMO_USER_KEY);
        }
      }
      setLoading(false);
      return;
    }

    getRedirectResult(auth).catch(() => undefined);
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setFirestoreQuotaLimited(false);
        setLoading(false);
        return;
      }

      const email = (fbUser.email || '').trim().toLowerCase();
      const cached = readCachedAuthProfile(fbUser.uid, email);
      if (cached) {
        const isMaster = isMasterAdminEmail(email);
        setUser({
          ...cached,
          role: isMaster ? 'master_admin' : cached.role,
          assignedSegments: isMaster ? ['all'] : cached.assignedSegments,
        });
        setLoading(false);
      }

      try {
        const result = await Promise.race([
          resolveUserProfileFromFirebase(fbUser),
          new Promise<ProfileResolutionResult>((resolve) =>
            setTimeout(
              () => resolve({ profile: buildQuotaFallbackProfile(fbUser), fromQuotaFallback: true }),
              6000
            )
          ),
        ]);
        setUser(result.profile);
        setFirestoreQuotaLimited(result.fromQuotaFallback);
      } catch (err) {
        console.error('Auth state profile sync failed:', err);
        if (!cached) {
          setUser(buildQuotaFallbackProfile(fbUser));
          setFirestoreQuotaLimited(true);
        }
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const finishPending = () => {
    setLoginModalOpen(false);
    if (pendingAction) {
      const fn = pendingAction;
      setPendingAction(null);
      fn();
    }
  };

  const openLoginModal = (onSuccess?: () => void) => {
    if (user) {
      onSuccess?.();
      return;
    }
    setPendingAction(() => onSuccess || null);
    setLoginModalOpen(true);
  };

  const closeLoginModal = () => {
    setLoginModalOpen(false);
    setPendingAction(null);
  };

  const signInWithGoogle = async (): Promise<UserProfile | null> => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      signInPreviewEmail('member@gmail.com', 'सूर्य पुंज सदस्य');
      return null;
    }
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const result = await resolveUserProfileFromFirebase(res.user);
      setUser(result.profile);
      setFirestoreQuotaLimited(result.fromQuotaFallback);
      finishPending();
      return result.profile;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw err;
    }
  };

  const signInPreviewEmail = (rawEmail: string, rawName?: string) => {
    const email = rawEmail.trim().toLowerCase() || 'member@gmail.com';
    const uid = `preview-${email.replace(/[^a-z0-9]/g, '_')}`;
    const existingUsersRaw = localStorage.getItem(LOCAL_USERS_KEY);
    const existingUsers: Record<string, UserProfile> = existingUsersRaw ? JSON.parse(existingUsersRaw) : {};
    const resolved = resolveLocalRoleForEmail(email);

    const existing = existingUsers[uid];
    const profile: UserProfile = {
      uid,
      email,
      displayName:
        rawName?.trim() ||
        existing?.displayName ||
        (resolved.role === 'master_admin'
          ? 'Master Admin'
          : resolved.role === 'admin'
            ? 'Segment Admin'
            : email.split('@')[0]),
      role: resolved.role,
      assignedSegments: resolved.assignedSegments,
      karmaDirectoryPaid: existing?.karmaDirectoryPaid || resolved.role !== 'user',
      language: existing?.language || 'hi',
      createdAt: existing?.createdAt || new Date().toISOString(),
      phone: existing?.phone,
      state: existing?.state,
      district: existing?.district,
      city: existing?.city,
      fullAddress: existing?.fullAddress,
      interestedSegment: existing?.interestedSegment,
      onboardingCompleted: existing?.onboardingCompleted,
    };

    existingUsers[uid] = profile;
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(existingUsers));
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(profile));
    setUser(profile);
    finishPending();
  };

  const completeUserOnboarding = async (payload: OnboardingPayload): Promise<UserProfile> => {
    if (!user) throw new Error('Not signed in');
    const cleanUpdates = {
      displayName: payload.displayName.trim().slice(0, 100),
      phone: payload.phone.trim().slice(0, 20),
      state: payload.state.trim().slice(0, 100),
      district: payload.district.trim().slice(0, 100),
      city: payload.city.trim().slice(0, 120),
      fullAddress: payload.fullAddress.trim().slice(0, 500),
      interestedSegment: payload.interestedSegment.trim().slice(0, 80),
      onboardingCompleted: true,
    };

    const updated: UserProfile = {
      ...user,
      ...cleanUpdates,
    };

    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'users', user.uid), cleanUpdates);
    } else {
      const existingUsersRaw = localStorage.getItem(LOCAL_USERS_KEY);
      const existingUsers: Record<string, UserProfile> = existingUsersRaw ? JSON.parse(existingUsersRaw) : {};
      existingUsers[user.uid] = updated;
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(existingUsers));
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(updated));
    }

    setUser(updated);
    return updated;
  };

  const refreshUserProfile = async (force = false) => {
    if (isFirebaseConfigured && auth?.currentUser) {
      const uid = auth.currentUser.uid;
      const lastSync = lastProfileSyncByUid.get(uid) || 0;
      if (!force && user?.uid === uid && Date.now() - lastSync < PROFILE_SYNC_COOLDOWN_MS) {
        return;
      }
      const result = await resolveUserProfileFromFirebase(auth.currentUser);
      setUser(result.profile);
      setFirestoreQuotaLimited(result.fromQuotaFallback);
      return;
    }
    const raw = localStorage.getItem(DEMO_USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserProfile;
      const resolved = resolveLocalRoleForEmail(parsed.email);
      setUser({ ...parsed, role: resolved.role, assignedSegments: resolved.assignedSegments });
    }
  };

  const signOut = async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
    }
    localStorage.removeItem(DEMO_USER_KEY);
    setViewAsRoleState(null);
    setFirestoreQuotaLimited(false);
    setUser(null);
  };

  const realIsMasterAdmin = user?.role === 'master_admin' || isMasterAdminEmail(user?.email);
  const viewAsRole = realIsMasterAdmin ? viewAsRoleState : null;
  const effectiveRole: UserRole = viewAsRole ?? (user?.role || 'user');

  const setViewAsRole = (role: UserRole | null) => {
    if (!realIsMasterAdmin) return;
    setViewAsRoleState(role === 'master_admin' ? null : role);
  };

  const isMasterAdmin = effectiveRole === 'master_admin';
  const isKarmaAdmin =
    effectiveRole === 'master_admin' ||
    (effectiveRole === 'admin' &&
      (realIsMasterAdmin ||
        Boolean(user?.assignedSegments.includes('karma') || user?.assignedSegments.includes('all'))));
  const isStaffOrAdmin =
    effectiveRole === 'master_admin' || effectiveRole === 'admin' || effectiveRole === 'staff';
  const needsOnboarding = realIsMasterAdmin ? false : isUserOnboardingRequired(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isPreviewMode: !isFirebaseConfigured,
        firestoreQuotaLimited,
        loginModalOpen,
        openLoginModal,
        closeLoginModal,
        signInWithGoogle,
        signInPreviewEmail,
        completeUserOnboarding,
        refreshUserProfile,
        signOut,
        needsOnboarding,
        realIsMasterAdmin,
        effectiveRole,
        viewAsRole,
        setViewAsRole,
        isMasterAdmin,
        isKarmaAdmin,
        isStaffOrAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
