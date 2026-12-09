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
  test("framing and containment across all 14 viewports (mobile, tablet, desktop)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewports[0].width, height: viewports[0].height });
    await page.goto("/library.html?course=lab-physics-2");

    const canvas = page.locator(".physics2-induction-hero-canvas");
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(200);

    for (const vp of viewports) {
      const ctx = `${vp.width}x${vp.height} (${vp.expectedMode})`;
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(100);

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

      expect(diag, ctx).not.toBeNull();
      expect(diag.layoutMode, ctx).toBe(vp.expectedMode);
      expect(diag.hasHorizontalOverflow, ctx).toBe(false);

      // Verify all critical landmarks are in front of camera
      expect(diag.landmarks.coilCenter.inFront, ctx).toBe(true);
      expect(diag.landmarks.magnetFront.inFront, ctx).toBe(true);
      expect(diag.landmarks.galvanometerCenter.inFront, ctx).toBe(true);
      expect(diag.landmarks.footLeft.inFront, ctx).toBe(true);
      expect(diag.landmarks.footRight.inFront, ctx).toBe(true);

      if (vp.expectedMode === "desktop") {
        // Desktop split mode: entire apparatus must fit inside stage with front-facing angle and strong presence
        expect(diag.isFullyContained, ctx).toBe(true);
        expect(Math.abs(diag.azimuthDeg), ctx).toBeLessThan(8.0); // Front-facing, noble scientific orientation
        expect(diag.horizontalSpan, ctx).toBeGreaterThan(1.50); // Strong visual presence
        expect(diag.landmarks.magnetFront.ndcX, ctx).toBeGreaterThan(-1.0);
        expect(diag.landmarks.galvanometerCenter.ndcX, ctx).toBeLessThan(1.0);
        expect(diag.landmarks.footLeft.ndcY, ctx).toBeGreaterThan(-1.0);
        expect(diag.landmarks.footRight.ndcY, ctx).toBeGreaterThan(-1.0);
      } else if (vp.expectedMode === "tablet") {
        // Tablet mode: entire apparatus must fit inside stage
        expect(diag.isFullyContained, ctx).toBe(true);
        expect(Math.abs(diag.azimuthDeg), ctx).toBeLessThan(8.0);
      } else {
        // Mobile mode: central solenoid and magnet are in primary focus, meter rim is framed, CTA is unobstructed
        expect(diag.projectedMeterRim.allInFront, ctx).toBe(true);
        expect(diag.projectedCoilSilhouette.allInFront, ctx).toBe(true);

        expect(diag.landmarks.coilCenter.ndcX, ctx).toBeGreaterThan(-0.8);
        expect(diag.landmarks.coilCenter.ndcX, ctx).toBeLessThan(0.8);
        expect(diag.landmarks.coilCenter.ndcY, ctx).toBeGreaterThan(-0.8);
        expect(diag.landmarks.coilCenter.ndcY, ctx).toBeLessThan(0.8);

        // On 360px+ devices, verify meter rim is framed cleanly (maxX <= 1.05)
        if (vp.width >= 360) {
          expect(diag.projectedMeterRim.maxX, ctx).toBeLessThanOrEqual(1.05);
        }

        // CTA remains interactive and visible
        const cta = page.locator(".course-hero-actions a.button.primary");
        await expect(cta).toBeVisible();
      }
    }
  });
});
