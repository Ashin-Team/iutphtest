import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createAppServer } from '../dist-server/server/app.js';
import { loadConfig } from '../dist-server/server/config.js';

const outDir = resolve(process.env.SCREENSHOT_DIR || 'test-results/review-screenshots');
await mkdir(outDir, { recursive: true });

// Start local production server
const config = loadConfig({
  env: {
    NODE_ENV: 'production',
    HOST: '127.0.0.1',
    PORT: '0',
  },
  ignoreDotEnv: true,
  allowInsecureTestHttp: true,
});

const { server } = createAppServer({ config });
await new Promise((res) => server.listen(0, '127.0.0.1', res));
const baseURL = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({
  args: ['--no-sandbox'],
});

async function capture(options) {
  const {
    url,
    viewport,
    filename,
    isMobile = false,
    hasTouch = false,
    reducedMotion = 'no-preference',
    waitForSelector = '.course-hero-stage[data-ready="true"]',
    actions,
    clip,
  } = options;

  const context = await browser.newContext({
    baseURL,
    viewport,
    isMobile,
    hasTouch,
    reducedMotion,
  });
  const page = await context.newPage();
  await page.goto(url);

  if (waitForSelector) {
    try {
      await page.waitForSelector(waitForSelector, { timeout: 8000 });
    } catch {
      // proceed if timeout
    }
  }

  // Let fonts and rendering settle
  await page.waitForTimeout(600);

  if (actions) {
    await actions(page);
  }

  const outPath = resolve(outDir, filename);
  await page.screenshot({ path: outPath, clip });
  console.log(`Captured: ${filename} (${viewport.width}x${viewport.height})`);
  await context.close();
}

try {
  console.log('Capturing review screenshots matrix...');

  // 1. Optics Desktop Matrix
  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 1024, height: 768 },
    filename: 'optics-desktop-1024.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 1280, height: 800 },
    filename: 'optics-desktop-1280.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 1440, height: 900 },
    filename: 'optics-pilot-desktop.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 1920, height: 1080 },
    filename: 'optics-desktop-1920.png',
  });

  // 2. Optics Mobile Matrix
  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 320, height: 700 },
    isMobile: true,
    hasTouch: true,
    filename: 'optics-mobile-320.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 346, height: 716 },
    isMobile: true,
    hasTouch: true,
    filename: 'optics-mobile-346.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
    filename: 'optics-mobile-360.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    filename: 'optics-mobile-375.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    filename: 'optics-pilot-mobile.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 430, height: 932 },
    isMobile: true,
    hasTouch: true,
    filename: 'optics-mobile-430.png',
  });

  // 3. Tablet Transitions
  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 700, height: 1000 },
    filename: 'optics-tablet-700.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 768, height: 1024 },
    filename: 'optics-tablet-768.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 899, height: 1000 },
    filename: 'optics-tablet-899.png',
  });

  // 4. Reduced-Motion
  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    waitForSelector: '.course-hero-stage[data-motion="static"]',
    filename: 'optics-reduced-motion-desktop.png',
  });

  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    waitForSelector: '.course-hero-stage[data-motion="static"]',
    filename: 'optics-reduced-motion-mobile.png',
  });

  // 5. WebGL Fallback on Mobile
  {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') {
          throw new Error('WebGL disabled for screenshot');
        }
        return getContext.call(this, kind, ...args);
      };
    });
    await page.goto('/library.html?course=lab-optics');
    await page.waitForSelector('.course-static-fallback:not([hidden])', { timeout: 6000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: resolve(outDir, 'optics-fallback-mobile.png') });
    console.log('Captured: optics-fallback-mobile.png');
    await context.close();
  }

  // 6. Homepage Desktop & Mobile (Regression guards)
  await capture({
    url: '/',
    viewport: { width: 1440, height: 900 },
    waitForSelector: '.hero-stage[data-ready="true"]',
    filename: 'home-desktop.png',
  });

  await capture({
    url: '/',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    waitForSelector: '.hero-stage[data-ready="true"]',
    filename: 'home-mobile.png',
  });

  // 7. Text-Only Course (Modern Physics)
  await capture({
    url: '/library.html?course=modern-physics',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    waitForSelector: '.course-hero-text',
    filename: 'modern-physics-mobile.png',
  });

  // 8. Mobile Search Overlay
  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    waitForSelector: '.course-hero-stage[data-ready="true"]',
    actions: async (page) => {
      await page.click('#header-search-trigger');
      await page.waitForSelector('#search-modal:not([hidden])');
      await page.fill('#modal-search-input', 'اپتیک');
      await page.waitForTimeout(400);
    },
    filename: 'search-modal-mobile.png',
  });

  // 9. Resource list & download buttons
  await capture({
    url: '/library.html?course=lab-optics',
    viewport: { width: 1280, height: 900 },
    actions: async (page) => {
      const catalogEl = page.locator('#catalog-section');
      await catalogEl.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
    },
    filename: 'optics-resources.png',
  });

  console.log('All review screenshots captured successfully!');
} catch (err) {
  console.error('Failed capturing review screenshots:', err);
  process.exit(1);
} finally {
  await browser.close();
  await new Promise((res) => server.close(res));
}
