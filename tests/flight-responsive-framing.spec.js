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

test.describe("Advanced Physics Flight Responsive Camera & Composition Engine", () => {
  test("framing and containment across all 14 viewports (mobile, tablet, desktop)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewports[0].width, height: viewports[0].height });
    await page.goto("/library.html?course=lab-advanced-physics");

    const canvas = page.locator(".flight-wind-tunnel-hero-canvas");
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(200);

    for (const vp of viewports) {
      const ctx = `${vp.width}x${vp.height} (${vp.expectedMode})`;
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(100);

      const diag = await page.evaluate(() => {
        const stage = document.querySelector(".course-hero-stage");
        const sim = stage?.__flightWindTunnelSim;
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

      // Verify landmarks are in front of camera
      expect(diag.landmarks.wingPivot.inFront, ctx).toBe(true);
      expect(diag.landmarks.sectorGauge.inFront, ctx).toBe(true);
      expect(diag.landmarks.inletMouth.inFront, ctx).toBe(true);
      expect(diag.landmarks.blowerMotor.inFront, ctx).toBe(true);

      if (vp.expectedMode === "desktop") {
        // Desktop split mode: entire apparatus must fit inside canvas with front-facing angle and large presence
        expect(diag.isFullyContained, ctx).toBe(true);
        expect(Math.abs(diag.azimuthDeg), ctx).toBeLessThan(6.0); // Front-facing, noble scientific orientation (no crooked 3/4 yaw)
        expect(diag.horizontalSpan, ctx).toBeGreaterThan(1.80); // Strong visual presence occupying >= 90% of stage width
        expect(diag.landmarks.inletMouth.ndcX, ctx).toBeGreaterThan(-1.0);
        expect(diag.landmarks.blowerMotor.ndcX, ctx).toBeLessThan(1.0);
        expect(diag.landmarks.sectorGauge.ndcY, ctx).toBeLessThan(1.0);
        expect(diag.landmarks.footLeft.ndcY, ctx).toBeGreaterThan(-1.0);
        expect(diag.landmarks.footRight.ndcY, ctx).toBeGreaterThan(-1.0);
      } else if (vp.expectedMode === "tablet") {
        // Tablet mode: entire apparatus must fit inside canvas with front-facing angle
        expect(diag.isFullyContained, ctx).toBe(true);
        expect(Math.abs(diag.azimuthDeg), ctx).toBeLessThan(6.0);
        expect(diag.landmarks.inletMouth.ndcX, ctx).toBeGreaterThan(-1.0);
        expect(diag.landmarks.blowerMotor.ndcX, ctx).toBeLessThan(1.0);
      } else {
        // Mobile mode: central wing and sector meter are in primary view, CTA is unobstructed
        expect(diag.landmarks.wingPivot.ndcX, ctx).toBeGreaterThan(-0.8);
        expect(diag.landmarks.wingPivot.ndcX, ctx).toBeLessThan(0.8);
        expect(diag.landmarks.wingPivot.ndcY, ctx).toBeGreaterThan(-0.8);
        expect(diag.landmarks.wingPivot.ndcY, ctx).toBeLessThan(0.8);
      }

      // Verify Persian copy and primary CTA button are visible and interactable
      const cta = page.locator(".course-hero-actions a.button.primary");
      await expect(cta).toBeVisible();
    }
  });

  test("899px to 900px breakpoint transition is seamless and dynamically updates camera", async ({
    page,
  }) => {
    // 1. Start at 899px (tablet mode)
    await page.setViewportSize({ width: 899, height: 900 });
    await page.goto("/library.html?course=lab-advanced-physics");
    await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(200);

    const mode899 = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      return stage?.__flightWindTunnelSim?.getFramingDiagnostics()?.layoutMode;
    });
    expect(mode899).toBe("tablet");

    // 2. Resize to 900px (desktop mode)
    await page.setViewportSize({ width: 900, height: 900 });
    await page.waitForTimeout(200);

    const diag900 = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      return stage?.__flightWindTunnelSim?.getFramingDiagnostics();
    });
    expect(diag900?.layoutMode).toBe("desktop");
    expect(diag900?.isFullyContained).toBe(true);

    // 3. Resize back to 899px
    await page.setViewportSize({ width: 899, height: 900 });
    await page.waitForTimeout(200);

    const mode899Back = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      return stage?.__flightWindTunnelSim?.getFramingDiagnostics()?.layoutMode;
    });
    expect(mode899Back).toBe("tablet");
  });
});
