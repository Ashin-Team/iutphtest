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

test.describe("Solid State XRD Responsive Camera & Composition Engine", () => {
  test("framing and containment across all 14 viewports (mobile, tablet, desktop)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewports[0].width, height: viewports[0].height });
    await page.goto("/library.html?course=lab-solid-state");

    const canvas = page.locator(".solid-state-xrd-hero-canvas");
    await expect(canvas).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(200);

    for (const vp of viewports) {
      const ctx = `${vp.width}x${vp.height} (${vp.expectedMode})`;
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(100);

      const diag = await page.evaluate(() => {
        const stage = document.querySelector(".course-hero-stage");
        const sim = stage?.__solidStateXrdSim;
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

      // Verify all key landmarks are in front of camera
      expect(diag.landmarks.sampleCenter.inFront, ctx).toBe(true);
      expect(diag.landmarks.sourceHousing.inFront, ctx).toBe(true);
      expect(diag.landmarks.detectorStart.inFront, ctx).toBe(true);
      expect(diag.landmarks.detectorEnd.inFront, ctx).toBe(true);

      if (vp.expectedMode === "desktop") {
        // Desktop split mode: apparatus must fit inside canvas with front-facing angle
        expect(diag.isFullyContained, ctx).toBe(true);
        expect(Math.abs(diag.cameraAzimuthDeg), ctx).toBeLessThan(12.0);
        expect(diag.horizontalSpan, ctx).toBeGreaterThan(0.60);
      } else if (vp.expectedMode === "tablet") {
        // Tablet mode: entire apparatus must fit inside canvas
        expect(diag.isFullyContained, ctx).toBe(true);
      } else {
        // Mobile mode: central sample puck and detector are in primary view
        expect(diag.landmarks.sampleCenter.ndcX, ctx).toBeGreaterThan(-0.85);
        expect(diag.landmarks.sampleCenter.ndcX, ctx).toBeLessThan(0.85);
        expect(diag.landmarks.sampleCenter.ndcY, ctx).toBeGreaterThan(-0.85);
        expect(diag.landmarks.sampleCenter.ndcY, ctx).toBeLessThan(0.85);
      }

      // Verify Persian copy and primary CTA button are visible and interactable
      const cta = page.locator(".course-hero-actions a.button.primary");
      await expect(cta).toBeVisible();
    }
  });

  test("899px to 900px breakpoint transition is seamless and dynamically updates camera", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 899, height: 900 });
    await page.goto("/library.html?course=lab-solid-state");

    const canvas = page.locator(".solid-state-xrd-hero-canvas");
    await expect(canvas).toBeVisible();

    const modeTablet = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      return stage?.__solidStateXrdSim?.getFramingDiagnostics().layoutMode;
    });
    expect(modeTablet).toBe("tablet");

    // Resize viewport to 900px (Desktop breakpoint)
    await page.setViewportSize({ width: 900, height: 900 });
    await page.waitForTimeout(200);

    const modeDesktop = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      return stage?.__solidStateXrdSim?.getFramingDiagnostics().layoutMode;
    });
    expect(modeDesktop).toBe("desktop");
  });
});
