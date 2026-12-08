import { test, expect } from "@playwright/test";
import path from "path";
import fs from "fs";

const outDir = process.env.SCREENSHOT_DIR || "./test-results/screenshots";
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

test("QA 1: capture Lab 3 desktop initial frame (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, "lab3-desktop-initial.png") });
});

test("QA 1b: capture Lab 3 desktop 1366x768", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, "lab3-desktop-1366.png") });
});

test("QA 2: capture Lab 3 desktop heating equilibrium (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();

  // Set visual directly to settled equilibrium state (95°C, 0.7014mm, 252.5° needle)
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__thermalExpansionSim;
    if (sim) {
      sim.applyPhysicalState(95.0);
    }
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, "lab3-desktop-equilibrium.png") });
});

test("QA 3: capture Lab 3 tablet framing (768x1024)", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "lab3-tablet.png") });
});

test("QA 4: capture Lab 3 mobile 360x800 (Samsung Galaxy A54 viewport)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "lab3-mobile-360.png") });
});

test("QA 4b: capture Lab 3 mobile 360x800 warm equilibrium", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__thermalExpansionSim;
    if (sim) {
      sim.applyPhysicalState(95.0);
    }
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, "lab3-mobile-360-equilibrium.png") });
});

test("QA 5: capture Lab 3 mobile 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "lab3-mobile-390.png") });
});

test("QA 5b: capture Lab 3 mobile 320x700", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "lab3-mobile-320.png") });
});

test("QA 5c: capture Lab 3 mobile 430x900", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "lab3-mobile-430.png") });
});

test("QA 6: capture Lab 3 mobile reduced-motion static frame", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, "lab3-reduced-motion.png") });
});

test("QA 7: capture Lab 3 forced WebGL-failure SVG fallback", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".course-static-fallback")).toBeVisible();
  await page.screenshot({ path: path.join(outDir, "lab3-webgl-fallback.png") });
});

test("QA 8: capture Optics desktop (regression check)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-optics");
  await expect(page.locator(".optics-hero-canvas")).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "optics-desktop.png") });
});

test("QA 9: capture Home desktop (regression check)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/index.html");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "home-desktop.png") });
});

test("QA 10: capture Lab 3 desktop 1920x1080", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "lab3-desktop-1920.png") });
});

// ============================================================================
// Physics Laboratory 1 (lab-physics-1) Projectile Visual QA Suite
// ============================================================================

const docsDir = "./docs/screenshots";
if (!fs.existsSync(docsDir)) {
  fs.mkdirSync(docsDir, { recursive: true });
}

async function captureLab1(page, filename) {
  const p1 = path.join(outDir, filename);
  const p2 = path.join(docsDir, filename);
  await page.screenshot({ path: p1 });
  try {
    fs.copyFileSync(p1, p2);
  } catch {
    // fallback if copy fails
  }
}

test("QA 11: capture Lab 1 desktop initial frame (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureLab1(page, "physics1-projectile-desktop-1440.png");
});

test("QA 12: capture Lab 1 desktop 1366x768", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureLab1(page, "physics1-projectile-desktop-1366.png");
});

test("QA 13: capture Lab 1 tablet framing (768x1024)", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();
  await page.waitForTimeout(800);
  await captureLab1(page, "physics1-projectile-tablet-768.png");
});

test("QA 14: capture Lab 1 mobile 360x800 (Samsung Galaxy A54 viewport)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();
  await page.waitForTimeout(800);
  await captureLab1(page, "physics1-projectile-mobile-360.png");
});

test("QA 15: capture Lab 1 mobile 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();
  await page.waitForTimeout(800);
  await captureLab1(page, "physics1-projectile-mobile-390.png");
});

test("QA 16: capture Lab 1 mobile apex state (360x800)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();

  await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__projectileSim;
    if (sim) {
      const { PROJECTILE_CONSTANTS } = await import("/src/courseVisuals/physics1Projectile.ts");
      sim.seekDeterministicPose(PROJECTILE_CONSTANTS.tApexSeconds);
    }
  });

  await page.waitForTimeout(400);
  await captureLab1(page, "physics1-projectile-mobile-apex.png");
});

test("QA 17: capture Lab 1 mobile impact state (360x800)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();

  await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__projectileSim;
    if (sim) {
      const { PROJECTILE_CONSTANTS } = await import("/src/courseVisuals/physics1Projectile.ts");
      sim.seekDeterministicPose(PROJECTILE_CONSTANTS.tImpactSeconds);
    }
  });

  await page.waitForTimeout(400);
  await captureLab1(page, "physics1-projectile-mobile-impact.png");
});

test("QA 18: capture Lab 1 reduced-motion static frame (360x800)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureLab1(page, "physics1-projectile-reduced-motion.png");
});

test("QA 19: capture Lab 1 forced WebGL-failure SVG fallback (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".course-static-fallback")).toBeVisible();
  await captureLab1(page, "physics1-projectile-webgl-fallback.png");
});

test("QA 20: capture Lab 1 low angle (28°) desktop pose (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();

  await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__projectileSim;
    if (sim) {
      const { PROJECTILE_CONFIGURATIONS } = await import("/src/courseVisuals/physics1Projectile.ts");
      const lowCfg = PROJECTILE_CONFIGURATIONS[0];
      sim.seekDeterministicPose(lowCfg.tApexSeconds, 0);
    }
  });

  await page.waitForTimeout(400);
  await captureLab1(page, "physics1-projectile-desktop-low-28.png");
});

test("QA 21: capture Lab 1 high angle (52°) desktop pose (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();

  await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__projectileSim;
    if (sim) {
      const { PROJECTILE_CONFIGURATIONS } = await import("/src/courseVisuals/physics1Projectile.ts");
      const highCfg = PROJECTILE_CONFIGURATIONS[2];
      sim.seekDeterministicPose(highCfg.tApexSeconds, 2);
    }
  });

  await page.waitForTimeout(400);
  await captureLab1(page, "physics1-projectile-desktop-high-52.png");
});

test("QA 22: capture Lab 1 mobile 320x700 narrow-screen check", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/library.html?course=lab-physics-1");
  await expect(page.locator(".projectile-hero-canvas")).toBeVisible();
  await page.waitForTimeout(800);
  await captureLab1(page, "physics1-projectile-mobile-320.png");
});

// ============================================================================
// Advanced Physics Laboratory (lab-advanced-physics) Flight Wind Tunnel QA Suite
// ============================================================================

async function captureFlight(page, filename) {
  const p1 = path.join(outDir, filename);
  const p2 = path.join(docsDir, filename);
  await page.screenshot({ path: p1 });
  try {
    fs.copyFileSync(p1, p2);
  } catch {
    // fallback if copy fails
  }
}

test("QA 23: capture Advanced Physics Flight desktop 1440x900", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-desktop-1440x900.png");
});

test("QA 24: capture Advanced Physics Flight desktop 1366x768", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-desktop-1366x768.png");
});

test("QA 25: capture Advanced Physics Flight desktop 1920x1080", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-desktop-1920x1080.png");
});

test("QA 26: capture Advanced Physics Flight tablet 768x1024", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-tablet-768x1024.png");
});

test("QA 27: capture Advanced Physics Flight mobile 360x800 (Samsung Galaxy A54 viewport)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-mobile-360x800.png");
});

test("QA 28: capture Advanced Physics Flight mobile 320x700", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-mobile-320x700.png");
});

test("QA 29: capture Advanced Physics Flight mobile 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-mobile-390x844.png");
});

test("QA 30: capture Advanced Physics Flight mobile 430x900", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-mobile-430x900.png");
});

test("QA 31: capture Advanced Physics Flight state: rest-calibration", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(1.0);
  });
  await page.waitForTimeout(500);
  await captureFlight(page, "advanced-flight-rest.png");
});

test("QA 32: capture Advanced Physics Flight state: flow-start", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(5.0);
  });
  await page.waitForTimeout(500);
  await captureFlight(page, "advanced-flight-flow-start.png");
});

test("QA 33: capture Advanced Physics Flight state: medium-alpha", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(8.5);
  });
  await page.waitForTimeout(500);
  await captureFlight(page, "advanced-flight-medium-alpha.png");
});

test("QA 34: capture Advanced Physics Flight state: high-alpha", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
  });
  await page.waitForTimeout(500);
  await captureFlight(page, "advanced-flight-high-alpha.png");
});

test("QA 35: capture Advanced Physics Flight state: reduced-motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureFlight(page, "advanced-flight-reduced-motion.png");
});

test("QA 36: capture Advanced Physics Flight state: webgl-fallback", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-advanced-physics");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(300);
  await captureFlight(page, "advanced-flight-webgl-fallback.png");
});

// ============================================================================
// Physics Laboratory 2 (Faraday & Lenz Electromagnetic Induction) QA Suite
// ============================================================================

async function captureInduction(page, filename) {
  const p1 = path.join(outDir, filename);
  const p2 = path.join(docsDir, filename);
  await page.screenshot({ path: p1 });
  try {
    fs.copyFileSync(p1, p2);
  } catch {
    // fallback if copy fails
  }
}

test("QA 37: capture Physics 2 Induction desktop 1440x900", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-desktop-1440.png");
});

test("QA 38: capture Physics 2 Induction desktop 1366x768", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-desktop-1366.png");
});

test("QA 39: capture Physics 2 Induction desktop 1920x1080", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-desktop-1920.png");
});

test("QA 40: capture Physics 2 Induction desktop 1024x768", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-desktop-1024.png");
});

test("QA 41: capture Physics 2 Induction desktop 900x900 (breakpoint edge)", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-desktop-900.png");
});

test("QA 42: capture Physics 2 Induction tablet 899x900 (breakpoint edge)", async ({ page }) => {
  await page.setViewportSize({ width: 899, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-tablet-899.png");
});

test("QA 43: capture Physics 2 Induction tablet 768x1024", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-tablet-768.png");
});

test("QA 44: capture Physics 2 Induction tablet 700x900", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-tablet-700.png");
});

test("QA 45: capture Physics 2 Induction mobile 430x900", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-mobile-430.png");
});

test("QA 46: capture Physics 2 Induction mobile 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-mobile-390.png");
});

test("QA 47: capture Physics 2 Induction mobile 360x800 (Samsung Galaxy A54 viewport)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-mobile-360.png");
});

test("QA 48: capture Physics 2 Induction mobile 320x700", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-mobile-320.png");
});

test("QA 49: capture Physics 2 Induction state: rest-outside (needle zero)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(1.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-state-rest-outside.png");
});

test("QA 50: capture Physics 2 Induction state: approach-deflected (needle left)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(4.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-state-approach-deflected.png");
});

test("QA 51: capture Physics 2 Induction state: hold-inside (needle zero)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(7.5);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-state-hold-inside.png");
});

test("QA 52: capture Physics 2 Induction state: withdraw-deflected (needle right)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__physics2InductionSim?.setTimeOverride(11.0);
  });
  await page.waitForTimeout(500);
  await captureInduction(page, "lab2-state-withdraw-deflected.png");
});

test("QA 53: capture Physics 2 Induction state: reduced-motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureInduction(page, "lab2-state-reduced-motion.png");
});

test("QA 54: capture Physics 2 Induction state: webgl-fallback", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-2");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(300);
  await captureInduction(page, "lab2-state-webgl-fallback.png");
});

// ============================================================================
// Solid State Physics Lab XRD Diffraction Hero Captures (QA 55 – QA 65)
// ============================================================================

async function captureXrd(page, filename) {
  const filePath = path.join(docsDir, filename);
  await page.screenshot({ path: filePath, fullPage: false });
}

test("QA 55: capture Solid State XRD desktop initial frame (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-desktop-initial.png");
});

test("QA 56: capture Solid State XRD desktop 1366x768", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-desktop-1366.png");
});

test("QA 57: capture Solid State XRD desktop 1024x768", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-desktop-1024.png");
});

test("QA 58: capture Solid State XRD tablet (768x1024)", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-tablet.png");
});

test("QA 59: capture Solid State XRD mobile 360x800", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-mobile-360.png");
});

test("QA 60: capture Solid State XRD mobile 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-mobile-390.png");
});

test("QA 61: capture Solid State XRD mobile 320x700", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-mobile-320.png");
});

test("QA 62: capture Solid State XRD (111) peak state at 28.441° (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__solidStateXrdSim?.setTimeOverride(3.0); // 28.441°
  });
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-peak-111.png");
});

test("QA 63: capture Solid State XRD (220) peak state at 47.301° (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__solidStateXrdSim?.setTimeOverride(6.35); // 47.301°
  });
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-peak-220.png");
});

test("QA 64: capture Solid State XRD reduced-motion static frame (1440x900)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-reduced-motion.png");
});

test("QA 65: capture Solid State XRD WebGL failure fallback SVG (1440x900)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(300);
  await captureXrd(page, "solid-state-webgl-fallback.png");
});

test("QA 66: capture Solid State XRD mobile 430x900", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-mobile-430.png");
});

test("QA 67: capture Solid State XRD valley state at 38° (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__solidStateXrdSim?.setTimeOverride(4.7); // 38.0° valley
  });
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-valley-38.png");
});

test("QA 68: capture Solid State XRD hold state at 82° with complete trace (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__solidStateXrdSim?.setTimeOverride(13.0); // 82° hold
  });
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-hold-82.png");
});

test("QA 69: capture Solid State XRD (311) peak state at 56.120° (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__solidStateXrdSim?.setTimeOverride(7.9); // 56.120°
  });
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-peak-311.png");
});

test("QA 70: capture Solid State XRD desktop transition breakpoint (900x900)", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);
  await captureXrd(page, "solid-state-breakpoint-900.png");
});

// ============================================================================
// Modern Physics Lab Thomson e/m Hero Captures (QA 71 – QA 84)
// ============================================================================

async function captureThomson(page, filename) {
  const p1 = path.join(outDir, filename);
  const p2 = path.join(docsDir, filename);
  await page.screenshot({ path: p1, fullPage: false });
  try {
    await page.screenshot({ path: p2, fullPage: false });
  } catch {
    // safe ignore
  }
}

test("QA 71: capture Modern Physics Thomson desktop initial frame (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(500);
  await captureThomson(page, "modern-physics-desktop-initial.png");
});

test("QA 72: capture Modern Physics Thomson desktop 1366x768", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(500);
  await captureThomson(page, "modern-physics-desktop-1366.png");
});

test("QA 73: capture Modern Physics Thomson desktop measurement hold at 1.7 A (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__modernPhysicsThomsonSim?.setTimeOverride(0.0); // hold at 1.7 A, ~8.05 cm diameter
  });
  await page.waitForTimeout(400);
  await captureThomson(page, "modern-physics-desktop-measurement-1.7A.png");
});

test("QA 74: capture Modern Physics Thomson desktop compact orbit at 2.0 A (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__modernPhysicsThomsonSim?.setTimeOverride(8.5); // hold at 2.0 A, ~6.84 cm diameter
  });
  await page.waitForTimeout(400);
  await captureThomson(page, "modern-physics-desktop-compact-2.0A.png");
});

test("QA 75: capture Modern Physics Thomson desktop initial orbit at 1.0 A (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__modernPhysicsThomsonSim?.setTimeOverride(4.6); // hold at 1.0 A, ~13.68 cm diameter
  });
  await page.waitForTimeout(400);
  await captureThomson(page, "modern-physics-desktop-orbit-1.0A.png");
});

test("QA 76: capture Modern Physics Thomson tablet framing (768x1024)", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureThomson(page, "modern-physics-tablet.png");
});

test("QA 77: capture Modern Physics Thomson mobile 360x800 (Galaxy A54)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureThomson(page, "modern-physics-mobile-360.png");
});

test("QA 78: capture Modern Physics Thomson mobile 360x800 measurement hold at 1.7 A", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    stage?.__modernPhysicsThomsonSim?.setTimeOverride(0.0);
  });
  await page.waitForTimeout(400);
  await captureThomson(page, "modern-physics-mobile-360-measurement.png");
});

test("QA 79: capture Modern Physics Thomson mobile 320x700", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureThomson(page, "modern-physics-mobile-320.png");
});

test("QA 80: capture Modern Physics Thomson mobile 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureThomson(page, "modern-physics-mobile-390.png");
});

test("QA 81: capture Modern Physics Thomson mobile 430x900", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await captureThomson(page, "modern-physics-mobile-430.png");
});

test("QA 82: capture Modern Physics Thomson desktop reduced-motion static frame (1440x900)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(500);
  await captureThomson(page, "modern-physics-reduced-motion.png");
});

test("QA 83: capture Modern Physics Thomson WebGL failure fallback SVG (1440x900)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(400);
  await captureThomson(page, "modern-physics-webgl-fallback.png");
});

test("QA 84: capture Modern Physics Thomson desktop transition breakpoint (900x900)", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(500);
  await captureThomson(page, "modern-physics-breakpoint-900.png");
});

// ============================================================================
// Chemistry Lab Acid-Base Titration Hero Captures (QA 85 – QA 101)
// ============================================================================

async function captureChemistry(page, filename) {
  const p1 = path.join(outDir, filename);
  const p2 = path.join(docsDir, filename);
  await page.screenshot({ path: p1, fullPage: false });
  try {
    await page.screenshot({ path: p2, fullPage: false });
  } catch {
    // safe ignore if docsDir unavailable
  }
}

async function waitChemistryFrame(page, timeSeconds) {
  await page.waitForFunction(
    () =>
      document.querySelector(".course-hero-stage")?.getAttribute("data-ready") === "true" &&
      Boolean(document.querySelector(".course-hero-stage")?.__chemistryTitrationSim),
  );
  if (timeSeconds !== null && timeSeconds !== undefined) {
    await page.evaluate((t) => {
      const stage = document.querySelector(".course-hero-stage");
      stage?.__chemistryTitrationSim?.setTimeOverride(t);
    }, timeSeconds);
  }
  await page.waitForTimeout(350);
}

test("QA 85: capture Chemistry Titration desktop initial frame (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-desktop-initial.png");
});

test("QA 86: capture Chemistry Titration desktop falling drop (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 1.32); // Dose 1 mid-flight through air gap/neck
  await captureChemistry(page, "chemistry-titration-desktop-drop.png");
});

test("QA 87: capture Chemistry Titration desktop transient pink plume (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 8.85); // Dose 4 near-endpoint transient plume
  await captureChemistry(page, "chemistry-titration-desktop-transient.png");
});

test("QA 88: capture Chemistry Titration desktop mixed-clear state (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 10.05); // Settled clear after dose 4 mixing
  await captureChemistry(page, "chemistry-titration-desktop-mixed-clear.png");
});

test("QA 89: capture Chemistry Titration desktop stable pale-pink endpoint (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 13.5); // Endpoint hold
  await captureChemistry(page, "chemistry-titration-desktop-endpoint.png");
});

test("QA 90: capture Chemistry Titration desktop 1366x768", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-desktop-1366.png");
});

test("QA 91: capture Chemistry Titration desktop 1920x1080", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-desktop-1920.png");
});

test("QA 92: capture Chemistry Titration desktop breakpoint (900x900)", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-breakpoint-900.png");
});

test("QA 93: capture Chemistry Titration tablet 768x1024", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-tablet-768.png");
});

test("QA 94: capture Chemistry Titration mobile 320x700", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-mobile-320.png");
});

test("QA 95: capture Chemistry Titration mobile 360x800", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-mobile-360.png");
});

test("QA 96: capture Chemistry Titration mobile 360x800 endpoint", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 13.5);
  await captureChemistry(page, "chemistry-titration-mobile-360-endpoint.png");
});

test("QA 97: capture Chemistry Titration mobile 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-mobile-390.png");
});

test("QA 98: capture Chemistry Titration mobile 430x900", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, 0.0);
  await captureChemistry(page, "chemistry-titration-mobile-430.png");
});

test("QA 99: capture Chemistry Titration desktop reduced-motion endpoint frame (1440x900)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await waitChemistryFrame(page, null);
  await captureChemistry(page, "chemistry-titration-reduced-motion.png");
});

test("QA 100: capture Chemistry Titration desktop WebGL failure fallback SVG (1440x900)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(300);
  await captureChemistry(page, "chemistry-titration-webgl-fallback.png");
});

test("QA 101: capture Chemistry Titration mobile WebGL failure fallback SVG (360x800)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-chemistry");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(300);
  await captureChemistry(page, "chemistry-titration-mobile-fallback.png");
});

// ============================================================================
// Nuclear Physics Lab NaI(Tl) + MCA Spectroscopy Hero Captures (QA 102 – QA 120)
// ============================================================================

async function captureNuclear(page, filename) {
  const p1 = path.join(outDir, filename);
  const p2 = path.join(docsDir, filename);
  await page.screenshot({ path: p1, fullPage: false });
  try {
    await page.screenshot({ path: p2, fullPage: false });
  } catch {
    // safe ignore if docsDir unavailable
  }
}

async function waitNuclearFrame(page, timeSeconds) {
  await page.waitForFunction(
    () =>
      document.querySelector(".course-hero-stage")?.getAttribute("data-ready") === "true" &&
      Boolean(document.querySelector(".course-hero-stage")?.__nuclearMcaSim),
  );
  if (timeSeconds !== null && timeSeconds !== undefined) {
    await page.evaluate((t) => {
      const stage = document.querySelector(".course-hero-stage");
      stage?.__nuclearMcaSim?.setTimeOverride(t);
    }, timeSeconds);
  }
  await page.waitForTimeout(300);
}

test("QA 102: capture Nuclear MCA desktop initial frame (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 0.0);
  await captureNuclear(page, "nuclear-mca-desktop-initial.png");
});

test("QA 103: capture Nuclear MCA desktop gamma flight (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 0.42); // Batch 0 mid gamma flight
  await captureNuclear(page, "nuclear-mca-desktop-gamma.png");
});

test("QA 104: capture Nuclear MCA desktop scintillation bloom (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 0.68); // Batch 0 scintillation inside NaI(Tl) crystal
  await captureNuclear(page, "nuclear-mca-desktop-scintillation.png");
});

test("QA 105: capture Nuclear MCA desktop PMT dynode cascade (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 1.12); // Batch 0 PMT stage-wise dynode cascade
  await captureNuclear(page, "nuclear-mca-desktop-pmt.png");
});

test("QA 106: capture Nuclear MCA desktop cable signal pulse (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 1.39); // Batch 0 signal pulse traversing cable
  await captureNuclear(page, "nuclear-mca-desktop-signal.png");
});

test("QA 107: capture Nuclear MCA desktop endpoint hold (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6); // Endpoint hold (N = 512)
  await captureNuclear(page, "nuclear-mca-desktop-endpoint.png");
});

test("QA 108: capture Nuclear MCA desktop 1366x768", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-desktop-1366.png");
});

test("QA 109: capture Nuclear MCA desktop 1920x1080", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-desktop-1920.png");
});

test("QA 110: capture Nuclear MCA overlay breakpoint 899x900", async ({ page }) => {
  await page.setViewportSize({ width: 899, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-breakpoint-899.png");
});

test("QA 111: capture Nuclear MCA desktop breakpoint 900x900", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-breakpoint-900.png");
});

test("QA 112: capture Nuclear MCA tablet 768x1024", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-tablet-768.png");
});

test("QA 113: capture Nuclear MCA mobile 320x700", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-mobile-320.png");
});

test("QA 114: capture Nuclear MCA mobile 360x800 active scintillation", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 0.68);
  await captureNuclear(page, "nuclear-mca-mobile-360.png");
});

test("QA 115: capture Nuclear MCA mobile 360x800 endpoint", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-mobile-360-endpoint.png");
});

test("QA 116: capture Nuclear MCA mobile 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-mobile-390.png");
});

test("QA 117: capture Nuclear MCA mobile 430x900", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, 15.6);
  await captureNuclear(page, "nuclear-mca-mobile-430.png");
});

test("QA 118: capture Nuclear MCA desktop reduced-motion endpoint frame (1440x900)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await waitNuclearFrame(page, null);
  await captureNuclear(page, "nuclear-mca-reduced-motion.png");
});

test("QA 119: capture Nuclear MCA desktop WebGL failure fallback SVG (1440x900)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(300);
  await captureNuclear(page, "nuclear-mca-webgl-fallback.png");
});

test("QA 120: capture Nuclear MCA mobile WebGL failure fallback SVG (360x800)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.waitForTimeout(300);
  await captureNuclear(page, "nuclear-mca-mobile-fallback.png");
});

// ============================================================================
// Physics III (Theory) Coupled Mass-Spring Oscillators Captures (QA 121 – QA 139)
// ============================================================================

async function capturePhysics3Coupled(page, filename, clipTarget) {
  const p1 = path.join(outDir, filename);
  const p2 = path.join(docsDir, filename);
  if (clipTarget) {
    await clipTarget.screenshot({ path: p1 });
    try {
      await clipTarget.screenshot({ path: p2 });
    } catch {
      // safe ignore if docsDir unavailable
    }
    return;
  }
  await page.screenshot({ path: p1, fullPage: false });
  try {
    await page.screenshot({ path: p2, fullPage: false });
  } catch {
    // safe ignore if docsDir unavailable
  }
}

async function waitPhysics3CoupledFrame(page, timeSeconds) {
  await page.waitForFunction(
    () =>
      document.querySelector(".course-hero-stage")?.getAttribute("data-ready") === "true" &&
      Boolean(document.querySelector(".course-hero-stage")?.__physics3CoupledSim),
  );
  if (timeSeconds !== null && timeSeconds !== undefined) {
    await page.evaluate((t) => {
      const stage = document.querySelector(".course-hero-stage");
      stage?.__physics3CoupledSim?.setTimeOverride(t);
    }, timeSeconds);
  }
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(250);
}

test("QA 121: capture Physics 3 coupled oscillators desktop initial t=0 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 0.0);
  await capturePhysics3Coupled(page, "physics3-coupled-desktop-initial.png");
});

test("QA 122: capture Physics 3 coupled oscillators desktop moving t=pi (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-desktop-moving.png");
});

test("QA 123: capture Physics 3 coupled oscillators desktop transfer t=2*pi (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 2 * Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-desktop-transfer.png");
});

test("QA 124: capture Physics 3 coupled oscillators desktop return t=3*pi (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 3 * Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-desktop-return.png");
});

test("QA 125: capture Physics 3 coupled oscillators tight stage crop compression t=0 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  const stage = page.locator(".course-hero-stage");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 0.0); // Exact central spring min length Lmid = 0.96
  await capturePhysics3Coupled(page, "physics3-coupled-desktop-compression.png", stage);
});

test("QA 126: capture Physics 3 coupled oscillators tight stage crop extension t=pi/2 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  const stage = page.locator(".course-hero-stage");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, Math.PI * 0.5); // Exact central spring max length Lmid = 1.68
  await capturePhysics3Coupled(page, "physics3-coupled-desktop-extension.png", stage);
});

test("QA 127: capture Physics 3 coupled oscillators desktop 1366x768 t=pi", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-desktop-1366.png");
});

test("QA 128: capture Physics 3 coupled oscillators desktop 1920x1080 t=2*pi", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 2 * Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-desktop-1920.png");
});

test("QA 129: capture Physics 3 coupled oscillators overlay breakpoint 899x900 t=pi", async ({ page }) => {
  await page.setViewportSize({ width: 899, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-breakpoint-899.png");
});

test("QA 130: capture Physics 3 coupled oscillators desktop breakpoint 900x900 t=pi", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-breakpoint-900.png");
});

test("QA 131: capture Physics 3 coupled oscillators tablet 768x1024 t=0", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 0.0);
  await capturePhysics3Coupled(page, "physics3-coupled-tablet-768.png");
});

test("QA 132: capture Physics 3 coupled oscillators mobile 320x640 t=0", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 0.0);
  await capturePhysics3Coupled(page, "physics3-coupled-mobile-320.png");
});

test("QA 133: capture Physics 3 coupled oscillators mobile 360x800 t=pi", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-mobile-360.png");
});

test("QA 134: capture Physics 3 coupled oscillators mobile 360x800 transfer t=2*pi", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 2 * Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-mobile-360-transfer.png");
});

test("QA 135: capture Physics 3 coupled oscillators mobile 390x844 t=0", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 0.0);
  await capturePhysics3Coupled(page, "physics3-coupled-mobile-390.png");
});

test("QA 136: capture Physics 3 coupled oscillators mobile 430x932 t=3*pi", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, 3 * Math.PI);
  await capturePhysics3Coupled(page, "physics3-coupled-mobile-430.png");
});

test("QA 137: capture Physics 3 coupled oscillators desktop reduced-motion static pose (1440x900)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await waitPhysics3CoupledFrame(page, null);
  await capturePhysics3Coupled(page, "physics3-coupled-reduced-motion.png");
});

test("QA 138: capture Physics 3 coupled oscillators desktop WebGL failure fallback SVG (1440x900)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(250);
  await capturePhysics3Coupled(page, "physics3-coupled-webgl-fallback.png");
});

test("QA 139: capture Physics 3 coupled oscillators mobile WebGL failure fallback SVG (360x800)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=physics-3");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(250);
  await capturePhysics3Coupled(page, "physics3-coupled-mobile-fallback.png");
});

// ============================================================================
// Modern Physics (Theory) Twin Paradox Captures (QA 140 – QA 158)
// ============================================================================

async function captureModernTheoryTwins(page, filename, clipTarget) {
  const p1 = path.join(outDir, filename);
  const p2 = path.join(docsDir, filename);
  if (clipTarget) {
    await clipTarget.screenshot({ path: p1 });
    try {
      await clipTarget.screenshot({ path: p2 });
    } catch {
      // safe ignore if docsDir unavailable
    }
    return;
  }
  await page.screenshot({ path: p1, fullPage: false });
  try {
    await page.screenshot({ path: p2, fullPage: false });
  } catch {
    // safe ignore if docsDir unavailable
  }
}

async function waitModernTheoryTwinsFrame(page, displaySeconds) {
  await page.waitForFunction(
    () =>
      document.querySelector(".course-hero-stage")?.getAttribute("data-ready") === "true" &&
      Boolean(document.querySelector(".course-hero-stage")?.__modernPhysicsTwinsSim),
  );
  if (displaySeconds !== null && displaySeconds !== undefined) {
    await page.evaluate((d) => {
      const stage = document.querySelector(".course-hero-stage");
      stage?.__modernPhysicsTwinsSim?.setTimeOverride(d);
    }, displaySeconds);
  }
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(250);
}

test("QA 140: capture Modern Physics Twins desktop departure d=1.0 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 1.0);
  await captureModernTheoryTwins(page, "modern-theory-twins-desktop-departure.png");
});

test("QA 141: capture Modern Physics Twins desktop outbound d=5.2 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 5.2);
  await captureModernTheoryTwins(page, "modern-theory-twins-desktop-outbound.png");
});

test("QA 142: capture Modern Physics Twins desktop turnaround d=9.5 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 9.5);
  await captureModernTheoryTwins(page, "modern-theory-twins-desktop-turnaround.png");
});

test("QA 143: capture Modern Physics Twins desktop inbound d=13.3 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 13.3);
  await captureModernTheoryTwins(page, "modern-theory-twins-desktop-inbound.png");
});

test("QA 144: capture Modern Physics Twins desktop reunion d=19.0 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 19.0);
  await captureModernTheoryTwins(page, "modern-theory-twins-desktop-reunion.png");
});

test("QA 145: capture Modern Physics Twins stage detail outbound d=5.2 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  const stage = page.locator(".course-hero-stage");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 5.2);
  await captureModernTheoryTwins(page, "modern-theory-twins-stage-detail-outbound.png", stage);
});

test("QA 146: capture Modern Physics Twins stage detail reunion d=19.0 (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  const stage = page.locator(".course-hero-stage");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 19.0);
  await captureModernTheoryTwins(page, "modern-theory-twins-stage-detail-reunion.png", stage);
});

test("QA 147: capture Modern Physics Twins desktop 1366x768 d=13.5", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 13.5);
  await captureModernTheoryTwins(page, "modern-theory-twins-desktop-1366.png");
});

test("QA 148: capture Modern Physics Twins desktop 1920x1080 d=19.0", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 19.0);
  await captureModernTheoryTwins(page, "modern-theory-twins-desktop-1920.png");
});

test("QA 149: capture Modern Physics Twins overlay breakpoint 899x900 d=5.5", async ({ page }) => {
  await page.setViewportSize({ width: 899, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 5.5);
  await captureModernTheoryTwins(page, "modern-theory-twins-breakpoint-899.png");
});

test("QA 150: capture Modern Physics Twins desktop breakpoint 900x900 d=5.5", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 5.5);
  await captureModernTheoryTwins(page, "modern-theory-twins-breakpoint-900.png");
});

test("QA 151: capture Modern Physics Twins tablet 768x1024 d=9.5", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 9.5);
  await captureModernTheoryTwins(page, "modern-theory-twins-tablet-768.png");
});

test("QA 152: capture Modern Physics Twins mobile 320x640 d=5.5", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 5.5);
  await captureModernTheoryTwins(page, "modern-theory-twins-mobile-320.png");
});

test("QA 153: capture Modern Physics Twins mobile 360x800 d=13.5", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 13.5);
  await captureModernTheoryTwins(page, "modern-theory-twins-mobile-360.png");
});

test("QA 154: capture Modern Physics Twins mobile 360x800 reunion d=19.0", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 19.0);
  await captureModernTheoryTwins(page, "modern-theory-twins-mobile-360-reunion.png");
});

test("QA 155: capture Modern Physics Twins mobile 390x844 d=5.5", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, 5.5);
  await captureModernTheoryTwins(page, "modern-theory-twins-mobile-390.png");
});

test("QA 156: capture Modern Physics Twins desktop reduced-motion static pose d=19.0 (1440x900)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await waitModernTheoryTwinsFrame(page, null);
  await captureModernTheoryTwins(page, "modern-theory-twins-reduced-motion.png");
});

test("QA 157: capture Modern Physics Twins desktop WebGL failure fallback SVG (1440x900)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function () {
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(250);
  await captureModernTheoryTwins(page, "modern-theory-twins-webgl-fallback.png");
});

test("QA 158: capture Modern Physics Twins mobile WebGL failure fallback SVG (360x800)", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function () {
      return null;
    };
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=modern-physics");
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(250);
  await captureModernTheoryTwins(page, "modern-theory-twins-mobile-fallback.png");
});
