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
import { stripUndefined, toIsoString } from '../lib/firestoreUtils';
import type { AdminRoleAssignment, UserProfile, UserRole } from '../types/models';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isPreviewMode: boolean;
  loginModalOpen: boolean;
  openLoginModal: (onSuccess?: () => void) => void;
  closeLoginModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInPreviewEmail: (email: string, displayName?: string) => void;
  refreshUserProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  isMasterAdmin: boolean;
  isKarmaAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_USER_KEY = 'suryapunj_demo_user';
const LOCAL_USERS_KEY = 'suryapunj_users';
const LOCAL_ROLE_ASSIGNMENTS_KEY = 'suryapunj_role_assignments';

async function resolveUserProfileFromFirebase(fbUser: User): Promise<UserProfile> {
  const email = (fbUser.email || '').trim().toLowerCase();
  const userRef = doc(db!, 'users', fbUser.uid);
  const snap = await getDoc(userRef);

  const isMaster = isMasterAdminEmail(email);

  let assignedRole: UserRole = 'user';
  let assignedSegments: string[] = [];

  if (isMaster) {
    assignedRole = 'master_admin';
    assignedSegments = ['all'];
  } else if (email) {
    const roleSnap = await getDoc(doc(db!, 'roleAssignments', email));
    if (roleSnap.exists()) {
      const ra = roleSnap.data() as AdminRoleAssignment;
      assignedRole = ra.role;
      assignedSegments = ra.assignedSegments || [];
    }
  }

  if (snap.exists()) {
    const raw = snap.data() as Record<string, unknown>;
    const existing: UserProfile = {
      uid: String(raw.uid || fbUser.uid),
      email: String(raw.email || email),
      displayName: String(raw.displayName || fbUser.displayName || 'सूर्यपुंज सदस्य'),
      photoURL: typeof raw.photoURL === 'string' ? raw.photoURL : undefined,
      role: (raw.role as UserRole) || 'user',
      assignedSegments: Array.isArray(raw.assignedSegments) ? (raw.assignedSegments as string[]) : [],
      karmaDirectoryPaid: Boolean(raw.karmaDirectoryPaid),
      language: raw.language === 'en' ? 'en' : 'hi',
      createdAt: toIsoString(raw.createdAt),
    };
    if (isMaster && (existing.role !== 'master_admin' || !existing.assignedSegments.includes('all'))) {
      await updateDoc(userRef, {
        role: 'master_admin',
        assignedSegments: ['all'],
      });
      return {
        ...existing,
        role: 'master_admin',
        assignedSegments: ['all'],
      };
    }
    return existing;
  }

  const validPhotoUrl =
    fbUser.photoURL && /^https?:\/\//i.test(fbUser.photoURL) && fbUser.photoURL.length <= 1000
      ? fbUser.photoURL
      : undefined;

  const createdPayload = stripUndefined({
    uid: fbUser.uid,
    email,
    displayName: (fbUser.displayName || 'सूर्यपुंज सदस्य').slice(0, 100),
    photoURL: validPhotoUrl,
    role: assignedRole,
    assignedSegments,
    karmaDirectoryPaid: false,
    language: 'hi',
    createdAt: serverTimestamp(),
  });
  await setDoc(userRef, createdPayload);
  return {
    uid: fbUser.uid,
    email,
    displayName: (fbUser.displayName || 'सूर्यपुंज सदस्य').slice(0, 100),
    photoURL: validPhotoUrl,
    role: assignedRole,
    assignedSegments,
    karmaDirectoryPaid: false,
    language: 'hi',
    createdAt: new Date().toISOString(),
  };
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
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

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
        setLoading(false);
        return;
      }
      try {
        const profile = await resolveUserProfileFromFirebase(fbUser);
        setUser(profile);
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

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      signInPreviewEmail('member@gmail.com', 'सूर्यपुंज सदस्य');
      return;
    }
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const profile = await resolveUserProfileFromFirebase(res.user);
      setUser(profile);
      finishPending();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        await signInWithRedirect(auth, googleProvider);
      } else {
        throw err;
      }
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
    };

    existingUsers[uid] = profile;
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(existingUsers));
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(profile));
    setUser(profile);
    finishPending();
  };

  const refreshUserProfile = async () => {
    if (isFirebaseConfigured && auth?.currentUser) {
      const profile = await resolveUserProfileFromFirebase(auth.currentUser);
      setUser(profile);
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
    setUser(null);
  };

  const isMasterAdmin = user?.role === 'master_admin' || isMasterAdminEmail(user?.email);
  const isKarmaAdmin =
    isMasterAdmin ||
    (user?.role === 'admin' &&
      (user.assignedSegments.includes('karma') || user.assignedSegments.includes('all')));

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isPreviewMode: !isFirebaseConfigured,
        loginModalOpen,
        openLoginModal,
        closeLoginModal,
        signInWithGoogle,
        signInPreviewEmail,
        refreshUserProfile,
        signOut,
        isMasterAdmin,
        isKarmaAdmin,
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
