import { test, expect } from "@playwright/test";
import { resources } from "../dist-server/catalog.js";

test.use({ reducedMotion: "no-preference" });
const geometry = (page) =>
  page.locator(".hero-stage").getAttribute("data-frame");
const stability = async (page) => {
  const before = await geometry(page);
  // A paused scene must remain unchanged over several possible frame intervals.
  await page.waitForTimeout(180);
  expect(await geometry(page)).toBe(before);
};

// Mock response for resources availability
const response = {
  ok: true,
  configured: true,
  resources: resources.map((r, i) => ({
    id: r.id,
    courseId: r.courseId,
    category: r.category,
    available: i < 2,
    status: i < 2 ? "available" : "missing",
    message: i < 2 ? "آماده دانلود" : "این فایل در مخزن یافت نشد.",
  })),
};

const firstManual = resources.find((r) => r.category === "manual");

test("home: perceptible entrance samples, changing geometry, local assets, accessible scene", async ({
  page,
}) => {
  const errors = [],
    external = [],
    failures = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("request", (req) => {
    if (!new URL(req.url()).hostname.match(/^(127\.0\.0\.1|localhost)$/))
      external.push(req.url());
  });
  page.on("response", (res) => {
    if (res.status() >= 400) failures.push(res.url());
  });
  await page.goto("/");
  const heading = page.locator(".hero h1");
  const samples = await heading.evaluate((element) => {
    const animation = element.getAnimations()[0];
    if (!animation) throw new Error("No heading entrance animation");
    animation.pause();
    return [110, 260, 450, 880].map((time) => {
      animation.currentTime = time;
      const style = getComputedStyle(element);
      return {
        opacity: Number(style.opacity),
        y: new DOMMatrix(style.transform).m42,
      };
    });
  });
  expect(samples[0].y).toBeGreaterThan(18);
  expect(samples[0].opacity).toBeLessThan(0.5);
  expect(samples[1].y).toBeLessThan(samples[0].y);
  expect(samples[2].opacity).toBeGreaterThan(samples[1].opacity);
  expect(samples[3].y).toBe(0);
  await heading.evaluate((e) => e.getAnimations().forEach((a) => a.finish()));
  await expect(page.locator(".hero-stage")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(".hero-stage")).toHaveAttribute(
    "data-motion",
    "running",
  );
  const first = await geometry(page);
  await expect.poll(() => geometry(page)).not.toBe(first);
  await expect(heading).toHaveCSS("opacity", "1");
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
  expect(failures).toEqual([]);
});

test("hero lifecycle: offscreen and hidden pause; returning resumes with bounded phase", async ({
  page,
}) => {
  await page.goto("/");
  const scene = page.locator(".hero-stage");
  await expect(scene).toHaveAttribute("data-motion", "running");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(scene).toHaveAttribute("data-motion", "paused");
  await stability(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(scene).toHaveAttribute("data-motion", "running");
  const visiblePath = await geometry(page);
  await expect.poll(() => geometry(page)).not.toBe(visiblePath);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(scene).toHaveAttribute("data-motion", "paused");
  await stability(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: false,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(scene).toHaveAttribute("data-motion", "running");
  const resumed = await geometry(page);
  await expect.poll(() => geometry(page)).not.toBe(resumed);
});

test("reduced motion before load and during session; static fallback without observers", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const scene = page.locator(".hero-stage");
  await expect(scene).toHaveAttribute("data-motion", "static");
  await stability(page);
  await expect(page.locator(".collection-tile").first()).toHaveCSS("opacity", "1");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(scene).toHaveAttribute("data-motion", "running");
  const first = await geometry(page);
  await expect.poll(() => geometry(page)).not.toBe(first);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(scene).toHaveAttribute("data-motion", "static");
  await stability(page);
  await page.goto("/library.html");
  expect(
    await page
      .locator("#catalog")
      .evaluate((e) => e.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await expect(page.locator(".resource")).toHaveCount(86);
  await page.addInitScript(() => {
    window.IntersectionObserver = undefined;
    Element.prototype.animate = undefined;
  });
  await page.goto("/");
  await expect(page.locator('.hero-stage[aria-hidden="true"]')).toBeVisible();
  await expect(page.locator(".collection-tile").first()).toHaveCSS("opacity", "1");
});

for (const latency of [0, 150, 650, "error"]) {
  test(`catalog: ${latency}ms availability preserves entrance nodes and focus`, async ({
    page,
  }) => {
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await page.route("**/api/resources", async (route) => {
      await gate;
      if (latency === "error")
        await route.fulfill({ status: 503, body: "{}" });
      else await route.fulfill({ json: response });
    });
    await page.goto("/library.html");
    const initial = await page
      .locator(".resource-section")
      .first()
      .evaluate((e) => {
        window.initialSection = e;
        window.initialAnimation = e.getAnimations()[0];
        window.initialAnimations = [
          ...document.querySelectorAll(".resource-section"),
        ].flatMap((section) => section.getAnimations());
        return !!window.initialAnimation;
      });
    expect(initial).toBe(true);
    await page.locator("#search").focus();
    if (typeof latency === "number" && latency)
      await page.waitForTimeout(latency);
    release();
    if (latency !== "error")
      await expect(page.locator(".download:not(:disabled)")).toHaveCount(2);
    else await expect(page.locator(".download:disabled")).toHaveCount(86);
    expect(
      await page
        .locator(".resource-section")
        .first()
        .evaluate((e) => e === window.initialSection),
    ).toBe(true);
    await expect(page.locator("#search")).toBeFocused();
    await page.evaluate(() =>
      Promise.all(window.initialAnimations.map((a) => a.finished)),
    );
    expect(
      await page
        .locator("#catalog")
        .evaluate(
          (e) =>
            e
              .getAnimations({ subtree: true })
              .filter((a) =>
                a.effect.target.classList.contains("resource-section"),
              ).length,
        ),
    ).toBe(0);
    await page.locator("#search").fill("مایكلسون");
    await expect(page.locator(".resource")).toHaveCount(3);
    expect(
      await page
        .locator("#catalog")
        .evaluate(
          (e) =>
            e
              .getAnimations({ subtree: true })
              .filter((a) =>
                a.effect.target.classList.contains("resource-section"),
              ).length,
        ),
    ).toBe(0);
  });
}

test("input during mount wins; delayed availability applies only to current filtered rows", async ({
  page,
}) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/api/resources", async (route) => {
    await gate;
    await route.fulfill({ json: response });
  });
  await page.goto("/library.html");
  const search = page.locator("#search");
  for (const text of ["م", "ما", "مای", "مایكلسون"]) await search.fill(text);
  await expect(page.locator(".resource")).toHaveCount(3);
  release();
  await expect(page.locator(".download")).toHaveCount(3);
  await expect(search).toBeFocused();

  // In مایکلسون search matches: 3 reports
  for (const [category, count] of [
    ["manual", 0],
    ["report", 3],
    ["all", 3],
  ]) {
    const button = page.locator(`[data-category="${category}"]`);
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".resource")).toHaveCount(count);
  }
  await search.fill("ناشناخته_xyz");
  await expect(page.locator(".empty")).toBeVisible();
  await page.locator("#reset").click();
  await expect(page.locator(".resource")).toHaveCount(86);
  await expect(search).toBeFocused();
  await page.goto("/");
  await page.locator(".hero-actions .primary").click();
  expect(page.url()).toMatch(/\/(index\.html)?#courses$/);
  expect(page.url()).not.toContain("library.html");
  await expect(page.locator("#courses")).toBeInViewport();
  await page.locator(".collection-tile").first().click();
  await expect(page.locator(".resource")).toHaveCount(17);
  await page.goBack();
  await page.locator(".hero-stage").scrollIntoViewIfNeeded();
  await expect(page.locator(".hero-stage")).toHaveAttribute(
    "data-motion",
    "running",
  );
});

test("download checking feedback and error recovery keep rows steady and keyboard focus usable", async ({
  page,
}) => {
  await page.route("**/api/resources", (route) =>
    route.fulfill({ json: response }),
  );
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(`**/api/download/${firstManual.id}/check`, async (route) => {
    await gate;
    await route.fulfill({
      status: 503,
      json: {
        ok: false,
        status: "upstream_error",
        message: "خطا در دریافت فایل از مخزن.",
      },
    });
  });
  await page.goto("/library.html");
  await page.locator(".manual .download").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".manual .download").first()).toHaveAttribute(
    "aria-busy",
    "true",
  );
  await expect(page.locator("#download-feedback")).toHaveAttribute(
    "role",
    "status",
  );
  expect(
    await page
      .locator("#catalog")
      .evaluate(
        (e) =>
          e
            .getAnimations({ subtree: true })
            .filter((a) =>
              a.effect.target.classList.contains("resource-section"),
            ).length,
      ),
  ).toBeLessThanOrEqual(2);
  release();
  await expect(page.locator("#download-feedback")).toHaveAttribute(
    "role",
    "alert",
  );
  await expect(page.locator(".manual .download").first()).toBeEnabled();
  await expect(page.locator(".manual .download").first()).toBeFocused();
});

test("keyboard skip link, focus and mobile touch scrolling", async ({
  browser,
  page,
  baseURL,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".site-header .brand")).toBeFocused();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "no-preference",
  });
  const mobile = await context.newPage();
  await mobile.goto(`${baseURL || "http://127.0.0.1:5173"}/`);
  await expect(mobile.locator(".hero-stage")).toHaveAttribute(
    "data-motion",
    "running",
  );
  // Verify real mobile navigation toggle and active menu panel styling
  const toggle = mobile.locator(".mobile-nav-toggle");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  const activeLink = mobile.locator("#mobile-nav nav [aria-current='page']");
  await expect(activeLink).toBeVisible();
  await expect(activeLink).toHaveCSS("color", "rgb(86, 216, 245)");

  await mobile.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(mobile.locator("#mobile-nav")).toBeHidden();
  await expect(toggle).toBeFocused();
  await mobile.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await mobile.locator(".collection-tile").first().tap();
  await expect(mobile.locator(".resource")).toHaveCount(17);
  await context.close();
});

test("hero removal disposes the scene loop", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero-stage")).toHaveAttribute(
    "data-motion",
    "running",
  );
  await page.evaluate(() => {
    window.removedScene = document.querySelector(".hero-stage");
    window.removedScene.remove();
  });
  await expect
    .poll(() => page.evaluate(() => window.removedScene.dataset.motion))
    .toBe("disposed");
});

test("immediate availability before first paint never remounts catalog sections", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.catalogMounts = 0;
    new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes) {
          if (node instanceof Element && node.matches(".resource-section"))
            window.catalogMounts++;
        }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.route("**/api/resources", (route) =>
    route.fulfill({ json: response }),
  );
  await page.goto("/library.html");
  await expect(page.locator(".download:not(:disabled)")).toHaveCount(2);
  expect(await page.evaluate(() => window.catalogMounts)).toBe(2);
  await page
    .locator(".resource-section")
    .first()
    .evaluate((element) => {
      const animation = element.getAnimations()[0];
      if (!animation) throw new Error("Fast response lost catalog entrance");
      animation.pause();
      animation.currentTime = 180;
    });
  const sample = await page
    .locator(".resource-section")
    .first()
    .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42);
  expect(sample).toBeGreaterThan(12);
});
