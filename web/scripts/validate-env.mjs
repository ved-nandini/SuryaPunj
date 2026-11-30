import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const PRODUCTION_FIREBASE_PROJECT_ID = 'gen-lang-client-0277009091';

const REQUIRED_FIREBASE_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_DATABASE_ID',
];

const FORBIDDEN_FRONTEND_SECRET_PATTERNS = [
  'PRIVATE_KEY',
  'SERVICE_ACCOUNT',
  'GOOGLE_APPLICATION_CREDENTIALS',
  'CLIENT_SECRET',
  'FTP_PASSWORD',
  'HTPASSWD',
  'BASIC_AUTH_PASS',
];

function parseMode(argv) {
  const idx = argv.indexOf('--mode');
  const raw = idx !== -1 && argv[idx + 1] ? argv[idx + 1].trim() : '';
  const target = (process.env.VITE_DEPLOY_TARGET || '').trim().toLowerCase();
  const candidate = raw || target || process.env.VITE_APP_ENV || 'production';
  if (candidate === 'staging') return 'staging';
  if (candidate === 'development' || candidate === 'dev' || candidate === 'test') {
    return 'development';
  }
  return 'production';
}

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function loadMergedEnv(webRoot, mode) {
  const files = ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`];
  const merged = {};
  for (const rel of files) {
    Object.assign(merged, parseEnvFile(path.join(webRoot, rel)));
  }
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === 'string') {
      merged[k] = v;
    }
  }
  return merged;
}

const mode = parseMode(process.argv.slice(2));
const webRoot = path.resolve(import.meta.dirname, '..');
const env = loadMergedEnv(webRoot, mode);
const errors = [];

const resolvedAppEnv = (env.VITE_APP_ENV || mode).trim().toLowerCase();
const resolvedTarget = (env.VITE_DEPLOY_TARGET || mode).trim().toLowerCase();

if (mode !== 'development' && (env.VITE_ENABLE_LOCAL_DEMO || '').trim() === 'true') {
  errors.push(`[SECURITY] VITE_ENABLE_LOCAL_DEMO=true is forbidden in ${mode} builds.`);
}

const projectId = (env.VITE_FIREBASE_PROJECT_ID || '').trim();
const authDomain = (env.VITE_FIREBASE_AUTH_DOMAIN || '').trim();
const storageBucket = (env.VITE_FIREBASE_STORAGE_BUCKET || '').trim();

if (mode === 'staging') {
  if (resolvedTarget !== 'staging' && resolvedAppEnv !== 'staging') {
    errors.push(
      `Expected VITE_DEPLOY_TARGET="staging" or VITE_APP_ENV="staging", got target="${resolvedTarget}" appEnv="${resolvedAppEnv}".`
    );
  }
  if (
    projectId === PRODUCTION_FIREBASE_PROJECT_ID ||
    authDomain.includes(PRODUCTION_FIREBASE_PROJECT_ID) ||
    storageBucket.includes(PRODUCTION_FIREBASE_PROJECT_ID)
  ) {
    errors.push(
      `[ISOLATION] /testing/ Staging build refuses to reference production Firebase project "${PRODUCTION_FIREBASE_PROJECT_ID}".`
    );
  }
} else if (mode === 'production') {
  for (const key of REQUIRED_FIREBASE_KEYS) {
    const val = (env[key] || '').trim();
    if (!val) {
      errors.push(`Missing mandatory Firebase production variable: ${key}`);
      continue;
    }
    if (/^(replace_me|your_|example|todo|changeme)/i.test(val)) {
      errors.push(`Placeholder value detected for ${key} in production configuration.`);
    }
  }
}

for (const [key, value] of Object.entries(env)) {
  if (!key.startsWith('VITE_')) continue;
  if (FORBIDDEN_FRONTEND_SECRET_PATTERNS.some((pat) => key.toUpperCase().includes(pat))) {
    errors.push(`[SECURITY] Sensitive credential key "${key}" must not be exposed with VITE_ prefix.`);
  }
  if (typeof value === 'string' && value.includes('BEGIN PRIVATE KEY')) {
    errors.push(`[SECURITY] Private key material detected inside frontend variable "${key}".`);
  }
}

if (errors.length > 0) {
  console.error(`\n[validate-env] FAILED for mode="${mode}":`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[validate-env] OK mode="${mode}" deployTarget="${resolvedTarget}" base="${mode === 'staging' ? '/testing/' : '/'}" firebaseProject="${projectId || 'SYNTHETIC_SANDBOX_ONLY'}"`
);
