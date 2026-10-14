import { test, expect } from "@playwright/test";

test.use({ reducedMotion: "no-preference" });
const geometry = page => page.locator('[data-wave-path]').first().getAttribute('d');
const stability = async page => {
  const before = await geometry(page);
  // A paused scene must remain unchanged over several possible frame intervals.
  await page.waitForTimeout(180);
  expect(await geometry(page)).toBe(before);
};
const response = {
  ok: true, configured: true,
  resources: ['manual', ...Array.from({ length: 9 }, (_, i) => `report-${i + 1}`)]
    .map((id, i) => ({ id, available: i < 2, status: i < 2 ? 'available' : 'missing', message: 'این فایل در مخزن یافت نشد.' })),
};

test('home: perceptible entrance samples, changing geometry, local assets, accessible scene', async ({ page }) => {
  const errors = [], external = [], failures = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', req => { if (!new URL(req.url()).hostname.match(/^(127\.0\.0\.1|localhost)$/)) external.push(req.url()); });
  page.on('response', res => { if (res.status() >= 400) failures.push(res.url()); });
  await page.goto('/');
  const heading = page.locator('.hero h1');
  const samples = await heading.evaluate(element => {
    const animation = element.getAnimations()[0];
    if (!animation) throw new Error('No heading entrance animation');
    animation.pause();
    return [110, 260, 450, 880].map(time => {
      animation.currentTime = time;
      const style = getComputedStyle(element);
      return { opacity: Number(style.opacity), y: new DOMMatrix(style.transform).m42 };
    });
  });
  expect(samples[0].y).toBeGreaterThan(18);
  expect(samples[0].opacity).toBeLessThan(.5);
  expect(samples[1].y).toBeLessThan(samples[0].y);
  expect(samples[2].opacity).toBeGreaterThan(samples[1].opacity);
  expect(samples[3].y).toBe(0);
  await heading.evaluate(e => e.getAnimations().forEach(a => a.finish()));
  await expect(page.locator('.wave-scene')).toHaveAccessibleName('طرح نمادین تداخل موج‌های فیروزه‌ای و بنفش');
  await expect(page.locator('.wave-scene')).toHaveAttribute('data-motion', 'running');
  const first = await geometry(page);
  await page.waitForTimeout(650);
  const later = await geometry(page);
  const ys = d => d.trim().split(' ').map(point => Number(point.split(',')[1]));
  expect(Math.max(...ys(later).map((y, i) => Math.abs(y - ys(first)[i])))).toBeGreaterThan(15);
  await expect(heading).toHaveCSS('opacity', '1');
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
  expect(failures).toEqual([]);
});

test('wave lifecycle: offscreen and hidden pause; returning resumes with bounded phase', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 260 });
  await page.goto('/');
  const scene = page.locator('.wave-scene');
  await expect(scene).toHaveAttribute('data-motion', 'running');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(scene).toHaveAttribute('data-motion', 'paused');
  await stability(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(scene).toHaveAttribute('data-motion', 'running');
  const offscreen = await geometry(page);
  await expect.poll(() => geometry(page)).not.toBe(offscreen);
  // Headless Chromium does not consistently background tabs. Drive its native
  // visibility event with a deterministic hidden getter, without a debug API.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(scene).toHaveAttribute('data-motion', 'paused');
  await stability(page);
  const hidden = await geometry(page);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(scene).toHaveAttribute('data-motion', 'running');
  await expect.poll(() => geometry(page)).not.toBe(hidden);
});

test('reduced motion before load and during session; static fallback without observers', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const scene = page.locator('.wave-scene');
  await expect(scene).toHaveAttribute('data-motion', 'paused');
  await stability(page);
  await expect(page.locator('.hero h1')).toHaveCSS('opacity', '1');
  await expect(page.locator('.collection-tile')).toHaveCSS('opacity', '1');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(scene).toHaveAttribute('data-motion', 'running');
  const first = await geometry(page);
  await expect.poll(() => geometry(page)).not.toBe(first);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(scene).toHaveAttribute('data-motion', 'paused');
  await stability(page);
  await page.goto('/library.html');
  expect(await page.locator('#catalog').evaluate(e => e.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(page.locator('.resource')).toHaveCount(10);
  await page.addInitScript(() => { window.IntersectionObserver = undefined; Element.prototype.animate = undefined; });
  await page.goto('/');
  await expect(page.locator('.wave-scene[role="img"]')).toBeVisible();
  await expect(page.locator('.collection-tile')).toHaveCSS('opacity', '1');
});

for (const latency of [0, 150, 650, 'error']) {
  test(`catalog: ${latency}ms availability preserves entrance nodes and focus`, async ({ page }) => {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/api/resources', async route => {
      await gate;
      if (latency === 'error') await route.fulfill({ status: 503, body: '{}' });
      else await route.fulfill({ json: response });
    });
    await page.goto('/library.html');
    const initial = await page.locator('.resource-section').first().evaluate(e => {
      window.initialSection = e;
      window.initialAnimation = e.getAnimations()[0];
      window.initialAnimations = [...document.querySelectorAll(".resource-section")].flatMap(section => section.getAnimations());
      return !!window.initialAnimation;
    });
    expect(initial).toBe(true);
    await page.locator('#search').focus();
    if (typeof latency === 'number' && latency) await page.waitForTimeout(latency);
    release();
    if (latency !== 'error') await expect(page.locator('.download:not(:disabled)')).toHaveCount(2);
    else await expect(page.locator('.download:disabled')).toHaveCount(10);
    expect(await page.locator('.resource-section').first().evaluate(e => e === window.initialSection)).toBe(true);
    await expect(page.locator('#search')).toBeFocused();
    await page.evaluate(() => Promise.all(window.initialAnimations.map(a => a.finished)));
    expect(await page.locator('#catalog').evaluate(e => e.getAnimations({ subtree: true }).filter(a => a.effect.target.classList.contains('resource-section')).length)).toBe(0);
    await page.locator('#search').fill('فرانك');
    await expect(page.locator('.report-row')).toHaveCount(2);
    expect(await page.locator('#catalog').evaluate(e => e.getAnimations({ subtree: true }).filter(a => a.effect.target.classList.contains('resource-section')).length)).toBe(0);
  });
}

test('input during mount wins; delayed availability applies only to current filtered rows', async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/api/resources', async route => { await gate; await route.fulfill({ json: response }); });
  await page.goto('/library.html');
  const search = page.locator('#search');
  for (const text of ['ف', 'فر', 'فران', 'فرانك']) await search.fill(text);
  await expect(page.locator('.report-row')).toHaveCount(2);
  release();
  await expect(page.locator('.download')).toHaveCount(2);
  await expect(search).toBeFocused();
  for (const [category, count] of [['manual', 0], ['report', 2], ['all', 2]]) {
    const button = page.locator(`[data-category="${category}"]`);
    await button.focus(); await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.resource')).toHaveCount(count);
  }
  await search.fill('ناشناخته_xyz');
  await expect(page.locator('.empty')).toBeVisible();
  await page.locator('#reset').click();
  await expect(page.locator('.resource')).toHaveCount(10);
  await expect(search).toBeFocused();
  await page.goto('/');
  await page.locator('.hero-actions .primary').click();
  await expect(page.locator('.resource')).toHaveCount(10);
  await page.goBack();
  await expect(page.locator('.wave-scene')).toHaveAttribute('data-motion', 'running');
});

test('download checking feedback and error recovery keep rows steady and keyboard focus usable', async ({ page }) => {
  await page.route('**/api/resources', route => route.fulfill({ json: response }));
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/api/download/manual/check', async route => {
    await gate;
    await route.fulfill({ status: 503, json: { ok: false, status: 'upstream_error', message: 'خطا در دریافت فایل از مخزن.' } });
  });
  await page.goto('/library.html');
  await page.locator('.manual .download').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('.manual .download')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#download-feedback')).toHaveAttribute('role', 'status');
  expect(await page.locator('#catalog').evaluate(e => e.getAnimations({ subtree: true }).filter(a => a.effect.target.classList.contains('resource-section')).length)).toBeLessThanOrEqual(2);
  release();
  await expect(page.locator('#download-feedback')).toHaveAttribute('role', 'alert');
  await expect(page.locator('.manual .download')).toBeEnabled();
  await expect(page.locator('.manual .download')).toBeFocused();
});

test('keyboard skip link, focus and mobile touch scrolling', async ({ browser, page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.site-header .brand')).toBeFocused();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' });
  const mobile = await context.newPage();
  await mobile.goto('http://127.0.0.1:5173/');
  await expect(mobile.locator('.wave-scene')).toHaveAttribute('data-motion', 'running');
  await expect(mobile.locator('.header-inner nav [aria-current]')).toHaveCSS('color', 'rgb(118, 220, 238)');
  await mobile.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mobile.locator('.collection-tile').tap();
  await expect(mobile.locator('.resource')).toHaveCount(10);
  await context.close();
});

test('wave removal disposes the scene loop', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.wave-scene')).toHaveAttribute('data-motion', 'running');
  await page.evaluate(() => {
    window.removedScene = document.querySelector('.wave-scene');
    window.removedScene.remove();
  });
  await expect.poll(() => page.evaluate(() => window.removedScene.dataset.motion)).toBe('disposed');
});

test('immediate availability before first paint never remounts catalog sections', async ({ page }) => {
  await page.addInitScript(() => {
    window.catalogMounts = 0;
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node instanceof Element && node.matches('.resource-section')) window.catalogMounts++;
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.route('**/api/resources', route => route.fulfill({ json: response }));
  await page.goto('/library.html');
  await expect(page.locator('.download:not(:disabled)')).toHaveCount(2);
  expect(await page.evaluate(() => window.catalogMounts)).toBe(2);
  await page.locator('.resource-section').first().evaluate(element => {
    const animation = element.getAnimations()[0];
    if (!animation) throw new Error('Fast response lost catalog entrance');
    animation.pause();
    animation.currentTime = 180;
  });
  const sample = await page.locator('.resource-section').first().evaluate(e => new DOMMatrix(getComputedStyle(e).transform).m42);
  expect(sample).toBeGreaterThan(12);
});
