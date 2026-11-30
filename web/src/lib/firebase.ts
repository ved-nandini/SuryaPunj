import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';

export type AppEnvironment = 'development' | 'staging' | 'production';

const DEFAULT_FIRESTORE_DATABASE_ID =
  'ai-studio-android-suryapun-27cb0042-77b2-435b-9ec8-049148b7688d';

export const deployTarget = (import.meta.env.VITE_DEPLOY_TARGET || '').trim().toLowerCase();
const rawAppEnv = (import.meta.env.VITE_APP_ENV || import.meta.env.MODE || '').trim().toLowerCase();
export const appEnv: AppEnvironment =
  deployTarget === 'staging' || rawAppEnv === 'staging'
    ? 'staging'
    : rawAppEnv === 'development' || rawAppEnv === 'test' || import.meta.env.DEV
      ? 'development'
      : 'production';

export const isDevelopmentEnv = appEnv === 'development';
export const isStagingEnv = appEnv === 'staging';
export const isProductionEnv = appEnv === 'production';
export const isStagingRestricted =
  isStagingEnv && import.meta.env.VITE_STAGING_ACCESS_RESTRICTED !== 'false';
export const isUseEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';

// In hosted /testing/ Staging, writes (payments, uploads, attendance, admissions, admin edits) remain disabled.
export const isStagingReadOnly =
  isStagingEnv && (!isUseEmulators || import.meta.env.VITE_STAGING_READ_ONLY === 'true');

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID || '').trim(),
};

export const firestoreDatabaseId = (
  import.meta.env.VITE_FIREBASE_DATABASE_ID || DEFAULT_FIRESTORE_DATABASE_ID
).trim();

const recaptchaSiteKey = (import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY || '').trim();

export const REQUIRED_FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export const MISSING_FIREBASE_ENV_KEYS: string[] = [
  ...(!firebaseConfig.apiKey ? ['VITE_FIREBASE_API_KEY'] : []),
  ...(!firebaseConfig.authDomain ? ['VITE_FIREBASE_AUTH_DOMAIN'] : []),
  ...(!firebaseConfig.projectId ? ['VITE_FIREBASE_PROJECT_ID'] : []),
  ...(!firebaseConfig.storageBucket ? ['VITE_FIREBASE_STORAGE_BUCKET'] : []),
  ...(!firebaseConfig.messagingSenderId ? ['VITE_FIREBASE_MESSAGING_SENDER_ID'] : []),
  ...(!firebaseConfig.appId ? ['VITE_FIREBASE_APP_ID'] : []),
  ...(!firestoreDatabaseId ? ['VITE_FIREBASE_DATABASE_ID'] : []),
];

// In /testing/ Staging without Emulators, forbid connecting to ANY live remote Firebase project
// (especially shared Production). Staging must run synthetic read-only data or local demo-* Emulators.
const stagingPointsToRemoteProject =
  isStagingEnv &&
  !isUseEmulators &&
  Boolean(firebaseConfig.projectId || firebaseConfig.apiKey || firebaseConfig.authDomain);

// Demo mode may activate in local development with explicit opt-in.
export const isExplicitDemoMode =
  import.meta.env.DEV &&
  appEnv === 'development' &&
  import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true';

// Staging (/testing/) safely runs synthetic non-PII data without Production Firebase keys when not using Emulators.
export const isSafeSyntheticStaging =
  isStagingEnv && !stagingPointsToRemoteProject && MISSING_FIREBASE_ENV_KEYS.length > 0 && !isUseEmulators;

export const isFirebaseConfigured =
  MISSING_FIREBASE_ENV_KEYS.length === 0 && !stagingPointsToRemoteProject;

export const firebaseConfigError: string | null = stagingPointsToRemoteProject
  ? 'Staging (/testing/) refuses live remote Firebase credentials unless connected to local Emulators. Running in read-only synthetic mode is enforced.'
  : !isFirebaseConfigured && !isExplicitDemoMode && !isSafeSyntheticStaging
    ? `Firebase configuration is incomplete (${MISSING_FIREBASE_ENV_KEYS.join(', ')}). PRODUCTION mode refuses to fall back to local demo data.`
    : null;

export const hasStorageBucket = Boolean(firebaseConfig.storageBucket);

export const MASTER_ADMIN_EMAILS = [
  'breakingnewswala.com@gmail.com',
  'suryapunj.official@gmail.com',
  'riturajtomarorchha@gmail.com',
];

export function isMasterAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return MASTER_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let functions: Functions | null = null;
let storage: FirebaseStorage | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  if (recaptchaSiteKey) {
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch {
      // Ignore duplicate App Check initialization during hot reload
    }
  }
  auth = getAuth(app);
  db = getFirestore(app, firestoreDatabaseId);
  functions = getFunctions(app, 'asia-south1');
  storage = firebaseConfig.storageBucket ? getStorage(app) : null;

  if ((isDevelopmentEnv || isStagingEnv) && isUseEmulators) {
    try {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8085);
      connectFunctionsEmulator(functions, '127.0.0.1', 5001);
      if (storage) {
        connectStorageEmulator(storage, '127.0.0.1', 9199);
      }
    } catch {
      // Ignore repeated emulator binding during HMR
    }
  }

  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, auth, db, functions, storage, googleProvider };
