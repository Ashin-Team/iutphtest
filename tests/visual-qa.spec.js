import { test, expect } from "@playwright/test";
import path from "path";
import fs from "fs";

const outDir = process.env.SCREENSHOT_DIR || "./test-results/screenshots";
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const STANDARD_VIEWPORTS = [
  { label: "desktop-1440", width: 1440, height: 900 },
  { label: "tablet-768", width: 768, height: 1024 },
  { label: "mobile-360", width: 360, height: 800 },
  { label: "mobile-390", width: 390, height: 844 },
];

const COURSE_SPECS = [
  {
    slug: "lab-optics",
    title: "Optics (lab-optics)",
    canvas: ".optics-hero-canvas",
    states: [],
  },
  {
    slug: "lab-physics-1",
    title: "Lab 1 Projectile (lab-physics-1)",
    canvas: ".projectile-hero-canvas",
    states: [
      {
        label: "apex",
        apply: async (page) => {
          await page.evaluate(async () => {
            const sim = document.querySelector(".course-hero-stage")?.__projectileSim;
            if (sim) {
              const { PROJECTILE_CONSTANTS } = await import("/src/courseVisuals/physics1Projectile.ts");
              sim.seekDeterministicPose(PROJECTILE_CONSTANTS.tApexSeconds);
            }
          });
        },
      },
    ],
  },
  {
    slug: "lab-physics-2",
    title: "Physics 2 Induction (lab-physics-2)",
    canvas: ".physics2-induction-hero-canvas",
    states: [
      {
        label: "approach-deflected",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__physics2InductionSim?.setTimeOverride(4.0);
          });
        },
      },
      {
        label: "withdraw-deflected",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__physics2InductionSim?.setTimeOverride(11.0);
          });
        },
      },
    ],
  },
  {
    slug: "lab-physics-3",
    title: "Lab 3 Thermal Expansion (lab-physics-3)",
    canvas: ".thermal-expansion-hero-canvas",
    states: [
      {
        label: "equilibrium",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__thermalExpansionSim?.applyPhysicalState(95.0);
          });
        },
      },
    ],
  },
  {
    slug: "lab-advanced-physics",
    title: "Advanced Physics Flight (lab-advanced-physics)",
    canvas: ".flight-wind-tunnel-hero-canvas",
    states: [
      {
        label: "high-alpha",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__flightWindTunnelSim?.setManualTimestampOverride(11.5);
          });
        },
      },
    ],
  },
  {
    slug: "lab-solid-state",
    title: "Solid State XRD (lab-solid-state)",
    canvas: ".solid-state-xrd-hero-canvas",
    states: [
      {
        label: "peak-111",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__solidStateXrdSim?.setTimeOverride(3.0);
          });
        },
      },
      {
        label: "hold-82deg",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__solidStateXrdSim?.setTimeOverride(13.0);
          });
        },
      },
    ],
  },
  {
    slug: "lab-modern-physics",
    title: "Modern Physics Thomson (lab-modern-physics)",
    canvas: ".modern-physics-thomson-hero-canvas",
    states: [
      {
        label: "hold-1.7A",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__modernPhysicsThomsonSim?.setTimeOverride(0.0);
          });
        },
      },
      {
        label: "compact-2.0A",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__modernPhysicsThomsonSim?.setTimeOverride(8.5);
          });
        },
      },
    ],
  },
  {
    slug: "lab-chemistry",
    title: "Chemistry Titration (lab-chemistry)",
    canvas: ".chemistry-titration-hero-canvas",
    states: [
      {
        label: "transient-plume",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__chemistryTitrationSim?.setTimeOverride(2.15);
          });
        },
      },
      {
        label: "endpoint",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__chemistryTitrationSim?.setTimeOverride(13.8);
          });
        },
      },
    ],
  },
  {
    slug: "lab-nuclear-physics",
    title: "Nuclear MCA (lab-nuclear-physics)",
    canvas: ".nuclear-mca-hero-canvas",
    states: [
      {
        label: "scintillation",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__nuclearMcaSim?.setTimeOverride(5.4);
          });
        },
      },
      {
        label: "endpoint-hold",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__nuclearMcaSim?.setTimeOverride(15.5);
          });
        },
      },
    ],
  },
  {
    slug: "physics-3",
    title: "Physics 3 Coupled Oscillators (physics-3)",
    canvas: ".physics3-coupled-oscillators-hero-canvas",
    states: [
      {
        label: "transfer-2pi",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__physics3CoupledSim?.setTimeOverride(2 * Math.PI);
          });
        },
      },
    ],
  },
  {
    slug: "modern-physics",
    title: "Modern Physics Twins (modern-physics)",
    canvas: ".modern-physics-twins-hero-canvas",
    states: [
      {
        label: "outbound-d5.2",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__modernPhysicsTwinsSim?.setTimeOverride(5.2);
          });
        },
      },
      {
        label: "reunion-d19.0",
        apply: async (page) => {
          await page.evaluate(() => {
            document.querySelector(".course-hero-stage")?.__modernPhysicsTwinsSim?.setTimeOverride(19.0);
          });
        },
      },
    ],
  },
];

async function settleFrame(page, ms = 180) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
}

test("Visual QA Home: desktop, tablet, and mobile framing", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/index.html");
  await expect(page.locator('.hero-stage[data-ready="true"]')).toBeVisible();
  await settleFrame(page);
  await page.screenshot({ path: path.join(outDir, "home-desktop-1440.png") });
  await page.screenshot({ path: path.join(outDir, "home-desktop-1440-full.png"), fullPage: true });

  for (const vp of STANDARD_VIEWPORTS.slice(1)) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await settleFrame(page, 140);
    await page.screenshot({ path: path.join(outDir, `home-${vp.label}.png`) });
  }
});

test("Visual QA Home: reduced-motion and WebGL failure fallback", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/index.html");
  await expect(page.locator('.hero-stage[data-motion="static"]')).toBeVisible();
  await settleFrame(page, 140);
  await page.screenshot({ path: path.join(outDir, "home-reduced-motion.png") });

  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/index.html");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-ready", "false");
  await settleFrame(page, 140);
  await page.screenshot({ path: path.join(outDir, "home-webgl-fallback.png") });
});

test("Visual QA Bare Library: desktop and mobile overview", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html");
  await expect(page.locator(".library-intro")).toBeVisible();
  await settleFrame(page, 140);
  await page.screenshot({ path: path.join(outDir, "library-bare-desktop-1440.png") });

  await page.setViewportSize({ width: 390, height: 844 });
  await settleFrame(page, 140);
  await page.screenshot({ path: path.join(outDir, "library-bare-mobile-390.png") });
});

for (const course of COURSE_SPECS) {
  test(`Visual QA ${course.title}: responsive framing & key states`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/library.html?course=${course.slug}`);
    await expect(page.locator(course.canvas)).toBeVisible({ timeout: 10000 });
    await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-ready", "true", {
      timeout: 10000,
    });
    await settleFrame(page);
    await page.screenshot({ path: path.join(outDir, `${course.slug}-desktop-1440.png`) });

    for (const state of course.states) {
      await state.apply(page);
      await settleFrame(page, 150);
      await page.screenshot({ path: path.join(outDir, `${course.slug}-state-${state.label}.png`) });
    }

    for (const vp of STANDARD_VIEWPORTS.slice(1)) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await settleFrame(page, 150);
      await page.screenshot({ path: path.join(outDir, `${course.slug}-${vp.label}.png`) });
    }
  });

  test(`Visual QA ${course.title}: reduced-motion & WebGL fallback`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/library.html?course=${course.slug}`);
    await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "static", {
      timeout: 10000,
    });
    await settleFrame(page, 150);
    await page.screenshot({ path: path.join(outDir, `${course.slug}-reduced-motion.png`) });

    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(`/library.html?course=${course.slug}`);
    await expect(page.locator(".course-static-fallback")).toBeVisible({ timeout: 10000 });
    await settleFrame(page, 150);
    await page.screenshot({ path: path.join(outDir, `${course.slug}-webgl-fallback.png`) });
  });
}
