import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const CDP_PORT = 9225;
const SERVER_PORT = 4179;
const BASIC_USER = 'qa-tester';
const BASIC_PASS = 'test-local-only';

const VIEWPORTS = [
  { name: 'mobile-375', width: 375, height: 812, mobile: true },
  { name: 'mobile-430', width: 430, height: 932, mobile: true },
  { name: 'tablet-768', width: 768, height: 1024, mobile: false },
  { name: 'desktop-1280', width: 1280, height: 800, mobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, mobile: false },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function startSubpathTestingServer(distDir) {
  const expectedAuth = `Basic ${Buffer.from(`${BASIC_USER}:${BASIC_PASS}`).toString('base64')}`;

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${SERVER_PORT}`);
    if (!reqUrl.pathname.startsWith('/testing')) {
      res.writeHead(404);
      res.end('Root untouched (outside /testing/)');
      return;
    }

    // Enforce Basic Auth just like Apache .htaccess in /home/cydcddst/suryapunj/testing/.htaccess
    if (req.headers.authorization !== expectedAuth) {
      res.writeHead(401, {
        'WWW-Authenticate': 'Basic realm="SuryaPunj Staging (/testing/)"',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
      });
      res.end('Authentication Required');
      return;
    }

    let relPath = reqUrl.pathname.slice('/testing'.length) || '/';
    if (relPath === '/') relPath = '/index.html';
    const safeRel = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(distDir, safeRel);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      // Simulate RewriteRule ^ index.html [L] inside /testing/
      filePath = path.join(distDir, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
    });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(SERVER_PORT, '127.0.0.1', () => resolve(server));
  });
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.exceptions = [];
    this.failedRequests = [];
    this.externalFirebaseHits = [];
    this.rootLeakAssets = [];
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
      this.ws.addEventListener('message', (evt) => {
        const msg = JSON.parse(evt.data);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: res, reject: rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
          return;
        }
        if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
          this.consoleErrors.push(JSON.stringify(msg.params.args));
        }
        if (msg.method === 'Runtime.exceptionThrown') {
          this.exceptions.push(JSON.stringify(msg.params.exceptionDetails));
        }
        if (msg.method === 'Network.requestWillBeSent') {
          const u = msg.params?.request?.url || '';
          if (
            u.includes('firestore.googleapis.com') ||
            u.includes('identitytoolkit.googleapis.com') ||
            u.includes('firebasestorage.googleapis.com') ||
            u.includes('gen-lang-client-0277009091')
          ) {
            this.externalFirebaseHits.push(u);
          }
          if (u.startsWith(`http://127.0.0.1:${SERVER_PORT}/`) && !u.startsWith(`http://127.0.0.1:${SERVER_PORT}/testing/`)) {
            this.rootLeakAssets.push(u);
          }
        }
        if (msg.method === 'Network.responseReceived') {
          const u = msg.params?.response?.url || '';
          const status = msg.params?.response?.status || 0;
          if (u.startsWith(`http://127.0.0.1:${SERVER_PORT}`) && status >= 400) {
            this.failedRequests.push(`${status} ${u}`);
          }
        }
      });
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Browser eval failed: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  close() {
    this.ws.close();
  }
}

async function run() {
  assert.ok(fs.existsSync(CHROME_PATH), `Chrome not found at ${CHROME_PATH}`);
  const distDir = path.resolve(process.cwd(), 'dist');

  // 1. Static Build Artifact & Security Checks on web/dist/
  const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const htaccess = fs.readFileSync(path.join(distDir, '.htaccess'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.json'), 'utf8'));
  const robots = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');

  assert.ok(indexHtml.includes('/testing/assets/'), 'index.html must reference /testing/assets/');
  assert.ok(indexHtml.includes('/testing/manifest.json'), 'index.html must reference /testing/manifest.json');
  assert.ok(indexHtml.includes('/testing/icon-192.png'), 'index.html must reference /testing/icon-192.png');
  assert.ok(indexHtml.includes('noindex, nofollow'), 'index.html must include noindex, nofollow');
  assert.equal(manifest.start_url, '/testing/', 'manifest.json start_url must be /testing/');
  assert.ok(manifest.icons.every((i) => i.src.startsWith('/testing/')), 'manifest icons must be under /testing/');
  assert.ok(robots.includes('Disallow: /'), 'robots.txt must disallow crawlers');
  assert.ok(htaccess.includes('AuthType Basic'), '.htaccess must enforce Basic Auth');
  assert.ok(htaccess.includes('RewriteBase /testing/'), '.htaccess must set RewriteBase /testing/');
  assert.ok(htaccess.includes('X-Robots-Tag'), '.htaccess must set X-Robots-Tag');

  // Confirm ZERO occurrences of Production Firebase ID or credentials inside dist JS/HTML
  const distFiles = fs.readdirSync(path.join(distDir, 'assets')).map((f) => path.join(distDir, 'assets', f));
  for (const file of [path.join(distDir, 'index.html'), ...distFiles.filter((f) => f.endsWith('.js'))]) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(content.includes('gen-lang-client-0277009091'), false, `Prod Firebase ID leaked in ${file}`);
    assert.equal(content.includes('MILESWEB_FTP'), false, `FTP reference leaked in ${file}`);
  }

  // 2. Start /testing/ Subpath HTTP Server with Basic Auth
  const server = await startSubpathTestingServer(distDir);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-testing-cdp-'));
  let chromeProc;
  let cdp;

  try {
    // Verify unauthenticated request returns HTTP 401 Basic Auth challenge
    const unauthRes = await fetch(`http://127.0.0.1:${SERVER_PORT}/testing/`);
    assert.equal(unauthRes.status, 401, 'Unauthenticated /testing/ request must return 401');
    const unauthNested = await fetch(`http://127.0.0.1:${SERVER_PORT}/testing/karma/feed`);
    assert.equal(unauthNested.status, 401, 'Unauthenticated nested route must return 401');
    const rootRes = await fetch(`http://127.0.0.1:${SERVER_PORT}/`);
    assert.equal(rootRes.status, 404, 'Mock server root remains separate from /testing/');

    chromeProc = spawn(
      CHROME_PATH,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${userDataDir}`,
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      try {
        const t = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((r) => r.json());
        const page = t.find((x) => x.type === 'page');
        if (page?.webSocketDebuggerUrl) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      } catch {
        // retry
      }
      await sleep(150);
    }
    assert.ok(wsUrl, 'Failed to connect to Chrome CDP');

    cdp = new CdpClient(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    // Supply HTTP Basic Auth via header for authorized tester browser session
    const token = Buffer.from(`${BASIC_USER}:${BASIC_PASS}`).toString('base64');
    await cdp.send('Network.setExtraHTTPHeaders', {
      headers: { Authorization: `Basic ${token}` },
    });

    const gotoAndWait = async (url, selector = '[data-testid="desktop-primary-nav"]') => {
      await cdp.send('Page.navigate', { url });
      const deadline = Date.now() + 15000;
      while (Date.now() < deadline) {
        const ready = await cdp.evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
        if (ready) return;
        await sleep(150);
      }
      throw new Error(`Timed out waiting for ${selector} at ${url}`);
    };

    const baseTestingUrl = `http://127.0.0.1:${SERVER_PORT}/testing`;
    await gotoAndWait(`${baseTestingUrl}/`);

    // 3. Test 5 Responsive Viewports under /testing/
    const viewportResults = [];
    for (const vp of VIEWPORTS) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.mobile,
      });
      await sleep(180);
      const metrics = await cdp.evaluate(`(() => {
        const banner = document.querySelector('[data-testid="staging-banner"]')?.textContent || '';
        const smallTouchButtons = Array.from(document.querySelectorAll('button, a')).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.height < 44;
        }).length;
        return {
          path: window.location.pathname,
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          banner,
          smallTouchButtons,
          robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || '',
        };
      })()`);
      assert.equal(metrics.overflowX, false, `Overflow at ${vp.name}`);
      assert.equal(metrics.smallTouchButtons, 0, `Touch target <44px at ${vp.name}`);
      assert.ok(metrics.banner.includes('SYNTHETIC READ-ONLY'), 'Staging banner missing read-only indicator');
      assert.equal(metrics.robots, 'noindex, nofollow');
      viewportResults.push({ viewport: vp.name, ...metrics });
    }

    // 4. Test Direct Refresh on Nested Subpath Routes under /testing/
    for (const nested of ['/segment/sea', '/segment/mothers-lap', '/karma/feed']) {
      await gotoAndWait(`${baseTestingUrl}${nested}`);
      const state = await cdp.evaluate(`({
        pathname: window.location.pathname,
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        textLen: (document.body.innerText || '').trim().length,
      })`);
      assert.equal(state.pathname, `/testing${nested}`);
      assert.equal(state.overflowX, false, `Overflow on direct refresh ${nested}`);
      assert.ok(state.textLen > 40, `Empty body on ${nested}`);
    }

    // 5. Auth Gate & Synthetic Login + Read-Only Write Protection Check inside /testing/
    await gotoAndWait(`${baseTestingUrl}/karma/feed`);
    const loginVisible = await cdp.evaluate(`Boolean(document.querySelector('#preview-google-email')) || Array.from(document.querySelectorAll('button')).some((b) => /Login|लॉगिन/i.test(b.textContent || ''))`);
    assert.ok(loginVisible, 'Auth gate / synthetic login must appear for protected Karma route');

    await cdp.evaluate(`(() => {
      if (!document.querySelector('#preview-google-email')) {
        const btn = Array.from(
          document.querySelectorAll('header button, [data-testid="mobile-bottom-nav"] button')
        ).find((b) => /Login|लॉगिन/i.test(b.textContent || ''));
        btn?.click();
      }
    })()`);
    await sleep(300);
    await cdp.evaluate(`(() => {
      const input = document.querySelector('#preview-google-email');
      if (!input) throw new Error('Expected synthetic preview login input in /testing/');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'member.tester@example.com');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.form.requestSubmit();
    })()`);
    await sleep(600);

    // 5b. Verify systematic menu hygiene & User Profile boundary under /testing/
    await gotoAndWait(`${baseTestingUrl}/karma/profile`);
    const navAudit = await cdp.evaluate(`(() => {
      const bodyText = document.body.innerText || '';
      const desktopNav = document.querySelector('[data-testid="desktop-primary-nav"]');
      const desktopLabels = desktopNav
        ? Array.from(desktopNav.querySelectorAll('a, button')).map((el) => (el.textContent || '').trim()).filter(Boolean)
        : [];
      const mobileFooter = document.querySelector('[data-testid="mobile-bottom-nav"]');
      const mobileLabels = mobileFooter
        ? Array.from(mobileFooter.querySelectorAll('a, button')).map((el) => (el.textContent || '').trim()).filter(Boolean)
        : [];
      return {
        hasLegacySpelling: /कर्मा|सूर्यापुंज|Surya Punj Educational/i.test(bodyText),
        desktopUnique: new Set(desktopLabels).size === desktopLabels.length,
        mobileUnique: new Set(mobileLabels).size === mobileLabels.length,
        hasProfileInDesktopPrimary: desktopLabels.some((lbl) => /प्रोफ़ाइल|Profile/i.test(lbl)),
        hasUserSwitcher: Boolean(document.querySelector('[data-testid="profile-segment-switcher"]')),
        hasUserHomeNote: Boolean(document.querySelector('[data-testid="user-home-navigation-note"]')),
      };
    })()`);
    assert.equal(navAudit.hasLegacySpelling, false, 'Legacy spelling detected in rendered staging DOM');
    assert.equal(navAudit.desktopUnique, true, 'Duplicate labels found in desktop header nav');
    assert.equal(navAudit.mobileUnique, true, 'Duplicate labels found in mobile footer nav');
    assert.equal(navAudit.hasProfileInDesktopPrimary, false, 'Profile should not duplicate inside desktop primary nav');
    assert.equal(navAudit.hasUserSwitcher, false, 'Regular user profile must NOT display segment switcher');
    assert.equal(navAudit.hasUserHomeNote, true, 'Regular user profile must guide navigation via Home screen');

    // Navigate nested routes after sign-in and attempt enquiry write to verify Staging Read-Only block
    await gotoAndWait(`${baseTestingUrl}/karma/forms`);
    await cdp.evaluate(`(() => {
      const enq = Array.from(document.querySelectorAll('button')).find((b) => /Enquiry|सामान्य पूछताछ/i.test(b.textContent || ''));
      enq?.click();
    })()`);
    await sleep(200);

    assert.equal(cdp.externalFirebaseHits.length, 0, `Unexpected live Firebase network hit: ${cdp.externalFirebaseHits.join(', ')}`);
    assert.equal(cdp.rootLeakAssets.length, 0, `Asset fetched outside /testing/: ${cdp.rootLeakAssets.join(', ')}`);
    assert.equal(cdp.consoleErrors.length, 0, `Console errors: ${cdp.consoleErrors.join('; ')}`);
    assert.equal(cdp.exceptions.length, 0, `Exceptions: ${cdp.exceptions.join('; ')}`);
    assert.equal(cdp.failedRequests.length, 0, `Failed requests: ${cdp.failedRequests.join('; ')}`);

    console.log(
      JSON.stringify(
        {
          status: 'TESTING_SUBPATH_E2E_PASSED',
          basicAuthUnauthStatus: 401,
          nestedRefreshVerified: ['/testing/segment/sea', '/testing/segment/mothers-lap', '/testing/karma/feed'],
          viewportResults,
          externalFirebaseHits: 0,
          rootLeakAssets: 0,
          consoleErrors: 0,
          failedRequests: 0,
        },
        null,
        2
      )
    );
  } finally {
    cdp?.close();
    chromeProc?.kill();
    server.close();
    await sleep(250);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // Ignore delayed Windows Chrome file lock on temp profile dir
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
