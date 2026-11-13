import { test, expect } from "@playwright/test";

const viewports = [
  { width: 320, height: 700, expectedMode: "mobile" },
  { width: 360, height: 800, expectedMode: "mobile" },
  { width: 390, height: 844, expectedMode: "mobile" },
  { width: 430, height: 900, expectedMode: "mobile" },
  { width: 700, height: 900, expectedMode: "tablet" },
  { width: 768, height: 1024, expectedMode: "tablet" },
  { width: 820, height: 1180, expectedMode: "tablet" },
  { width: 899, height: 900, expectedMode: "tablet" },
  { width: 900, height: 900, expectedMode: "desktop" },
  { width: 1024, height: 768, expectedMode: "desktop" },
  { width: 1280, height: 800, expectedMode: "desktop" },
  { width: 1366, height: 768, expectedMode: "desktop" },
  { width: 1440, height: 900, expectedMode: "desktop" },
  { width: 1920, height: 1080, expectedMode: "desktop" },
];

test.describe("Physics 2 Induction Responsive Camera & Framing Engine", () => {
  for (const vp of viewports) {
    test(`framing and containment at ${vp.width}x${vp.height} (${vp.expectedMode} mode)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/library.html?course=lab-physics-2");

      const canvas = page.locator(".physics2-induction-hero-canvas");
      await expect(canvas).toBeVisible({ timeout: 10000 });

      // Settle initial render
      await page.waitForTimeout(250);

      const diag = await page.evaluate(() => {
        const stage = document.querySelector(".course-hero-stage");
        const sim = stage?.__physics2InductionSim;
        if (!sim) return null;

        const d = sim.getFramingDiagnostics();
        const doc = document.documentElement;
        const scrollW = doc.scrollWidth;
        const clientW = doc.clientWidth;

        return {
          ...d,
          hasHorizontalOverflow: scrollW > clientW + 1,
        };
      });

      expect(diag).not.toBeNull();
      expect(diag.layoutMode).toBe(vp.expectedMode);
      expect(diag.hasHorizontalOverflow).toBe(false);

      // Verify all critical landmarks are in front of camera
      expect(diag.landmarks.coilCenter.inFront).toBe(true);
      expect(diag.landmarks.magnetFront.inFront).toBe(true);
      expect(diag.landmarks.galvanometerCenter.inFront).toBe(true);
      expect(diag.landmarks.footLeft.inFront).toBe(true);
      expect(diag.landmarks.footRight.inFront).toBe(true);

      if (vp.expectedMode === "desktop") {
        // Desktop split mode: entire apparatus must fit inside stage with front-facing angle and strong presence
        expect(diag.isFullyContained).toBe(true);
        expect(Math.abs(diag.azimuthDeg)).toBeLessThan(8.0); // Front-facing, noble scientific orientation
        expect(diag.horizontalSpan).toBeGreaterThan(1.50); // Strong visual presence
        expect(diag.landmarks.magnetFront.ndcX).toBeGreaterThan(-1.0);
        expect(diag.landmarks.galvanometerCenter.ndcX).toBeLessThan(1.0);
        expect(diag.landmarks.footLeft.ndcY).toBeGreaterThan(-1.0);
        expect(diag.landmarks.footRight.ndcY).toBeGreaterThan(-1.0);
      } else if (vp.expectedMode === "tablet") {
        // Tablet mode: entire apparatus must fit inside stage
        expect(diag.isFullyContained).toBe(true);
        expect(Math.abs(diag.azimuthDeg)).toBeLessThan(8.0);
      } else {
        // Mobile mode: central solenoid and magnet are in primary focus, meter rim is framed, CTA is unobstructed
        expect(diag.projectedMeterRim.allInFront).toBe(true);
        expect(diag.projectedCoilSilhouette.allInFront).toBe(true);

        expect(diag.landmarks.coilCenter.ndcX).toBeGreaterThan(-0.8);
        expect(diag.landmarks.coilCenter.ndcX).toBeLessThan(0.8);
        expect(diag.landmarks.coilCenter.ndcY).toBeGreaterThan(-0.8);
        expect(diag.landmarks.coilCenter.ndcY).toBeLessThan(0.8);

        // On 360px+ devices, verify meter rim is framed cleanly (maxX <= 1.05)
        if (vp.width >= 360) {
          expect(diag.projectedMeterRim.maxX).toBeLessThanOrEqual(1.05);
        }

        // CTA remains interactive and visible
        const cta = page.locator(".course-hero-actions a.button.primary");
        await expect(cta).toBeVisible();
      }
    });
  }
});
