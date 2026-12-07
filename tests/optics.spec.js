import { test, expect } from "@playwright/test";

test("optics mathematical model verifies sinc, diffraction envelope, interference and symmetry @smoke", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");

  const results = await page.evaluate(async () => {
    const {
      sinc,
      calculateDiffractionFactor,
      calculateInterferenceFactor,
      calculateCombinedIntensity,
      OPTICS_CONSTANTS,
    } = await import("/src/courseVisuals/optics.ts");

    const wavelength = OPTICS_CONSTANTS.wavelength;
    const slitDistance = OPTICS_CONSTANTS.slitDistance;
    const slitWidth = OPTICS_CONSTANTS.slitWidth;
    const screenDistance = OPTICS_CONSTANTS.screenDistance;
    const detectorHalfWidth = OPTICS_CONSTANTS.detectorHalfWidth;

    // 1. sinc function properties
    const sinc0 = sinc(0);
    const sincSmall = sinc(1e-8);
    const sincPi = sinc(Math.PI);
    const sincSym = sinc(0.5) - sinc(-0.5);

    // 2. Central maximum at theta = 0
    const centralInt = calculateCombinedIntensity(0, slitDistance, slitWidth, wavelength);

    // 3. Symmetry around theta = 0
    const theta1 = 0.08;
    const intPos = calculateCombinedIntensity(theta1, slitDistance, slitWidth, wavelength);
    const intNeg = calculateCombinedIntensity(-theta1, slitDistance, slitWidth, wavelength);

    // 4. First destructive interference minimum where delta = pi/2
    // delta = pi * d * sin(theta) / lambda = pi/2 => sin(theta) = lambda / (2*d)
    const sinThetaMin1 = wavelength / (2 * slitDistance);
    const thetaMin1 = Math.asin(sinThetaMin1);
    const zMin1 = screenDistance * Math.tan(thetaMin1);
    const interfAtMin1 = calculateInterferenceFactor(thetaMin1, slitDistance, wavelength);
    const totalAtMin1 = calculateCombinedIntensity(thetaMin1, slitDistance, slitWidth, wavelength);

    // 5. First bright side peak (m = 1) where delta = pi => sin(theta) = lambda / d
    const sinThetaMax1 = wavelength / slitDistance;
    const thetaMax1 = Math.asin(sinThetaMax1);
    const zMax1 = screenDistance * Math.tan(thetaMax1);
    const totalAtMax1 = calculateCombinedIntensity(thetaMax1, slitDistance, slitWidth, wavelength);

    // 6. Second destructive interference minimum (m = 1) where delta = 3pi/2 => sin(theta) = 3lambda / (2*d)
    const sinThetaMin2 = (3 * wavelength) / (2 * slitDistance);
    const thetaMin2 = Math.asin(sinThetaMin2);
    const zMin2 = screenDistance * Math.tan(thetaMin2);
    const totalAtMin2 = calculateCombinedIntensity(thetaMin2, slitDistance, slitWidth, wavelength);

    return {
      sinc0,
      sincSmall,
      sincPi,
      sincSym,
      centralInt,
      intPos,
      intNeg,
      zMin1,
      interfAtMin1,
      totalAtMin1,
      zMax1,
      totalAtMax1,
      zMin2,
      totalAtMin2,
      detectorHalfWidth,
    };
  });

  // sinc(0) limit equals 1
  expect(results.sinc0).toBe(1.0);
  expect(Math.abs(results.sincSmall - 1.0)).toBeLessThan(1e-6);
  expect(Math.abs(results.sincPi)).toBeLessThan(1e-6);
  expect(Math.abs(results.sincSym)).toBeLessThan(1e-12);

  // Peak intensity at theta=0 is 4.0 * I0 (with I0 = 1)
  expect(results.centralInt).toBeCloseTo(4.0, 4);

  // Perfect symmetry I(theta) = I(-theta)
  expect(results.intPos).toBeCloseTo(results.intNeg, 8);

  // First destructive interference minimum is ~0 and lies comfortably inside detector
  expect(results.interfAtMin1).toBeCloseTo(0, 4);
  expect(results.totalAtMin1).toBeCloseTo(0, 4);
  expect(results.zMin1).toBeLessThan(results.detectorHalfWidth);
  expect(results.zMin1).toBeGreaterThan(0.2); // ~0.33 scene units

  // First bright side peak is prominent
  expect(results.zMax1).toBeLessThan(results.detectorHalfWidth);
  expect(results.totalAtMax1).toBeGreaterThan(2.5);

  // Second dark minimum lies inside detector width
  expect(results.zMin2).toBeLessThan(results.detectorHalfWidth);
  expect(results.totalAtMin2).toBeCloseTo(0, 3);
});

test("optics 3d scene mounts canvas, applies accessibility attributes, and runs simulation @smoke", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");
  await page.waitForSelector('.course-hero-stage[data-ready="true"]');

  const canvas = page.locator(".optics-hero-canvas");
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  await expect(canvas).toHaveAttribute("tabindex", "-1");
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "running");
});

test("core resource catalog renders immediately without waiting for WebGL initialization @smoke", async ({ page }) => {
  // Even before 3D stage data-ready is achieved, the 17 resources must be present
  await page.goto("/library.html?course=lab-optics");
  const resourceCount = await page.locator(".resource").count();
  expect(resourceCount).toBe(17);
  await expect(page.locator("#course-local-search")).toBeVisible();
});

test("optics scene respects prefers-reduced-motion: renders static state and stops loop", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-optics");

  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".optics-hero-canvas")).toBeVisible();
});

test("optics scene handles WebGL context loss and recovery without duplicate children or multiple canvases", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");
  await page.waitForSelector('.course-hero-stage[data-ready="true"]');

  // Trigger two consecutive context loss / restore cycles
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => {
      const canvas = document.querySelector(".optics-hero-canvas");
      canvas?.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    });

    await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "context-lost");

    await page.evaluate(() => {
      const canvas = document.querySelector(".optics-hero-canvas");
      canvas?.dispatchEvent(new Event("webglcontextrestored"));
    });

    await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "running");
    await expect(page.locator(".optics-hero-canvas")).toHaveCount(1);
  }
});

test("optics scene gracefully degrades to static SVG fallback when WebGL fails @smoke", async ({ page }) => {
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

test("unrelated course page (modern-physics) never requests optics 3d visual or mounts optics art", async ({ page }) => {
  const requests = [];
  page.on("request", (req) => requests.push(req.url()));

  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".resource")).toHaveCount(7);

  // Expect no request to optics.ts
  const requestedOptics = requests.some((url) => /\/src\/courseVisuals\/optics\./.test(new URL(url).pathname));
  expect(requestedOptics).toBe(false);

  // Modern Physics mounts its own Twin Paradox scene & fallback, never optics art or text-only shell
  await expect(page.locator(".course-hero-stage")).toHaveCount(1);
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toHaveCount(1);
  await expect(page.locator(".optics-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".course-hero-text")).toHaveCount(0);
  await expect(page.locator(".course-static-fallback")).toHaveCount(1);

  // Defensive registry default still returns text-only for unrecognized slugs
  const unknownPres = await page.evaluate(async () => {
    const { getCoursePresentation } = await import("/src/coursePresentation.ts");
    return getCoursePresentation("unknown-course-slug");
  });
  expect(unknownPres.visualKind).toBe("text-only");
  expect(unknownPres.visualLoader).toBeUndefined();
});

test("mobile hero at 390x844 integrates composition without detached 300px stage box", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-optics");
  await page.waitForSelector('.course-hero-stage[data-ready="true"]');

  // Hero is an integrated composition with bounded height
  const heroBox = await page.locator(".course-hero").boundingBox();
  expect(heroBox).not.toBeNull();
  expect(heroBox.height).toBeLessThanOrEqual(440);

  // Catalog section begins immediately on the first screen fold
  const catalogBox = await page.locator("#catalog-section").boundingBox();
  expect(catalogBox).not.toBeNull();
  expect(catalogBox.y).toBeLessThanOrEqual(600);

  // First resource is reachable quickly without a 1300px dead void
  const firstResBox = await page.locator(".resource").first().boundingBox();
  expect(firstResBox).not.toBeNull();
  expect(firstResBox.y).toBeLessThanOrEqual(980);

  // No horizontal scrollbar
  const hasNoOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(hasNoOverflow).toBe(true);

  // CTA button is visible and tappable
  const cta = page.locator(".course-hero a.primary");
  await expect(cta).toBeVisible();
  const ctaBox = await cta.boundingBox();
  expect(ctaBox.height).toBeGreaterThanOrEqual(44);

  // Mobile header search button is compact icon-only without multiple lines
  const headerSearchBtn = page.locator("#header-search-trigger");
  await expect(headerSearchBtn).toBeVisible();
  const headerSearchBox = await headerSearchBtn.boundingBox();
  expect(headerSearchBox.height).toBeGreaterThanOrEqual(44);
  expect(headerSearchBox.width).toBeGreaterThanOrEqual(44);
  expect(headerSearchBox.width).toBeLessThanOrEqual(60);

  // Mobile header controls: search and hamburger are adjacent with controlled 8-16px gap
  const mobileToggle = page.locator(".mobile-nav-toggle");
  await expect(mobileToggle).toBeVisible();
  const toggleBox = await mobileToggle.boundingBox();
  expect(toggleBox.height).toBeGreaterThanOrEqual(44);
  expect(toggleBox.width).toBeGreaterThanOrEqual(44);

  // Shared vertical center within 2px
  const searchCenterY = headerSearchBox.y + headerSearchBox.height / 2;
  const toggleCenterY = toggleBox.y + toggleBox.height / 2;
  expect(Math.abs(searchCenterY - toggleCenterY)).toBeLessThanOrEqual(2);

  // Visual gap between adjacent search and hamburger buttons is 8-16px (nominally 10px)
  const headerGap = Math.abs(headerSearchBox.x - (toggleBox.x + toggleBox.width));
  expect(headerGap).toBeGreaterThanOrEqual(8);
  expect(headerGap).toBeLessThanOrEqual(16);
});

test("optics apparatus physical geometry invariants: slit aperture width matches analytical model and illumination reaches both slits", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");
  await page.waitForSelector('.course-hero-stage[data-ready="true"]');

  const geom = await page.evaluate(async () => {
    const { OpticsSimulation, OPTICS_CONSTANTS } = await import("/src/courseVisuals/optics.ts");
    const dummyContainer = document.createElement("div");
    dummyContainer.style.width = "400px";
    dummyContainer.style.height = "300px";
    document.body.appendChild(dummyContainer);
    const sim = new OpticsSimulation(dummyContainer);
    const info = sim.getApertureGeometry();
    sim.dispose();
    dummyContainer.remove();
    return { info, constants: OPTICS_CONSTANTS };
  });

  // Physical slit opening a derives strictly from model constants (0.24)
  expect(geom.info.slitWidth).toBe(geom.constants.slitWidth);
  expect(geom.info.slitWidth).toBe(0.24);

  // Slit separation d matches model separation (1.20)
  expect(geom.info.slitDistance).toBe(geom.constants.slitDistance);
  expect(geom.info.slitDistance).toBe(1.20);

  // Slit centers are symmetrically placed at +/- d/2 (+/- 0.60)
  expect(geom.info.leftSlitCenterZ).toBe(-0.60);
  expect(geom.info.rightSlitCenterZ).toBe(0.60);

  // Central opaque divider has width d - a = 0.96 (strictly positive)
  expect(geom.info.centerDividerWidth).toBeCloseTo(0.96, 4);
  expect(geom.info.centerDividerWidth).toBeGreaterThan(0);

  // Incident expanded laser beam span covers both physical apertures (which extend from -0.72 to +0.72)
  const leftApertureOuter = geom.info.leftSlitCenterZ - geom.info.slitWidth / 2; // -0.72
  const rightApertureOuter = geom.info.rightSlitCenterZ + geom.info.slitWidth / 2; // +0.72
  expect(geom.info.beamSpanZ[0]).toBeLessThanOrEqual(leftApertureOuter);
  expect(geom.info.beamSpanZ[1]).toBeGreaterThanOrEqual(rightApertureOuter);
});

test("optics incident beam geometry: planar wavefront guides replace opaque white slabs without clipping barrier", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");
  await page.waitForSelector('.course-hero-stage[data-ready="true"]');

  const incidentInfo = await page.evaluate(async () => {
    const { OpticsSimulation } = await import("/src/courseVisuals/optics.ts");
    const dummyContainer = document.createElement("div");
    dummyContainer.style.width = "400px";
    dummyContainer.style.height = "300px";
    document.body.appendChild(dummyContainer);
    const sim = new OpticsSimulation(dummyContainer);

    const group = sim.benchGroup;
    let slabCount = 0;
    let incidentGuideCount = 0;
    let hasLens = false;
    let hasPrimaryRay = false;
    let hasCorridor = false;

    group.traverse((obj) => {
      if (obj.isMesh && obj.geometry?.type === "BoxGeometry") {
        const p = obj.geometry.parameters;
        // Check if old bright slab exists (width 0.015, height 0.22, depth 1.60)
        if (Math.abs(p.width - 0.015) < 0.005 && Math.abs(p.height - 0.22) < 0.01) {
          slabCount++;
        }
        if (Math.abs(p.width - 0.81) < 0.02 && Math.abs(p.depth - 1.60) < 0.05) {
          hasCorridor = true;
        }
      }
      if (obj.isMesh && obj.geometry?.type === "CylinderGeometry") {
        const p = obj.geometry.parameters;
        if (Math.abs(p.radiusTop - 0.32) < 0.02) {
          hasLens = true;
        }
        if (Math.abs(p.radiusTop - 0.04) < 0.01) {
          hasPrimaryRay = true;
        }
      }
      if (obj.isLine && obj.geometry?.attributes?.position) {
        // Incident lines have 6 points (with vertical end ticks)
        if (obj.geometry.attributes.position.count === 6) {
          incidentGuideCount++;
        }
      }
    });

    sim.dispose();
    dummyContainer.remove();
    return { slabCount, incidentGuideCount, hasLens, hasPrimaryRay, hasCorridor };
  });

  // Old bright white rectangular slabs are completely removed
  expect(incidentInfo.slabCount).toBe(0);

  // Collimator lens and primary laser ray are present
  expect(incidentInfo.hasLens).toBe(true);
  expect(incidentInfo.hasPrimaryRay).toBe(true);
  expect(incidentInfo.hasCorridor).toBe(true);

  // Exactly 3 elegant planar wavefront guides are present
  expect(incidentInfo.incidentGuideCount).toBe(3);
});

test("CoursePageView disposal cleans up popstate listener and pending anchor timers idempotently", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");

  const disposalTest = await page.evaluate(async () => {
    const { CoursePageView } = await import("/src/coursePage.ts");
    const { collections } = await import("/src/collections.ts");

    const opticsCourse = collections.find((c) => c.slug === "lab-optics");
    const container = document.createElement("div");
    document.body.appendChild(container);

    const view = new CoursePageView(opticsCourse, container);
    await view.mount();

    // Verify popstate works while mounted
    window.history.pushState(null, "", "/library.html?course=lab-optics&category=manual");
    window.dispatchEvent(new PopStateEvent("popstate"));

    let errorOccurredAfterDisposal = false;
    try {
      view.dispose();
      // Dispose twice to verify idempotence
      view.dispose();

      // Trigger popstate on window after disposal
      window.history.pushState(null, "", "/library.html?course=lab-optics&category=all");
      window.dispatchEvent(new PopStateEvent("popstate"));
    } catch {
      errorOccurredAfterDisposal = true;
    }

    container.remove();
    return { errorOccurredAfterDisposal };
  });

  expect(disposalTest.errorOccurredAfterDisposal).toBe(false);
});

test("optics 3D scene graph physical mesh inspection: verified aperture gaps, optical axis, rail, beam direction and screen placement", async ({ page }) => {
  await page.goto("/library.html?course=lab-optics");
  await page.waitForSelector('.course-hero-stage[data-ready="true"]');

  const apparatusAudit = await page.evaluate(async () => {
    const { OpticsSimulation } = await import("/src/courseVisuals/optics.ts");
    const dummyContainer = document.createElement("div");
    dummyContainer.style.width = "400px";
    dummyContainer.style.height = "300px";
    document.body.appendChild(dummyContainer);
    const sim = new OpticsSimulation(dummyContainer);

    let centerDivider = null;
    let leftWing = null;
    let rightWing = null;
    let screenMesh = null;
    let railMesh = null;
    let laserHousing = null;
    let expanderRing = null;

    sim.benchGroup.traverse((obj) => {
      if (obj.isMesh && obj.geometry?.type === "BoxGeometry") {
        const p = obj.geometry.parameters;
        // Central divider at x = 1.2, z = 0
        if (Math.abs(obj.position.x - 1.2) < 0.05 && Math.abs(obj.position.z) < 0.05 && Math.abs(p.height - 0.8) < 0.05) {
          centerDivider = { width: p.width, height: p.height, depth: p.depth, x: obj.position.x, y: obj.position.y, z: obj.position.z };
        }
        // Outer wings at x = 1.2, |z| > 0.8
        if (Math.abs(obj.position.x - 1.2) < 0.05 && obj.position.z < -0.8 && Math.abs(p.height - 0.8) < 0.05) {
          leftWing = { depth: p.depth, x: obj.position.x, y: obj.position.y, z: obj.position.z };
        }
        if (Math.abs(obj.position.x - 1.2) < 0.05 && obj.position.z > 0.8 && Math.abs(p.height - 0.8) < 0.05) {
          rightWing = { depth: p.depth, x: obj.position.x, y: obj.position.y, z: obj.position.z };
        }
        // Rail at y = -1.8
        if (Math.abs(obj.position.y - (-1.8)) < 0.05 && p.width > 7.0) {
          railMesh = { x: obj.position.x, y: obj.position.y, z: obj.position.z, length: p.width };
        }
      }
      if (obj.isMesh && obj.geometry?.type === "PlaneGeometry") {
        const p = obj.geometry.parameters;
        if (Math.abs(obj.position.x - (-3.2)) < 0.05) {
          screenMesh = { x: obj.position.x, y: obj.position.y, z: obj.position.z, width: p.width, height: p.height, rotY: obj.rotation.y };
        }
      }
      if (obj.isMesh && obj.geometry?.type === "CylinderGeometry") {
        const p = obj.geometry.parameters;
        if (Math.abs(obj.position.x - 3.2) < 0.05 && Math.abs(p.radiusTop - 0.24) < 0.02) {
          laserHousing = { x: obj.position.x, y: obj.position.y, z: obj.position.z };
        }
      }
      if (obj.isMesh && obj.geometry?.type === "TorusGeometry") {
        if (Math.abs(obj.position.x - 2.05) < 0.05) {
          expanderRing = { x: obj.position.x, y: obj.position.y, z: obj.position.z };
        }
      }
    });

    sim.dispose();
    dummyContainer.remove();
    return {
      centerDivider,
      leftWing,
      rightWing,
      screenMesh,
      railMesh,
      laserHousing,
      expanderRing,
    };
  });

  // Verify apparatus component ordering along optical bench:
  // laser emitter (x ~ 3.2) -> expander optic (x ~ 2.05) -> double slit plate (x ~ 1.2) -> screen (x ~ -3.2)
  expect(apparatusAudit.laserHousing).not.toBeNull();
  expect(apparatusAudit.expanderRing).not.toBeNull();
  expect(apparatusAudit.centerDivider).not.toBeNull();
  expect(apparatusAudit.screenMesh).not.toBeNull();
  expect(apparatusAudit.railMesh).not.toBeNull();

  expect(apparatusAudit.laserHousing.x).toBeGreaterThan(apparatusAudit.expanderRing.x);
  expect(apparatusAudit.expanderRing.x).toBeGreaterThan(apparatusAudit.centerDivider.x);
  expect(apparatusAudit.centerDivider.x).toBeGreaterThan(apparatusAudit.screenMesh.x);

  // All optical elements aligned along optical axis y = -0.6
  expect(apparatusAudit.laserHousing.y).toBeCloseTo(-0.6, 2);
  expect(apparatusAudit.expanderRing.y).toBeCloseTo(-0.6, 2);
  expect(apparatusAudit.centerDivider.y).toBeCloseTo(-0.6, 2);
  expect(apparatusAudit.screenMesh.y).toBeCloseTo(-0.6, 2);

  // Rail sits below optical elements at y = -1.8
  expect(apparatusAudit.railMesh.y).toBeCloseTo(-1.8, 2);

  // Double-slit genuine geometric apertures:
  // Center divider extends z from -0.48 to +0.48 (width 0.96)
  expect(apparatusAudit.centerDivider.depth).toBeCloseTo(0.96, 3);
  expect(apparatusAudit.centerDivider.z).toBeCloseTo(0.0, 3);

  // Left wing extends z from -1.20 to -0.72 (width 0.48, center at -0.96)
  expect(apparatusAudit.leftWing).not.toBeNull();
  expect(apparatusAudit.leftWing.depth).toBeCloseTo(0.48, 3);
  expect(apparatusAudit.leftWing.z).toBeCloseTo(-0.96, 3);

  // Right wing extends z from +0.72 to +1.20 (width 0.48, center at +0.96)
  expect(apparatusAudit.rightWing).not.toBeNull();
  expect(apparatusAudit.rightWing.depth).toBeCloseTo(0.48, 3);
  expect(apparatusAudit.rightWing.z).toBeCloseTo(0.96, 3);

  // Left open slit region is strictly between leftWing inner edge (-0.72) and centerDivider left edge (-0.48)
  const leftSlitInnerEdge = apparatusAudit.leftWing.z + apparatusAudit.leftWing.depth / 2; // -0.72
  const centerLeftEdge = apparatusAudit.centerDivider.z - apparatusAudit.centerDivider.depth / 2; // -0.48
  const leftApertureWidth = centerLeftEdge - leftSlitInnerEdge; // 0.24
  expect(leftApertureWidth).toBeCloseTo(0.24, 3);

  // Right open slit region is strictly between centerDivider right edge (+0.48) and rightWing inner edge (+0.72)
  const centerRightEdge = apparatusAudit.centerDivider.z + apparatusAudit.centerDivider.depth / 2; // +0.48
  const rightSlitInnerEdge = apparatusAudit.rightWing.z - apparatusAudit.rightWing.depth / 2; // +0.72
  const rightApertureWidth = rightSlitInnerEdge - centerRightEdge; // 0.24
  expect(rightApertureWidth).toBeCloseTo(0.24, 3);

  // Both slit centers lie at +/- 0.60
  const leftCenter = (leftSlitInnerEdge + centerLeftEdge) / 2;
  const rightCenter = (centerRightEdge + rightSlitInnerEdge) / 2;
  expect(leftCenter).toBeCloseTo(-0.60, 3);
  expect(rightCenter).toBeCloseTo(0.60, 3);
});
