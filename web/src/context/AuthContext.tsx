import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { deleteField, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  auth,
  db,
  firebaseConfigError,
  functions,
  googleProvider,
  isExplicitDemoMode,
  isFirebaseConfigured,
  isMasterAdminEmail,
  isSafeSyntheticStaging,
  isStagingReadOnly,
  isStagingRestricted,
} from '../lib/firebase';
import { stripUndefined, toIsoString } from '../lib/firestoreUtils';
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
  configurationError: string | null;
  claimsSyncWarning: string | null;
  loginModalOpen: boolean;
  openLoginModal: (onSuccess?: () => void) => void;
  closeLoginModal: () => void;
  signInWithGoogle: () => Promise<UserProfile | null>;
  signInPreviewEmail: (email: string, displayName?: string) => void;
  completeUserOnboarding: (payload: OnboardingPayload) => Promise<UserProfile>;
  refreshUserProfile: () => Promise<void>;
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

const inFlightProfileResolutions = new Map<string, Promise<UserProfile>>();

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
    displayName: String(raw.displayName || fallbackName || 'सूर्यपुंज सदस्य'),
    photoURL: typeof raw.photoURL === 'string' ? raw.photoURL : undefined,
    role: (raw.role as UserRole) || 'user',
    designation: typeof raw.designation === 'string' ? raw.designation : undefined,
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
  designation?: string;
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
      const ra = roleSnap.data() as AdminRoleAssignment;
      return {
        found: true,
        role: ra.role || 'user',
        designation: typeof ra.designation === 'string' ? ra.designation : undefined,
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

async function resolveUserProfileInternal(fbUser: User): Promise<UserProfile> {
  const email = (fbUser.email || '').trim().toLowerCase();
  const userRef = doc(db!, 'users', fbUser.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    throw formatFirestoreAuthError(`users/${fbUser.uid} read`, err);
  }

  const isMaster = isMasterAdminEmail(email);

  if (snap.exists()) {
    const existing = mapRawUserDoc(
      snap.data() as Record<string, unknown>,
      fbUser.uid,
      email,
      fbUser.displayName || 'सूर्यपुंज सदस्य'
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
      return {
        ...existing,
        role: 'master_admin',
        assignedSegments: ['all'],
      };
    }

    if (!isMaster && email) {
      const resolved = await safeFetchRoleAssignment(email);
      if (
        resolved.found &&
        (existing.role !== resolved.role ||
          existing.designation !== resolved.designation ||
          JSON.stringify(existing.assignedSegments) !== JSON.stringify(resolved.assignedSegments) ||
          JSON.stringify(existing.segmentRoles || {}) !== JSON.stringify(resolved.segmentRoles || {}) ||
          JSON.stringify(existing.staffPermissions || []) !== JSON.stringify(resolved.staffPermissions || []))
      ) {
        try {
          await updateDoc(
            userRef,
            stripUndefined({
              role: resolved.role,
              designation: resolved.designation ? resolved.designation : deleteField(),
              assignedSegments: resolved.assignedSegments,
              segmentRoles: resolved.segmentRoles,
              staffPermissions: resolved.staffPermissions,
            })
          );
        } catch {
          // Ignore sync failure if rules prevent self-update without matching assignment
        }
        return {
          ...existing,
          role: resolved.role,
          designation: resolved.designation ?? existing.designation,
          assignedSegments: resolved.assignedSegments,
          segmentRoles: resolved.segmentRoles ?? existing.segmentRoles,
          staffPermissions: resolved.staffPermissions ?? existing.staffPermissions,
        };
      }
    }

    return existing;
  }

  let assignedRole: UserRole = 'user';
  let assignedDesignation: string | undefined;
  let assignedSegments: string[] = [];
  let segmentRoles: Record<string, string> | undefined;
  let staffPermissions: string[] | undefined;

  if (isMaster) {
    assignedRole = 'master_admin';
    assignedSegments = ['all'];
  } else if (email) {
    const resolved = await safeFetchRoleAssignment(email);
    assignedRole = resolved.role;
    assignedDesignation = resolved.designation;
    assignedSegments = resolved.assignedSegments;
    segmentRoles = resolved.segmentRoles;
    staffPermissions = resolved.staffPermissions;
  }

  const validPhotoUrl =
    fbUser.photoURL && /^https?:\/\//i.test(fbUser.photoURL) && fbUser.photoURL.length <= 1000
      ? fbUser.photoURL
      : undefined;

  const fallbackName = (fbUser.displayName || email.split('@')[0] || 'सूर्यपुंज सदस्य').slice(0, 100);

  const createdPayload = stripUndefined({
    uid: fbUser.uid,
    email,
    displayName: fallbackName,
    photoURL: validPhotoUrl,
    role: assignedRole,
    designation: assignedDesignation,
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
    throw formatFirestoreAuthError(`users/${fbUser.uid} create`, err);
  }

  return {
    uid: fbUser.uid,
    email,
    displayName: fallbackName,
    photoURL: validPhotoUrl,
    role: assignedRole,
    designation: assignedDesignation,
    assignedSegments,
    segmentRoles,
    staffPermissions,
    karmaDirectoryPaid: false,
    language: 'hi',
    createdAt: new Date().toISOString(),
  };
}

function resolveUserProfileFromFirebase(fbUser: User): Promise<UserProfile> {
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
  const [claimsSyncWarning, setClaimsSyncWarning] = useState<string | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [viewAsRoleState, setViewAsRoleState] = useState<UserRole | null>(null);

  const syncClaimsAndRefreshToken = async (fbUser: User) => {
    if (!functions) return;
    try {
      const syncFn = httpsCallable(functions, 'syncUserClaims');
      await syncFn({});
      await fbUser.getIdToken(true);
      setClaimsSyncWarning(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to synchronize authentication claims with server.';
      setClaimsSyncWarning(msg);
      console.warn('Claims sync unavailable or failed:', msg);
    }
  };

  useEffect(() => {
    if (firebaseConfigError) {
      setUser(null);
      setLoading(false);
      return;
    }

    if (!isFirebaseConfigured || !auth || !db) {
      if (!isExplicitDemoMode && !isSafeSyntheticStaging) {
        setUser(null);
        setLoading(false);
        return;
      }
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
        setClaimsSyncWarning(null);
        setLoading(false);
        return;
      }
      try {
        const profile = await resolveUserProfileFromFirebase(fbUser);
        setUser(profile);
        await syncClaimsAndRefreshToken(fbUser);
      } catch (err) {
        console.error('Auth state profile sync failed:', err);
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
    if (firebaseConfigError) {
      throw new Error(firebaseConfigError);
    }
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      if (!isExplicitDemoMode && !isSafeSyntheticStaging) {
        throw new Error('Firebase authentication is not configured.');
      }
      signInPreviewEmail('member@gmail.com', 'सूर्यपुंज सदस्य');
      return null;
    }
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const profile = await resolveUserProfileFromFirebase(res.user);
      setUser(profile);
      await syncClaimsAndRefreshToken(res.user);
      finishPending();
      return profile;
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
    if (!isExplicitDemoMode && !isSafeSyntheticStaging) {
      throw new Error(
        firebaseConfigError ||
          'Preview demo sign-in is disabled unless VITE_ENABLE_LOCAL_DEMO=true in development or safe synthetic Staging.'
      );
    }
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
    if (isStagingReadOnly) {
      throw new Error('[STAGING READ-ONLY] Profile writes are disabled in /testing/ Staging.');
    }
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
      if (!isExplicitDemoMode) {
        throw new Error(firebaseConfigError || 'Cannot update onboarding without Firebase.');
      }
      const existingUsersRaw = localStorage.getItem(LOCAL_USERS_KEY);
      const existingUsers: Record<string, UserProfile> = existingUsersRaw ? JSON.parse(existingUsersRaw) : {};
      existingUsers[user.uid] = updated;
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(existingUsers));
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(updated));
    }

    setUser(updated);
    return updated;
  };

  const refreshUserProfile = async () => {
    if (isFirebaseConfigured && auth?.currentUser) {
      const profile = await resolveUserProfileFromFirebase(auth.currentUser);
      setUser(profile);
      await syncClaimsAndRefreshToken(auth.currentUser);
      return;
    }
    if (!isExplicitDemoMode && !isSafeSyntheticStaging) return;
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
    if (isExplicitDemoMode || isSafeSyntheticStaging) {
      localStorage.removeItem(DEMO_USER_KEY);
    }
    setClaimsSyncWarning(null);
    setViewAsRoleState(null);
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
  const needsOnboarding =
    realIsMasterAdmin || isStagingRestricted ? false : isUserOnboardingRequired(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isPreviewMode: isExplicitDemoMode || isSafeSyntheticStaging,
        configurationError: firebaseConfigError,
        claimsSyncWarning,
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
