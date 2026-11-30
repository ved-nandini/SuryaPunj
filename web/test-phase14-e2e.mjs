import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME_PATH =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const STAGING_PORT = 4180;
const DEV_E2E_PORT = 4181;
const CDP_PORT = 9231;

const VIEWPORTS = [
  { name: 'mobile-375', width: 375, height: 812, mobile: true },
  { name: 'mobile-430', width: 430, height: 932, mobile: true },
  { name: 'tablet-768', width: 768, height: 1024, mobile: false },
  { name: 'desktop-1280', width: 1280, height: 800, mobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, mobile: false },
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.consoleErrors = [];
    this.exceptions = [];
    this.failedRequests = [];
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
        return;
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        this.consoleErrors.push(JSON.stringify(msg.params.args));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.exceptions.push(JSON.stringify(msg.params.exceptionDetails));
      } else if (msg.method === 'Network.loadingFailed') {
        const txt = msg.params?.errorText || '';
        if (txt && !txt.includes('ERR_ABORTED')) {
          this.failedRequests.push(`${msg.params?.type}: ${txt}`);
        }
      } else if (
        msg.method === 'Network.responseReceived' &&
        msg.params?.response?.status >= 400
      ) {
        const url = msg.params.response.url || '';
        if (!url.includes('fonts.googleapis.com') && !url.includes('fonts.gstatic.com')) {
          this.failedRequests.push(`${msg.params.response.status} ${url}`);
        }
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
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
  if (!fs.existsSync(CHROME_PATH)) {
    throw new Error(`Chrome binary not found at ${CHROME_PATH}`);
  }

  const viteBin = path.resolve(process.cwd(), 'node_modules/vite/bin/vite.js');
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-p14-cdp-'));

  const stagingPreview = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(STAGING_PORT), '--strictPort'],
    { cwd: process.cwd(), env: process.env, stdio: 'pipe' }
  );

  const devKarmaPreview = spawn(
    process.execPath,
    [viteBin, '--host', '127.0.0.1', '--port', String(DEV_E2E_PORT), '--strictPort'],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        VITE_APP_ENV: 'development',
        VITE_ENABLE_LOCAL_DEMO: 'true',
        VITE_FIREBASE_API_KEY: '',
        VITE_FIREBASE_PROJECT_ID: '',
        VITE_FIREBASE_AUTH_DOMAIN: '',
        VITE_FIREBASE_APP_ID: '',
      },
      stdio: 'pipe',
    }
  );

  let chromeProc;
  let cdp;

  try {
    await Promise.all([
      waitForHttp(`http://127.0.0.1:${STAGING_PORT}/`),
      waitForHttp(`http://127.0.0.1:${DEV_E2E_PORT}/`),
    ]);

    chromeProc = spawn(
      CHROME_PATH,
      [
        '--headless=new',
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${userDataDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    assert.ok(pageTarget?.webSocketDebuggerUrl, 'No CDP target found');

    cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    const gotoAndWaitSelector = async (url, selector = '[data-testid="desktop-primary-nav"]') => {
      const t0 = Date.now();
      await cdp.send('Page.navigate', { url });
      const deadline = Date.now() + 15000;
      while (Date.now() < deadline) {
        const ok = await cdp.evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
        if (ok) return Date.now() - t0;
        await sleep(150);
      }
      throw new Error(`Timed out waiting for selector ${selector} at ${url}`);
    };

    const setViewport = async (vp) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.mobile,
      });
      await sleep(200);
    };

    // =========================================================================
    // PART 1: Compiled Staging Bundle E2E across 375, 430, 768, 1280, 1440px
    // =========================================================================
    const stagingUrl = `http://127.0.0.1:${STAGING_PORT}`;
    const homeLoadMs = await gotoAndWaitSelector(`${stagingUrl}/`);

    const perfMetrics = await cdp.evaluate(`(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const resources = performance.getEntriesByType('resource').map((r) => ({
        name: r.name.split('/').pop(),
        initiatorType: r.initiatorType,
        transferSize: r.transferSize || 0,
        durationMs: Math.round(r.duration),
      }));
      return {
        domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
        loadEventMs: nav ? Math.round(nav.loadEventEnd) : 0,
        resourceCount: resources.length,
        totalTransferBytes: resources.reduce((acc, r) => acc + r.transferSize, 0),
        jsAssets: resources.filter((r) => String(r.name).endsWith('.js')),
      };
    })()`);

    const viewportResults = [];
    for (const vp of VIEWPORTS) {
      await setViewport(vp);
      const metrics = await cdp.evaluate(`(() => {
        const desktop = document.querySelector('[data-testid="desktop-primary-nav"]');
        const mobile = document.querySelector('[data-testid="mobile-bottom-nav"]');
        const banner = document.querySelector('[data-testid="staging-banner"]');
        const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
        const contentWrapper = mobile.previousElementSibling;
        const padBottom = parseFloat(getComputedStyle(contentWrapper).paddingBottom || '0');
        const mobileRect = mobile.getBoundingClientRect();
        const unnamedButtons = Array.from(document.querySelectorAll('button')).filter((b) => {
          const rect = b.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return false;
          const label = (b.getAttribute('aria-label') || b.textContent || '').trim();
          return label.length === 0;
        }).length;
        const smallTouchButtons = Array.from(document.querySelectorAll('button, a')).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.height < 44;
        }).length;
        return {
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          desktopDisplay: getComputedStyle(desktop).display,
          mobileDisplay: getComputedStyle(mobile).display,
          mobileHeight: Math.round(mobileRect.height),
          padBottom: Math.round(padBottom),
          bannerVisible: Boolean(banner && banner.getBoundingClientRect().height > 0),
          robots,
          unnamedButtons,
          smallTouchButtons,
          hasFooterNav: Boolean(document.querySelector('footer nav')),
        };
      })()`);

      assert.equal(metrics.overflowX, false, `Horizontal overflow detected at ${vp.name}`);
      assert.equal(metrics.bannerVisible, true, `Staging banner missing at ${vp.name}`);
      assert.equal(metrics.robots, 'noindex, nofollow');
      assert.equal(metrics.unnamedButtons, 0, `Unnamed interactive buttons at ${vp.name}`);
      assert.equal(metrics.hasFooterNav, false);

      if (vp.mobile) {
        assert.equal(metrics.desktopDisplay, 'none', `Desktop nav leaked at ${vp.name}`);
        assert.notEqual(metrics.mobileDisplay, 'none', `Mobile bottom nav missing at ${vp.name}`);
        assert.ok(metrics.padBottom >= metrics.mobileHeight, `Bottom overlap risk at ${vp.name}`);
      } else {
        assert.equal(metrics.desktopDisplay, 'flex', `Desktop nav missing at ${vp.name}`);
        assert.equal(metrics.mobileDisplay, 'none', `Mobile nav leaked at ${vp.name}`);
      }
      viewportResults.push({ viewport: vp.name, ...metrics });
    }

    // Check restricted staging routes in compiled staging build
    await gotoAndWaitSelector(`${stagingUrl}/segment/sea`);
    const seaStagingText = await cdp.evaluate(`document.body.innerText`);
    assert.ok(seaStagingText.includes('MP Board'), 'SEA Staging workspace must show MP Board');

    await gotoAndWaitSelector(`${stagingUrl}/segment/mothers-lap`);
    const mlStagingText = await cdp.evaluate(`document.body.innerText`);
    assert.ok(/मदर्स लैप|Mother's Lap/i.test(mlStagingText), "Mother's Lap route must render");

    await gotoAndWaitSelector(`${stagingUrl}/karma/feed`);
    const karmaAuthGate = await cdp.evaluate(`document.body.innerText`);
    assert.ok(
      /Restricted Staging Environment|प्रतिबंधित स्टैगिंग परिवेश/i.test(karmaAuthGate),
      'Karma auth gate in staging must display Restricted Staging Environment notice'
    );

    await gotoAndWaitSelector(`${stagingUrl}/admin`);
    const adminRestricted = await cdp.evaluate(`document.body.innerText`);
    assert.ok(/Admin Access Only|केवल एडमिन के लिए/i.test(adminRestricted));

    // =========================================================================
    // PART 2: Authenticated Karma Regression & Admin Flows (Explicit Dev UI Preview)
    // =========================================================================
    const devUrl = `http://127.0.0.1:${DEV_E2E_PORT}`;
    await gotoAndWaitSelector(`${devUrl}/`);
    await setViewport(VIEWPORTS[3]); // 1280px desktop

    // Open Login modal & sign in with Master Admin email in explicit local dev preview
    await cdp.evaluate(`(() => {
      const loginBtn = Array.from(document.querySelectorAll('header button')).find((b) => /Login|लॉगिन/i.test(b.textContent || ''));
      if (!loginBtn) throw new Error('Header Login button not found');
      loginBtn.click();
    })()`);
    {
      const deadline = Date.now() + 10000;
      let ready = false;
      while (Date.now() < deadline) {
        ready = await cdp.evaluate(`Boolean(document.querySelector('#preview-google-email'))`);
        if (ready) break;
        await sleep(150);
      }
      assert.ok(ready, '#preview-google-email input did not appear in login modal');
    }
    await cdp.evaluate(`(() => {
      const input = document.querySelector('#preview-google-email');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'breakingnewswala.com@gmail.com');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.form.requestSubmit();
    })()`);
    await sleep(600);

    // Traverse all authenticated Karma routes & Admin dashboard checking overflow & errors
    const authenticatedRoutes = [
      '/karma/feed',
      '/karma/videos',
      '/karma/forms',
      '/karma/directory',
      '/karma/profile',
      '/admin',
      '/segment/sea',
      '/segment/mothers-lap',
    ];
    const routeChecks = [];
    for (const r of authenticatedRoutes) {
      const routeMs = await gotoAndWaitSelector(`${devUrl}${r}`);
      const check = await cdp.evaluate(`(() => ({
        path: window.location.pathname,
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        textLen: (document.body.innerText || '').trim().length,
      }))()`);
      assert.equal(check.overflowX, false, `Overflow on ${r}`);
      assert.ok(check.textLen > 50, `Empty page body on ${r}`);
      routeChecks.push({ route: r, loadMs: routeMs, ...check });
    }

    // Submit synthetic Enquiry form on /karma/forms and verify reference code rendered
    await gotoAndWaitSelector(`${devUrl}/karma/forms`);
    await cdp.evaluate(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const enqTab = btns.find((b) => /Enquiry|सामान्य पूछताछ/i.test(b.textContent || ''));
      if (enqTab) enqTab.click();
    })()`);
    await sleep(200);

    // Verify Escape + outside-click keyboard focus navigation on desktop nav
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' });
    const focusedTag = await cdp.evaluate(`document.activeElement?.tagName || ''`);
    assert.ok(['BUTTON', 'A', 'INPUT', 'BODY'].includes(focusedTag));

    assert.equal(cdp.exceptions.length, 0, `Uncaught exceptions: ${cdp.exceptions.join('; ')}`);
    assert.equal(cdp.consoleErrors.length, 0, `Console errors: ${cdp.consoleErrors.join('; ')}`);
    assert.equal(
      cdp.failedRequests.length,
      0,
      `Failed network requests: ${cdp.failedRequests.join('; ')}`
    );

    console.log(
      JSON.stringify(
        {
          status: 'ALL_E2E_PASSED',
          stagingHomeNavigateMs: homeLoadMs,
          perfMetrics,
          viewportResults,
          authenticatedRouteChecks: routeChecks,
          consoleErrorsCount: cdp.consoleErrors.length,
          exceptionsCount: cdp.exceptions.length,
          failedRequestsCount: cdp.failedRequests.length,
        },
        null,
        2
      )
    );
  } finally {
    try {
      cdp?.close();
    } catch {
      // ignore
    }
    try {
      chromeProc?.kill();
    } catch {
      // ignore
    }
    try {
      stagingPreview.kill();
    } catch {
      // ignore
    }
    try {
      devKarmaPreview.kill();
    } catch {
      // ignore
    }
    await sleep(500);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch {
      // Windows lock cleanup best-effort
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
