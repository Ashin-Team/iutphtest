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


test("calculateCameraFit keeps dipole sculpture within NDC bounds across mobile viewports, candidates, and motion phases", async ({ page }) => {
  await page.goto("/");
  const results = await page.evaluate(async () => {
    const { calculateCameraFit } = await import("/src/hero/kineticHero.ts");
    const { generateShellInstances, createTaperedFinGeometry } = await import("/src/hero/geometry.ts");
    const THREE = await import("/node_modules/three/build/three.module.js");

    const viewports = [
      { w: 320, h: 844 },
      { w: 360, h: 844 },
      { w: 375, h: 844 },
      { w: 390, h: 844 },
      { w: 430, h: 844 },
      { w: 520, h: 844 },
      { w: 600, h: 844 },
      { w: 700, h: 844 },
      { w: 390, h: 640 },
      { w: 390, h: 932 },
    ];

    const candidates = ["A", "B", "C"];
    const geom = createTaperedFinGeometry();
    const posAttr = geom.getAttribute("position");
    const localVerts = [];
    for (let i = 0; i < posAttr.count; i++) {
      localVerts.push(new THREE.Vector3(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)));
    }

    const testRuns = [];
    const dummy = new THREE.Object3D();
    const tempV = new THREE.Vector3();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

    for (const vp of viewports) {
      for (const cand of candidates) {
        const isMobileQuality = vp.w <= 520;
        const instances = generateShellInstances(cand, isMobileQuality);
        const fit = calculateCameraFit(vp.w, vp.h, cand, 38);
        camera.fov = fit.fov;
        camera.aspect = fit.aspect;
        camera.updateProjectionMatrix();

        const motionCases = [
          { name: "static", px: 0, py: 0, pz: 0, pulse: 1.0 },
          { name: "drift-max", px: 0.14, py: 0.08, pz: 0.11, pulse: 1.035 },
          { name: "drift-min", px: -0.14, py: -0.08, pz: -0.11, pulse: 1.035 },
          { name: "drift-x", px: 0.14, py: -0.08, pz: 0.11, pulse: 1.035 },
        ];

        for (const mc of motionCases) {
          camera.position.set(
            fit.camPos.x + mc.px,
            fit.camPos.y + mc.py,
            fit.camPos.z + mc.pz,
          );
          camera.lookAt(fit.targetX, fit.targetY, 0);
          camera.updateMatrixWorld();

          let minX = Infinity, maxX = -Infinity;
          let minY = Infinity, maxY = -Infinity;
          let clippedCount = 0;
          let totalVerts = 0;

          for (const fin of instances) {
            const wavePos = tempV.copy(fin.basePos).multiplyScalar(mc.pulse);
            dummy.position.copy(wavePos);
            dummy.quaternion.copy(fin.baseQuat);
            dummy.scale.copy(fin.scale);
            dummy.updateMatrix();

            for (const lv of localVerts) {
              const worldV = lv.clone().applyMatrix4(dummy.matrix);
              const ndc = worldV.project(camera);
              totalVerts++;
              if (ndc.x < minX) minX = ndc.x;
              if (ndc.x > maxX) maxX = ndc.x;
              if (ndc.y < minY) minY = ndc.y;
              if (ndc.y > maxY) maxY = ndc.y;
              if (Math.abs(ndc.x) > 1.0 || Math.abs(ndc.y) > 1.0) {
                clippedCount++;
              }
            }
          }

          testRuns.push({
            vp: `${vp.w}x${vp.h}`,
            cand,
            motion: mc.name,
            minX, maxX, minY, maxY,
            clippedCount,
            totalVerts,
          });
        }
      }
    }

    // Also test old naive fit to verify that it fails (regression detection)
    const oldFitDistance = 2.45 / (Math.tan(THREE.MathUtils.degToRad(19)) * Math.min(390 / 844, 1.15));
    const oldCamPos = new THREE.Vector3(
      oldFitDistance * Math.cos(0.28) * Math.sin(0.44),
      0.15 + oldFitDistance * Math.sin(0.28),
      oldFitDistance * Math.cos(0.28) * Math.cos(0.44),
    );
    camera.position.copy(oldCamPos);
    camera.lookAt(0, 0.15, 0);
    camera.aspect = 390 / 844;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const candAInstances = generateShellInstances("A", true);
    let oldClippedCount = 0;
    let oldMinX = Infinity, oldMaxX = -Infinity;
    for (const fin of candAInstances) {
      dummy.position.copy(fin.basePos);
      dummy.quaternion.copy(fin.baseQuat);
      dummy.scale.copy(fin.scale);
      dummy.updateMatrix();
      for (const lv of localVerts) {
        const ndc = lv.clone().applyMatrix4(dummy.matrix).project(camera);
        if (ndc.x < oldMinX) oldMinX = ndc.x;
        if (ndc.x > oldMaxX) oldMaxX = ndc.x;
        if (Math.abs(ndc.x) > 1.0 || Math.abs(ndc.y) > 1.0) oldClippedCount++;
      }
    }

    // Also verify desktop camera fit preservation
    const desktopFits = [1024, 1440, 1920].map(w => {
      const fit = calculateCameraFit(w, 900, "A", 38);
      return {
        w,
        isMobile: fit.isMobile,
        targetX: fit.targetX,
        targetY: fit.targetY,
        distance: fit.distance,
      };
    });

    return { testRuns, oldClippedCount, oldMinX, oldMaxX, desktopFits };
  });

  // Verify regression detection: the old 2.45 halfWidth assumption clipped vertices!
  expect(results.oldClippedCount).toBeGreaterThan(0);
  expect(results.oldMinX).toBeLessThan(-1.0);

  // Verify desktop framing preservation:
  for (const df of results.desktopFits) {
    expect(df.isMobile).toBe(false);
    expect(df.targetX).toBe(0.85);
    expect(df.targetY).toBe(0);
    expect(df.distance).toBeGreaterThanOrEqual(10.2);
  }

  // Verify all mobile viewports, candidates, and motion phases fit within safe NDC [-0.92, 0.92]
  for (const r of results.testRuns) {
    expect(r.clippedCount, `Clipped in ${r.vp} cand ${r.cand} ${r.motion}`).toBe(0);
    expect(r.minX, `minX out of bounds in ${r.vp} cand ${r.cand} ${r.motion}`).toBeGreaterThanOrEqual(-0.92);
    expect(r.maxX, `maxX out of bounds in ${r.vp} cand ${r.cand} ${r.motion}`).toBeLessThanOrEqual(0.92);
    expect(r.minY, `minY out of bounds in ${r.vp} cand ${r.cand} ${r.motion}`).toBeGreaterThanOrEqual(-0.92);
    expect(r.maxY, `maxY out of bounds in ${r.vp} cand ${r.cand} ${r.motion}`).toBeLessThanOrEqual(0.92);
  }
});
