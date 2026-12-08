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

test("ideal dipole field is finite and has correct axial and equatorial directions @smoke", async ({ page }) => {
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

test("failed WebGL keeps the borderless fallback and resource links available @smoke", async ({ page }) => {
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
  await page.locator(".hero-actions .primary").click();
  expect(page.url()).toMatch(/\/(index\.html)?#courses$/);
  expect(page.url()).not.toContain("library.html");
  await expect(page.locator("#courses")).toBeInViewport();
  await page.locator(".collection-tile").first().click();
  await expect(page.locator(".resource")).toHaveCount(17);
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
  await page.locator(".hero-actions .primary").click();
  expect(page.url()).toMatch(/\/(index\.html)?#courses$/);
  expect(page.url()).not.toContain("library.html");
  await expect(page.locator("#courses")).toBeInViewport();
  await page.locator(".collection-tile").first().click();
  await expect(page.locator(".resource")).toHaveCount(17);
});


test("mobile camera maintains cinematic scale and centered framing across mobile viewports", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-ready", "true");

  // Query actual engine camera snapshots across responsive dimensions without duplicating math formulas
  const results = await page.evaluate(async () => {
    const { KineticHeroEngine } = await import("/src/hero/kineticHero.ts");

    const viewports = [
      { w: 320, h: 480, mobile: true },
      { w: 360, h: 480, mobile: true },
      { w: 375, h: 480, mobile: true },
      { w: 390, h: 480, mobile: true },
      { w: 430, h: 480, mobile: true },
      { w: 520, h: 480, mobile: true },
      { w: 600, h: 480, mobile: true },
      { w: 700, h: 480, mobile: true },
      { w: 768, h: 520, mobile: false },
      { w: 1024, h: 900, mobile: false },
      { w: 1440, h: 900, mobile: false },
      { w: 1920, h: 1080, mobile: false },
    ];

    const snapshots = [];
    for (const vp of viewports) {
      const parent = document.createElement("div");
      parent.className = "hero";
      const container = document.createElement("div");
      container.className = "hero-stage";
      container.style.width = `${vp.w}px`;
      container.style.height = `${vp.h}px`;
      parent.appendChild(container);
      document.body.appendChild(parent);

      const engine = new KineticHeroEngine(container);
      const snapshot = engine.getCameraSnapshot();
      snapshots.push({
        ...vp,
        distance: snapshot.distance,
        targetX: snapshot.targetX,
        targetY: snapshot.targetY,
        fov: snapshot.fov,
        aspect: snapshot.aspect,
        isMobile: snapshot.isMobile,
      });

      engine.dispose();
      parent.remove();
    }

    return snapshots;
  });

  // Verify mobile engine results: cinematic scale (7.8 to 13.0), NEVER regressed (>20)
  const mobileSnaps = results.filter(r => r.mobile);
  for (const s of mobileSnaps) {
    expect(s.isMobile).toBe(true);
    expect(s.distance).toBeGreaterThanOrEqual(7.75);
    expect(s.distance).toBeLessThanOrEqual(13.0);
    expect(s.targetX).toBe(0);
    expect(Math.abs(s.targetY)).toBeLessThanOrEqual(0.05);
    expect(Number.isFinite(s.distance)).toBe(true);
  }

  // Verify desktop engine results: unchanged main baseline (>700px)
  const desktopSnaps = results.filter(r => !r.mobile);
  for (const s of desktopSnaps) {
    expect(s.isMobile).toBe(false);
    expect(s.targetX).toBe(0.85);
    expect(s.targetY).toBe(0);
    expect(s.distance).toBeGreaterThanOrEqual(10.2);
  }
});

test("live home page hero stage initializes with active camera snapshot and rendered canvas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-motion", "running");

  const liveSnapshot = await page.evaluate(() => {
    const stage = document.querySelector(".hero-stage");
    return stage && stage.__heroSnapshot ? stage.__heroSnapshot() : null;
  });

  expect(liveSnapshot).not.toBeNull();
  expect(liveSnapshot.isMobile).toBe(true);
  expect(liveSnapshot.distance).toBeGreaterThanOrEqual(7.8);
  expect(liveSnapshot.distance).toBeLessThanOrEqual(12.0);
  expect(liveSnapshot.targetX).toBe(0);

  const canvas = page.locator(".hero-canvas");
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  expect(box.width).toBe(390);
  expect(box.height).toBeGreaterThanOrEqual(480);
});

test("mobile hero stage overlays copy without horizontal overflow or interaction blocking", async ({ page }) => {
  const testWidths = [320, 360, 375, 390, 430, 520, 600, 700];

  for (const width of testWidths) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(page.locator(".hero-stage")).toHaveAttribute("data-ready", "true");

    const layout = await page.evaluate(() => {
      const stage = document.querySelector(".hero-stage");
      const hero = document.querySelector(".hero");
      const stageStyle = stage ? window.getComputedStyle(stage) : null;
      const heroRect = hero ? hero.getBoundingClientRect() : null;
      const stageRect = stage ? stage.getBoundingClientRect() : null;

      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        pointerEvents: stageStyle?.pointerEvents,
        stageZIndex: stageStyle?.zIndex,
        stageHeight: stageRect?.height || 0,
        heroHeight: heroRect?.height || 0,
        stageCoversHero: stageRect && heroRect ? Math.abs(stageRect.height - heroRect.height) <= 2 : false,
      };
    });

    // 1. Zero document-level horizontal overflow
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth);

    // 2. Stage has pointer-events: none so copy/CTAs are fully clickable
    expect(layout.pointerEvents).toBe("none");
    expect(layout.stageZIndex).toBe("1");

    // 3. Stage covers full hero area as an immersive backdrop
    expect(layout.stageHeight).toBeGreaterThanOrEqual(480);
    expect(layout.stageCoversHero).toBe(true);

    // 4. Primary CTA is interactive and visible
    const primaryCta = page.locator(".hero-actions .primary");
    await expect(primaryCta).toBeVisible();
    await expect(primaryCta).toBeEnabled();
  }
});
