// Run after npm run build with a local server running. Artifacts stay outside Git.
import { chromium } from '@playwright/test';
import { mkdir, rename } from 'node:fs/promises';
import { resolve } from 'node:path';

const baseURL = process.argv[2] || 'http://127.0.0.1:3001';
const output = resolve(process.argv[3] || '.local/motion-evidence');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ['--no-sandbox'],
});

async function record(name, mobile, action) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const context = await browser.newContext({
    baseURL, viewport, reducedMotion: 'no-preference',
    ...(mobile ? { isMobile: true, hasTouch: true } : {}),
    recordVideo: { dir: output, size: viewport },
  });
  const page = await context.newPage();
  await action(page);
  const video = page.video();
  await context.close();
  await rename(await video.path(), resolve(output, `${name}.webm`));
}

try {
  await Promise.all([
    record('home-desktop', false, async page => {
      await page.goto('/');
      await page.waitForTimeout(1800);
      await page.screenshot({ path: resolve(output, 'after-home-desktop.png'), fullPage: true });
      await page.waitForTimeout(3200);
      await page.locator('.hero-actions .primary').hover();
      await page.waitForTimeout(1800);
      await page.locator('.collection-tile').hover();
      await page.waitForTimeout(2500);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
      await page.waitForTimeout(3500);
    }),
    record('home-mobile', true, async page => {
      await page.goto('/');
      await page.waitForTimeout(1800);
      await page.screenshot({ path: resolve(output, 'after-home-mobile.png'), fullPage: true });
      await page.waitForTimeout(4000);
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }));
      await page.waitForTimeout(2500);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
      await page.waitForTimeout(4000);
    }),
    record('library-desktop', false, async page => {
      // Safe presentation fixtures: the check deliberately fails. No live share or fake transfer success.
      await page.route('**/api/resources', route => route.fulfill({ json: {
        ok: true, configured: true,
        resources: ['manual', ...Array.from({ length: 9 }, (_, i) => `report-${i + 1}`)]
          .map((id, i) => ({ id, available: i < 2, status: i < 2 ? 'available' : 'missing', message: 'این فایل در مخزن یافت نشد.' })),
      } }));
      await page.route('**/api/download/manual/check', async route => {
        await new Promise(resolve => setTimeout(resolve, 1500));
        await route.fulfill({ status: 503, json: { ok: false, status: 'upstream_error', message: 'خطا در دریافت فایل از مخزن.' } });
      });
      await page.goto('/library.html');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: resolve(output, 'after-library-desktop.png'), fullPage: true });
      await page.locator('[data-category="report"]').click();
      await page.waitForTimeout(1000);
      await page.locator('#search').pressSequentially('فرانك', { delay: 160 });
      await page.waitForTimeout(1000);
      await page.locator('#search').fill('ناشناخته_xyz');
      await page.waitForTimeout(1000);
      await page.locator('#reset').click();
      await page.waitForTimeout(1000);
      await page.locator('.manual .download').click();
      await page.waitForTimeout(2000);
      await page.locator('.report-row').nth(1).hover();
      await page.waitForTimeout(2000);
    }),
  ]);
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  await page.screenshot({ path: resolve(output, 'reduced-motion.png'), fullPage: true });
  await context.close();
  console.log(`Evidence saved in ${output}`);
} finally {
  await browser.close();
}
