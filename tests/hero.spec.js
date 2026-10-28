import { test, expect } from "@playwright/test";

test("pointer displacement stays bounded and returns to the original position", async ({ page }) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { pointerPosition } = await import("/src/hero/kineticHero.ts");
    const { Vector3 } = await import("/node_modules/three/build/three.module.js");
    const base = new Vector3(4, 2, 0), target = new Vector3(), direction = new Vector3();
    const distance = (pointer, active) => {
      pointerPosition(base, pointer, active, target, direction);
      return target.distanceTo(base);
    };
    return [distance(new Vector3(4.1, 2, 0), true), distance(new Vector3(2, 2, 0), true), distance(base, true), distance(base, false)];
  });
  expect(result[0]).toBeGreaterThan(result[1]);
  expect(result[0]).toBeLessThanOrEqual(0.12);
  expect(result[2]).toBe(0);
  expect(result[3]).toBe(0);
});

test("ideal dipole field is finite and has correct axial and equatorial directions", async ({ page }) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { DipoleFieldModel } = await import("/src/hero/field.ts");
    const THREE = await import("/node_modules/three/build/three.module.js");
    const model = new DipoleFieldModel();
    const b = point => { const out = new THREE.Vector3(); model.calculateField(new THREE.Vector3(...point), 0, out); return [out.x,out.y,out.z]; };
    return { axis: b([0,2,0]), equator: b([2,0,0]), sample: b([2.7*Math.sin(.36)**3,2.7*Math.sin(.36)**2*Math.cos(.36),0]) };
  });
  expect(result.axis[1]).toBeGreaterThan(.99);
  expect(result.equator[1]).toBeLessThan(-.99);
  expect(result.sample.every(Number.isFinite)).toBe(true);
  expect(await page.locator(".hero-controls, .hero-pause-btn, .hero-polarity-btn").count()).toBe(0);
  expect(await page.locator(".hero-fallback").count()).toBe(0);
  await expect(page.locator(".hero-canvas")).toHaveAttribute("tabindex", "-1");
});

test("failed WebGL keeps the borderless fallback and resource links available", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === "webgl" || kind === "webgl2" || kind === "experimental-webgl") {
        throw new Error("WebGL disabled for fallback check");
      }
      return getContext.call(this, kind, ...args);
    };
  });
  await page.goto("/");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".hero-fallback")).toHaveCount(0);
  await expect(page.locator(".hero-canvas")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: /مشاهده منابع و فایل‌ها/ }).click();
  await expect(page.locator(".resource")).toHaveCount(86);
});

test("context loss restores one canvas without duplicating the field", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-ready", "true");
  const hasExtension = await page.evaluate(() => {
    const canvas = document.querySelector(".hero-canvas");
    const gl = canvas?.getContext("webgl2") || canvas?.getContext("webgl");
    const extension = gl?.getExtension("WEBGL_lose_context");
    if (!extension) return false;
    window.heroContextExtension = extension;
    extension.loseContext();
    return true;
  });
  test.skip(!hasExtension, "Chromium does not expose WEBGL_lose_context in this environment");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-motion", "context-lost");
  await expect(page.locator(".hero-fallback")).toHaveCount(0);
  await page.evaluate(() => window.heroContextExtension.restoreContext());
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-motion", "running", { timeout: 5000 });
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".hero-canvas")).toHaveCount(1);
});

test("library page never requests the dynamically loaded hero renderer", async ({ page }) => {
  const requests = [];
  page.on("request", request => requests.push(request.url()));
  await page.goto("/library.html");
  await expect(page.locator(".resource")).toHaveCount(86);
  expect(requests.some(url => /\/src\/hero\/(?:index|kineticHero)\./.test(new URL(url).pathname) || /(?:^|\/)three(?:\/|\.|$)/i.test(new URL(url).pathname))).toBe(false);
});

test("a failed hero module leaves static art and disables unavailable controls", async ({ page }) => {
  await page.route(/\/src\/hero\/kineticHero\.ts/, route => route.abort());
  await page.goto("/");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".hero-fallback")).toHaveCount(0);
  expect(await page.locator(".hero-controls, .hero-pause-btn, .hero-polarity-btn").count()).toBe(0);
  await page.getByRole("link", { name: /مشاهده منابع و فایل‌ها/ }).click();
  await expect(page.locator(".resource")).toHaveCount(86);
});
