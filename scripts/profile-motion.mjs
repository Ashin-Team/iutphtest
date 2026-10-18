// Chromium renderer CPU and RAF callback sampling, not a device FPS guarantee.
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const baseURL = process.argv[2] || 'http://127.0.0.1:3001';
const output = resolve(process.argv[3] || '.local/motion-evidence');
const width = Number(process.argv[4] || 1440);
const height = width <= 700 ? 844 : 900;
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const nativeFrame = window.requestAnimationFrame.bind(window);
    window.heroSamples = [];
    window.requestAnimationFrame = callback => nativeFrame(now => {
      const start = performance.now();
      callback(now);
      if (window.heroSamples.length < 600) window.heroSamples.push({ time: now, duration: performance.now() - start });
    });
  });
  await page.goto(baseURL);
  await page.waitForTimeout(1500);
  const client = await page.context().newCDPSession(page);
  await client.send('Performance.enable');
  const metrics = async () => Object.fromEntries((await client.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const profile = async () => {
    await page.evaluate(() => { window.heroSamples = []; });
    const before = await metrics();
    await page.waitForTimeout(5000);
    const after = await metrics();
    const samples = await page.evaluate(() => window.heroSamples);
    const duration = after.Timestamp - before.Timestamp;
    const deltas = {};
    for (const name of ['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration']) deltas[name] = after[name] - before[name];
    const costs = samples.map(s => s.duration).sort((a, b) => a - b);
    return {
      seconds: duration, rendererTaskPercent: deltas.TaskDuration / duration * 100,
      ...deltas, rafCallbacks: samples.length,
      callbackMedianMs: costs.length ? costs[Math.floor(costs.length * .5)] : 0,
      callbackP95Ms: costs.length ? costs[Math.floor(costs.length * .95)] : 0,
      jsHeapBytes: after.JSHeapUsedSize, domNodes: after.Nodes,
    };
  };
  await browser.startTracing(page, { path: resolve(output, 'home-trace.json'), categories: ['devtools.timeline', 'blink.user_timing', 'v8.execute'] });
  const active = await profile();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(200);
  const paused = await profile();
  await browser.stopTracing();
  const result = { environment: `Headless Chromium, Node 24 cloud Linux, ${width}x${height}; one five-second window per state`, active, paused };
  await writeFile(resolve(output, 'runtime-profile.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
