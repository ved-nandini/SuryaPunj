import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const IS_STAGING_PREVIEW = process.argv.includes('--staging-preview');
const CHROME_PATH =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = IS_STAGING_PREVIEW ? 4180 : 4179;
const CDP_PORT = IS_STAGING_PREVIEW ? 9230 : 9229;
const BASE_URL = `http://127.0.0.1:${PORT}`;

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

async function main() {
  if (!fs.existsSync(CHROME_PATH)) {
    throw new Error(`Chrome binary not found at ${CHROME_PATH}`);
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-cdp-'));
  const viteBin = path.resolve(process.cwd(), 'node_modules/vite/bin/vite.js');
  const viteArgs = IS_STAGING_PREVIEW
    ? [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort']
    : [viteBin, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'];
  const viteProc = spawn(
    process.execPath,
    viteArgs,
    {
      cwd: path.resolve(process.cwd()),
      env: IS_STAGING_PREVIEW
        ? process.env
        : { ...process.env, VITE_ENABLE_LOCAL_DEMO: 'true' },
      stdio: 'pipe',
    }
  );

  let chromeProc;
  let cdp;

  try {
    await waitForHttp(`${BASE_URL}/`);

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
    assert.ok(pageTarget?.webSocketDebuggerUrl, 'No CDP page target found');

    cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const navigateAndWait = async (urlPath) => {
      await cdp.send('Page.navigate', { url: `${BASE_URL}${urlPath}` });
      const deadline = Date.now() + 15000;
      while (Date.now() < deadline) {
        const ready = await cdp.evaluate(
          `Boolean(document.querySelector('[data-testid="desktop-primary-nav"]'))`
        );
        if (ready) return;
        await sleep(200);
      }
      const bodyText = await cdp.evaluate(`document.body?.innerText || ''`);
      throw new Error(`Timed out waiting for AppResponsiveShell on ${urlPath}. Body: ${bodyText}`);
    };

    const setViewport = async (width, height, mobile) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile,
      });
      await sleep(250);
    };

    // 1. 375px Mobile check
    await navigateAndWait('/');
    await setViewport(375, 812, true);
    const mobileState = await cdp.evaluate(`(() => {
      const desktop = document.querySelector('[data-testid="desktop-primary-nav"]');
      const mobile = document.querySelector('[data-testid="mobile-bottom-nav"]');
      const desktopStyle = getComputedStyle(desktop);
      const mobileStyle = getComputedStyle(mobile);
      const mobileRect = mobile.getBoundingClientRect();
      const contentWrapper = mobile.previousElementSibling;
      const contentPadBottom = parseFloat(getComputedStyle(contentWrapper).paddingBottom || '0');
      const footerNav = document.querySelector('footer nav');
      return {
        desktopDisplay: desktopStyle.display,
        mobileDisplay: mobileStyle.display,
        mobileTop: mobileRect.top,
        mobileBottom: mobileRect.bottom,
        mobileHeight: mobileRect.height,
        contentPadBottom,
        hasFooterNav: Boolean(footerNav),
      };
    })()`);
    assert.equal(mobileState.desktopDisplay, 'none', 'Desktop nav must be hidden at 375px');
    assert.notEqual(mobileState.mobileDisplay, 'none', 'Mobile bottom nav must be visible at 375px');
    assert.ok(mobileState.mobileHeight >= 48, 'Mobile bottom nav must have visible height');
    assert.ok(mobileState.mobileBottom >= 805, 'Mobile bottom nav must sit at bottom');
    assert.ok(
      mobileState.contentPadBottom >= mobileState.mobileHeight,
      'Content wrapper must reserve bottom clearance so content is not hidden behind fixed bottom bar'
    );
    assert.equal(mobileState.hasFooterNav, false);

    if (IS_STAGING_PREVIEW) {
      const bannerVisible = await cdp.evaluate(`(() => {
        const b = document.querySelector('[data-testid="staging-banner"]');
        const meta = document.querySelector('meta[name="robots"]');
        return {
          hasBanner: Boolean(b && b.getBoundingClientRect().height > 0 && /STAGING ENVIRONMENT/i.test(b.textContent || '')),
          robotsContent: meta?.getAttribute('content') || '',
        };
      })()`);
      assert.equal(bannerVisible.hasBanner, true, 'Staging banner must be visibly rendered in 375px mobile view');
      assert.equal(bannerVisible.robotsContent, 'noindex, nofollow');
    }

    // Test Mobile "More" drawer
    await cdp.evaluate(`(() => {
      const buttons = Array.from(document.querySelectorAll('[data-testid="mobile-bottom-nav"] button'));
      const moreBtn = buttons.find((b) => /More|अधिक/i.test(b.textContent || ''));
      moreBtn.click();
    })()`);
    await sleep(150);
    const drawerOpen = await cdp.evaluate(`Boolean(document.querySelector('[role="dialog"]'))`);
    assert.equal(drawerOpen, true, 'More drawer dialog must open on mobile');
    await cdp.evaluate(`document.querySelector('[aria-label="Close navigation menu"]').click()`);
    await sleep(150);
    const drawerClosed = await cdp.evaluate(`!document.querySelector('[role="dialog"]')`);
    assert.equal(drawerClosed, true, 'More drawer dialog must close');

    // 2. 768px Tablet check
    await setViewport(768, 1024, false);
    const tabletState = await cdp.evaluate(`(() => {
      const desktop = document.querySelector('[data-testid="desktop-primary-nav"]');
      const mobile = document.querySelector('[data-testid="mobile-bottom-nav"]');
      const headerRect = document.querySelector('header').getBoundingClientRect();
      const desktopRect = desktop.getBoundingClientRect();
      return {
        desktopDisplay: getComputedStyle(desktop).display,
        mobileDisplay: getComputedStyle(mobile).display,
        desktopInsideHeader: desktopRect.top >= headerRect.top && desktopRect.bottom <= headerRect.bottom,
        desktopHeight: desktopRect.height,
      };
    })()`);
    assert.equal(tabletState.desktopDisplay, 'flex', 'Desktop/tablet nav must render at 768px');
    assert.equal(tabletState.mobileDisplay, 'none', 'Mobile bottom nav must hide at 768px');
    assert.equal(tabletState.desktopInsideHeader, true, 'Primary nav must live inside top header');

    // 3. 1280px Desktop check + dropdowns + Escape + outside click + SEA route check
    await setViewport(1280, 800, false);
    const desktopState = await cdp.evaluate(`(() => {
      const desktop = document.querySelector('[data-testid="desktop-primary-nav"]');
      const mobile = document.querySelector('[data-testid="mobile-bottom-nav"]');
      return {
        desktopDisplay: getComputedStyle(desktop).display,
        mobileDisplay: getComputedStyle(mobile).display,
        desktopHeight: desktop.getBoundingClientRect().height,
      };
    })()`);
    assert.equal(desktopState.desktopDisplay, 'flex');
    assert.equal(desktopState.mobileDisplay, 'none');
    assert.ok(desktopState.desktopHeight > 0);

    // Karma dropdown toggle + Escape key handling
    await cdp.evaluate(`(() => {
      const btns = Array.from(document.querySelectorAll('[data-testid="desktop-primary-nav"] button'));
      btns.find((b) => /Karma|कर्मा/i.test(b.textContent || '')).click();
    })()`);
    await sleep(120);
    const karmaOpen = await cdp.evaluate(`(() => {
      const btn = Array.from(document.querySelectorAll('[data-testid="desktop-primary-nav"] button')).find((b) => /Karma|कर्मा/i.test(b.textContent || ''));
      return btn.getAttribute('aria-expanded');
    })()`);
    assert.equal(karmaOpen, 'true');

    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
    await sleep(120);
    const karmaClosed = await cdp.evaluate(`(() => {
      const btn = Array.from(document.querySelectorAll('[data-testid="desktop-primary-nav"] button')).find((b) => /Karma|कर्मा/i.test(b.textContent || ''));
      return btn.getAttribute('aria-expanded');
    })()`);
    assert.equal(karmaClosed, 'false');

    // Projects dropdown + outside click dismissal
    await cdp.evaluate(`(() => {
      const btns = Array.from(document.querySelectorAll('[data-testid="desktop-primary-nav"] button'));
      btns.find((b) => /Projects|प्रकल्प/i.test(b.textContent || '')).click();
    })()`);
    await sleep(120);
    const projectsOpen = await cdp.evaluate(`(() => {
      const btn = Array.from(document.querySelectorAll('[data-testid="desktop-primary-nav"] button')).find((b) => /Projects|प्रकल्प/i.test(b.textContent || ''));
      return btn.getAttribute('aria-expanded');
    })()`);
    assert.equal(projectsOpen, 'true');

    await cdp.evaluate(`document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
    await sleep(120);
    const projectsClosed = await cdp.evaluate(`(() => {
      const btn = Array.from(document.querySelectorAll('[data-testid="desktop-primary-nav"] button')).find((b) => /Projects|प्रकल्प/i.test(b.textContent || ''));
      return btn.getAttribute('aria-expanded');
    })()`);
    assert.equal(projectsClosed, 'false');

    // Check /segment/sea route in real desktop and mobile viewports
    await navigateAndWait('/segment/sea');
    const seaDesktopText = await cdp.evaluate(`document.body.innerText`);
    assert.ok(seaDesktopText.includes('MP Board'), 'SEA page should show MP Board foundation');
    assert.equal(
      await cdp.evaluate(`getComputedStyle(document.querySelector('[data-testid="mobile-bottom-nav"]')).display`),
      'none'
    );

    await setViewport(375, 812, true);
    assert.notEqual(
      await cdp.evaluate(`getComputedStyle(document.querySelector('[data-testid="mobile-bottom-nav"]')).display`),
      'none'
    );

    console.log(
      JSON.stringify(
        {
          browser: 'Chrome Headless CDP',
          viewportsVerified: ['375x812', '768x1024', '1280x800'],
          routesVerified: ['/', '/segment/sea'],
          status: 'ALL_PASSED',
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
      viteProc.kill();
    } catch {
      // ignore
    }
    await sleep(500);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch {
      // Windows Chrome lock cleanup best-effort
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
