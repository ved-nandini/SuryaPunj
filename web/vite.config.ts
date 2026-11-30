import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const PRODUCTION_FIREBASE_PROJECT_ID = 'gen-lang-client-0277009091';

const REQUIRED_FIREBASE_ENV = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_DATABASE_ID',
] as const;

function resolveIsStagingTarget(mode: string, envDir: string): boolean {
  const fileEnv = loadEnv(mode, envDir, '');
  const read = (k: string): string => (process.env[k] ?? fileEnv[k] ?? '').trim().toLowerCase();
  return (
    mode === 'staging' ||
    read('VITE_DEPLOY_TARGET') === 'staging' ||
    read('VITE_APP_ENV') === 'staging'
  );
}

function suryapunjEnvironmentPlugin(mode: string): Plugin {
  let resolvedAppEnv: 'development' | 'staging' | 'production' = 'production';
  let resolvedOutDir = 'dist';
  let resolvedBase = '/';

  return {
    name: 'suryapunj-environment-isolation',
    configResolved(config) {
      const fileEnv = loadEnv(mode, config.envDir || process.cwd(), '');
      const readVar = (key: string): string =>
        (process.env[key] ?? fileEnv[key] ?? '').trim();

      const explicitTarget = readVar('VITE_DEPLOY_TARGET').toLowerCase();
      const explicitEnv = readVar('VITE_APP_ENV').toLowerCase();
      resolvedAppEnv =
        explicitTarget === 'staging' || explicitEnv === 'staging' || mode === 'staging'
          ? 'staging'
          : explicitEnv === 'development' || mode === 'development' || mode === 'test'
            ? 'development'
            : 'production';
      resolvedOutDir = config.build.outDir || 'dist';
      resolvedBase = config.base || '/';

      if (config.command !== 'build' || mode === 'test') {
        return;
      }

      if (readVar('VITE_ENABLE_LOCAL_DEMO') === 'true') {
        throw new Error(
          `[SECURITY] VITE_ENABLE_LOCAL_DEMO=true is strictly forbidden in ${resolvedAppEnv} builds.`
        );
      }

      const projectId = readVar('VITE_FIREBASE_PROJECT_ID');
      if (resolvedAppEnv === 'staging') {
        if (resolvedBase !== '/testing/') {
          throw new Error(
            `[ISOLATION BLOCKED] Staging build base must be "/testing/", got "${resolvedBase}".`
          );
        }
        if (
          projectId === PRODUCTION_FIREBASE_PROJECT_ID ||
          readVar('VITE_FIREBASE_AUTH_DOMAIN').includes(PRODUCTION_FIREBASE_PROJECT_ID) ||
          readVar('VITE_FIREBASE_STORAGE_BUCKET').includes(PRODUCTION_FIREBASE_PROJECT_ID)
        ) {
          throw new Error(
            `[ISOLATION BLOCKED] Staging /testing/ build refuses to reference live production Firebase project "${PRODUCTION_FIREBASE_PROJECT_ID}".`
          );
        }
        // Staging safely runs either against synthetic sandbox (zero Firebase keys in bundle) or non-prod emulators.
        return;
      }

      if (resolvedAppEnv === 'production') {
        const missing = REQUIRED_FIREBASE_ENV.filter((key) => !readVar(key));
        if (missing.length > 0) {
          throw new Error(
            `[BUILD BLOCKED] Missing required Firebase production environment variable(s): ${missing.join(', ')}. Builds must never fall back to local demo data.`
          );
        }
      }
    },
    transformIndexHtml(html) {
      if (resolvedAppEnv !== 'staging') {
        return html;
      }
      const noindexMeta =
        '    <meta name="robots" content="noindex, nofollow" />\n    <meta name="googlebot" content="noindex, nofollow" />';
      let next = html
        .replace(/<title>([^<]*)<\/title>/, '<title>[STAGING] $1</title>')
        .replace('<head>', `<head>\n${noindexMeta}`)
        .replace(/href="\/icon-192\.png"/g, 'href="/testing/icon-192.png"')
        .replace(/href="\/manifest\.json"/g, 'href="/testing/manifest.json"');
      return next;
    },
    closeBundle() {
      if (resolvedAppEnv !== 'staging') {
        return;
      }
      const outPath = path.resolve(process.cwd(), resolvedOutDir);
      if (!fs.existsSync(outPath)) return;

      // Disallow crawlers across /testing/
      fs.writeFileSync(
        path.join(outPath, 'robots.txt'),
        'User-agent: *\nDisallow: /\n',
        'utf8'
      );

      // Update manifest.json paths for /testing/ subpath
      const manifestPath = path.join(outPath, 'manifest.json');
      if (fs.existsSync(manifestPath)) {
        try {
          const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
          manifest.name = `[STAGING] ${manifest.name || 'SuryaPunj'}`;
          manifest.start_url = '/testing/';
          manifest.scope = '/testing/';
          if (Array.isArray(manifest.icons)) {
            manifest.icons = manifest.icons.map((icon: { src?: string }) => ({
              ...icon,
              src:
                typeof icon.src === 'string' && icon.src.startsWith('/') && !icon.src.startsWith('/testing/')
                  ? `/testing${icon.src}`
                  : icon.src,
            }));
          }
          fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
        } catch {
          // Keep original manifest if malformed
        }
      }

      // Generate dedicated /testing/ .htaccess preserving cPanel Directory Privacy markers + X-Robots-Tag + SPA fallback
      const stagingHtaccess = `#----------------------------------------------------------------cp:ppd
# Section managed by cPanel: Password Protected Directories     -cp:ppd
# - Do not edit this section of the htaccess file!              -cp:ppd
#----------------------------------------------------------------cp:ppd
AuthType Basic
AuthName "Protected 'suryapunj/testing'"
AuthUserFile "/home/cydcddst/.htpasswds/suryapunj/testing/passwd"
Require valid-user
#----------------------------------------------------------------cp:ppd
# End section managed by cPanel: Password Protected Directories -cp:ppd
#----------------------------------------------------------------cp:ppd

<IfModule mod_headers.c>
  Header always set X-Robots-Tag "noindex, nofollow, noarchive"
  Header always set Cache-Control "no-store, max-age=0"
</IfModule>

Options -MultiViews
RewriteEngine On
RewriteBase /testing/

# Force HTTPS on suryapunj.org/testing/
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# Serve existing staging files and directories directly
RewriteCond %{REQUEST_FILENAME} -f [OR]
RewriteCond %{REQUEST_FILENAME} -d
RewriteRule ^ - [L]

# Fallback nested SPA routes inside /testing/ to /testing/index.html
RewriteRule ^ index.html [L]
`;
      fs.writeFileSync(path.join(outPath, '.htaccess'), stagingHtaccess, 'utf8');
    },
  };
}

export default defineConfig(({ mode }) => {
  const isStaging = resolveIsStagingTarget(mode, process.cwd());
  return {
    base: isStaging ? '/testing/' : '/',
    plugins: [react(), tailwindcss(), suryapunjEnvironmentPlugin(mode)],
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/@firebase/firestore')) {
              return 'firebase-firestore';
            }
            if (id.includes('node_modules/@firebase') || id.includes('node_modules/firebase')) {
              return 'firebase-vendor';
            }
            if (id.includes('node_modules/react')) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'icons-vendor';
            }
            return undefined;
          },
        },
      },
    },
  };
});
