import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const candidate = process.argv[2] || 'A';
const prefix = process.argv[3] || `candidate-${candidate.toLowerCase()}`;
const baseURL = process.argv[4] || 'http://127.0.0.1:5173';

const outDirLocal = resolve('.local/hero-audit');
const outDirBrain = resolve('C:/Users/kings/.gemini/antigravity/brain/5b14175b-a4ff-432e-8326-69d9226a3f85/screenshots');

await mkdir(outDirLocal, { recursive: true });
await mkdir(outDirBrain, { recursive: true });

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ['--no-sandbox'],
});

async function saveScreenshot(page, filename, options = {}) {
  const p1 = resolve(outDirLocal, filename);
  const p2 = resolve(outDirBrain, filename);
  await page.screenshot({ path: p1, ...options });
  await page.screenshot({ path: p2, ...options });
  console.log(`Saved: ${filename}`);
}

const targetURL = candidate ? `/?candidate=${candidate}` : '/';

try {
  // 1. Desktop 1440x900 neutral
  {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    await page.goto(targetURL);
    await page.waitForSelector('.hero-stage[data-ready="true"]');
    await page.waitForTimeout(1500); // let entrance animation finish
    await saveScreenshot(page, `${prefix}-desktop-1440-neutral.png`);

    // Hero section crop
    const heroSection = page.locator('.hero');
    await heroSection.screenshot({ path: resolve(outDirLocal, `${prefix}-hero-crop.png`) });
    await heroSection.screenshot({ path: resolve(outDirBrain, `${prefix}-hero-crop.png`) });

    // Mouse interaction frame: hover over the hero stage
    await page.mouse.move(750, 380);
    await page.waitForTimeout(400);
    await saveScreenshot(page, `${prefix}-desktop-1440-mouse.png`);

    // Motion frame after 2.5s
    await page.mouse.move(0, 0);
    await page.waitForTimeout(2500);
    await saveScreenshot(page, `${prefix}-desktop-1440-motion-later.png`);

    await context.close();
  }

  // 2. Desktop 1920x1080
  {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1920, height: 1080 },
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    await page.goto(targetURL);
    await page.waitForSelector('.hero-stage[data-ready="true"]');
    await page.waitForTimeout(1500);
    await saveScreenshot(page, `${prefix}-desktop-1920.png`);
    await context.close();
  }

  // 3. Mobile 390x844
  {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    await page.goto(targetURL);
    await page.waitForSelector('.hero-stage[data-ready="true"]');
    await page.waitForTimeout(1500);
    await saveScreenshot(page, `${prefix}-mobile-390.png`);
    await context.close();
  }

  // 4. Reduced-motion state 1440x900
  {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(targetURL);
    await page.waitForSelector('.hero-stage[data-motion="static"]');
    await page.waitForTimeout(1000);
    await saveScreenshot(page, `${prefix}-reduced-motion.png`);
    await context.close();
  }

  console.log(`All snapshots saved for candidate: ${candidate}`);
} catch (err) {
  console.error('Error capturing snapshots:', err);
  process.exit(1);
} finally {
  await browser.close();
}
