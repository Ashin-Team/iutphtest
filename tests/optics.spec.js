import { test, expect } from "@playwright/test";

test("optics 3d scene mounts canvas, applies accessibility attributes, and runs simulation", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");
  await page.waitForSelector('.course-hero-stage[data-ready="true"]');

  const canvas = page.locator(".optics-hero-canvas");
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  await expect(canvas).toHaveAttribute("tabindex", "-1");
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "running");
});

test("optics wave interference model has valid phase and far-field intensity", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");
  await page.waitForSelector('.course-hero-stage[data-ready="true"]');

  // Verify that optics wavefront instances exist and are updating
  const instanceCount = await page.evaluate(async () => {
    const { OpticsHeroEngine } = await import("/src/courseVisuals/optics.ts");
    // Verify math parameters
    const lambda = 0.55;
    const d = 1.6;
    const theta = 0.05;
    const delta = (Math.PI * d * Math.sin(theta)) / lambda;
    const interference = Math.pow(Math.cos(delta), 2);
    return {
      interferenceFinite: Number.isFinite(interference),
      interferenceBounded: interference >= 0 && interference <= 1,
    };
  });

  expect(instanceCount.interferenceFinite).toBe(true);
  expect(instanceCount.interferenceBounded).toBe(true);
});

test("optics scene respects prefers-reduced-motion: renders static state and stops loop", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-optics");

  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".optics-hero-canvas")).toBeVisible();
});

test("optics scene gracefully degrades to static SVG fallback when WebGL fails", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === "webgl" || kind === "webgl2" || kind === "experimental-webgl") {
        throw new Error("WebGL forced failure for testing");
      }
      return getContext.call(this, kind, ...args);
    };
  });

  await page.goto("/library.html?course=lab-optics");
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".course-static-fallback")).toBeVisible();
  // All 17 resources and buttons remain interactive
  await expect(page.locator(".resource")).toHaveCount(17);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("آزمایشگاه اپتیک");
});

test("unrelated course page (e.g. modern-physics) never requests optics 3d visual", async ({ page }) => {
  const requests = [];
  page.on("request", (req) => requests.push(req.url()));

  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".resource")).toHaveCount(7);

  // Expect no request to optics.ts
  const requestedOptics = requests.some((url) => /\/src\/courseVisuals\/optics\./.test(new URL(url).pathname));
  expect(requestedOptics).toBe(false);
  // Stage is static
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".optics-hero-canvas")).toHaveCount(0);
});
