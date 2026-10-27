import { test, expect } from "@playwright/test";

test("dipole reversal rotates through a finite midpoint and reaches both polarities", async ({ page }) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { DipoleFieldModel } = await import("/src/hero/field.ts");
    const model = new DipoleFieldModel();
    const start = model.dipoleMoment.clone();
    const sample = () => ({
      length: model.dipoleMoment.length(),
      finite: [model.dipoleMoment.x, model.dipoleMoment.y, model.dipoleMoment.z].every(Number.isFinite),
    });
    model.toggleDipoleOrientation();
    model.update(0.45, 0);
    const middle = { ...sample(), dot: model.dipoleMoment.dot(start) };
    model.update(0.45, 0);
    const firstEnd = model.dipoleMoment.dot(start);
    model.toggleDipoleOrientation();
    model.update(0.9, 0);
    return { middle, firstEnd, secondEnd: model.dipoleMoment.dot(start), end: sample() };
  });
  expect(result.middle.finite).toBe(true);
  expect(result.middle.length).toBeCloseTo(1, 5);
  expect(Math.abs(result.middle.dot)).toBeLessThan(0.02);
  expect(result.firstEnd).toBeCloseTo(-1, 5);
  expect(result.secondEnd).toBeCloseTo(1, 5);
  expect(result.end.finite).toBe(true);

  const polarity = page.getByRole("button", { name: "تغییر جهت میدان مغناطیسی" });
  const pause = page.locator(".hero-pause-btn");
  await expect(page.locator(".hero-canvas")).toHaveAttribute("tabindex", "-1");
  await polarity.focus();
  await page.keyboard.press("Enter");
  await pause.focus();
  await page.keyboard.press("Space");
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Space");
  await expect(pause).toHaveAttribute("aria-pressed", "false");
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
  await expect(page.locator(".hero-fallback")).toBeVisible();
  await expect(page.locator(".hero-canvas")).toHaveCount(0);
  await expect(page.locator(".hero-pause-btn")).toBeDisabled();
  await expect(page.locator(".hero-polarity-btn")).toBeDisabled();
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
  await expect(page.locator(".hero-fallback")).toBeVisible();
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
  await expect(page.locator(".hero-fallback")).toBeVisible();
  expect(await page.locator(".hero-controls button").evaluateAll(buttons => buttons.every(button => button.disabled))).toBe(true);
  await page.getByRole("link", { name: /مشاهده منابع و فایل‌ها/ }).click();
  await expect(page.locator(".resource")).toHaveCount(86);
});
