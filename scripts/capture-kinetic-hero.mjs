import { chromium } from '@playwright/test';
import { mkdir, rename } from 'node:fs/promises';
import { resolve } from 'node:path';

const baseURL = process.argv[2] || 'http://127.0.0.1:5173';
const outputDir = resolve(process.argv[3] || '.local/kinetic-hero-evidence');
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ['--no-sandbox'],
});

async function captureScreenshots() {
  console.log('Capturing responsive screenshots...');
  const viewports = [
    { name: 'mobile-320', width: 320, height: 667 },
    { name: 'mobile-360', width: 360, height: 667 },
    { name: 'mobile-375', width: 375, height: 667 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'mobile-430', width: 430, height: 932 },
    { name: 'tablet-700', width: 700, height: 900 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'tablet-1024', width: 1024, height: 768 },
    { name: 'desktop-1280', width: 1280, height: 800 },
    { name: 'desktop-1440', width: 1440, height: 900 },
    { name: 'desktop-1920', width: 1920, height: 1080 },
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    await page.goto(baseURL);
    await page.waitForFunction(() => document.querySelector('.hero-stage')?.dataset.ready === 'true');
    await page.waitForTimeout(1300);
    await page.screenshot({ path: resolve(outputDir, `hero-${vp.name}.png`), fullPage: false });
    await context.close();
  }

  // Temporal captures on Desktop 1440 at t=0.2s, 1.5s, 5s
  console.log('Capturing temporal sequence at 1440x900...');
  const temporalContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await temporalContext.newPage();
  await page.goto(baseURL);
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(outputDir, 'hero-desktop-t0.2s.png') });
  await page.waitForTimeout(1300);
  await page.screenshot({ path: resolve(outputDir, 'hero-desktop-t1.5s.png') });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: resolve(outputDir, 'hero-desktop-t5.0s.png') });

  // Pointer interaction capture
  console.log('Capturing pointer interaction states...');
  await page.mouse.move(700, 300);
  await page.waitForTimeout(400);
  await page.screenshot({ path: resolve(outputDir, 'hero-interaction-hover.png') });

  // Dipole flip / morph capture
  await page.locator('.hero-polarity-btn').click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: resolve(outputDir, 'hero-interaction-morph.png') });
  await temporalContext.close();

  // Reduced motion screenshot
  console.log('Capturing reduced motion...');
  const rmContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rmPage = await rmContext.newPage();
  await rmPage.goto(baseURL);
  await rmPage.waitForTimeout(500);
  await rmPage.screenshot({ path: resolve(outputDir, 'hero-reduced-motion.png') });
  await rmContext.close();

  const fallbackContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const fallbackPage = await fallbackContext.newPage();
  await fallbackPage.route(/\/src\/hero\/kineticHero\.ts/, route => route.abort());
  await fallbackPage.goto(baseURL);
  await fallbackPage.waitForTimeout(1400);
  await fallbackPage.screenshot({ path: resolve(outputDir, 'hero-static-fallback.png') });
  await fallbackContext.close();

  console.log('All visual screenshots saved to ' + outputDir);
}

async function recordVideo() {
  console.log('Recording desktop interaction video (15s)...');
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: outputDir, size: { width: 1440, height: 900 } }
  });
  const page = await context.newPage();
  await page.goto(baseURL);
  await page.waitForTimeout(1800); // Initial reveal
  await page.mouse.move(750, 320); // Mouse move across sculpture
  await page.waitForTimeout(1500);
  await page.mouse.move(600, 240);
  await page.waitForTimeout(1500);
  await page.locator('.hero-polarity-btn').click();
  await page.waitForTimeout(2000);
  await page.mouse.move(100, 100); // Leave canvas
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.scrollTo({ top: 380, behavior: 'smooth' })); // Scroll down
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); // Scroll up
  await page.waitForTimeout(2000);
  const video = page.video();
  await context.close();
  if (video) {
    const videoPath = await video.path();
    await rename(videoPath, resolve(outputDir, 'kinetic-hero-desktop.webm'));
    console.log('Video saved to ' + resolve(outputDir, 'kinetic-hero-desktop.webm'));
  }
}

try {
  if (!process.argv.includes('--video-only')) await captureScreenshots();
  await recordVideo();
} catch (err) {
  console.error('Error during evidence capture:', err);
  process.exitCode = 1;
} finally {
  await browser.close();
}
