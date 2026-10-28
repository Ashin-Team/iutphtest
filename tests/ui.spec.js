import { test, expect } from "@playwright/test";
import { resources } from "../dist-server/catalog.js";
import { collections } from "../dist-server/collections.js";

test("archive artwork outage leaves reduced-motion navigation and search usable", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/instrument-fragments.svg", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".hero h1")).toHaveCSS("opacity", "1");
  await expect(page.locator(".hero-stage")).toHaveAttribute(
    "data-motion",
    "static",
  );
  await page.locator(".collection-tile").first().click();
  await expect(page).toHaveURL(/library\.html\?course=lab-optics$/);
  await page.getByRole("searchbox").fill("مایكلسون");
  await expect(page.locator(".resource")).toHaveCount(3);
  await expect(page.getByRole("searchbox")).toBeFocused();
});

for (const width of [320, 360, 375, 390, 520, 600, 700, 768, 1024, 1440, 1920]) {
  for (const name of ["index", "library"]) {
    test(`${name}: RTL and layout at ${width}px`, async (
      { page },
      testInfo,
    ) => {
      await page.setViewportSize({ width, height: width >= 1024 ? 900 : 844 });
      const errors = [],
        external = [],
        failures = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => {
        if (!r.url().startsWith("http://127.0.0.1:5173"))
          external.push(r.url());
      });
      page.on("response", (r) => {
        if (r.status() >= 400) failures.push(r.url());
      });
      await page.goto(`/${name}.html`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.locator("html")).toHaveAttribute("lang", "fa");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect(
        await page.evaluate(
          () =>
            document.fonts.check("400 16px Vazirmatn") &&
            document.fonts.check("700 32px Estedad"),
        ),
      ).toBe(true);
      if (name === "library") {
        await expect(page.locator(".resource")).toHaveCount(86);
        await expect(page.locator(".download:disabled")).toHaveCount(86);
        expect(await page.locator(".download").allTextContents()).toEqual(
          Array(86).fill("به‌زودی"),
        );
        await expect(page.locator(".course-pill")).toHaveCount(12); // "همه دوره‌ها" + 11 courses
      } else {
        await expect(page.locator(".collection-tile")).toHaveCount(11);
        await expect(page.locator(".category-card")).toHaveCount(0);
        await expect(
          page.locator(".collection-tile").first(),
        ).toHaveAttribute("href", "./library.html?course=lab-optics");
        await expect(
          page.locator(".collection-total").first(),
        ).toHaveText("۱۷ منبع");
        await expect(page.locator('.hero-stage[aria-hidden="true"]')).toBeVisible();
        await expect(page.locator(".hero-stage")).toHaveAttribute("aria-hidden", "true");
        if (width <= 700) {
          const headlineRect = await page
            .locator("h1")
            .evaluate((e) => {
              const r = e.getBoundingClientRect();
              return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) };
            });
          const stageRect = await page
            .locator(".hero-stage")
            .evaluate((e) => {
              const r = e.getBoundingClientRect();
              return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) };
            });
          const ctaRect = await page
            .locator(".hero-actions .primary")
            .evaluate((e) => {
              const r = e.getBoundingClientRect();
              return { top: Math.round(r.top), bottom: Math.round(r.bottom) };
            });
          const collectionTop = await page
            .locator(".collection")
            .evaluate((e) => Math.round(e.getBoundingClientRect().top));

          // A. Stage bounds significantly overlap H1 bounds on mobile
          expect(stageRect.top).toBeLessThanOrEqual(headlineRect.top);
          expect(stageRect.bottom).toBeGreaterThanOrEqual(headlineRect.bottom);

          // B. Stage is not an isolated block below the CTAs
          expect(stageRect.top).toBeLessThan(ctaRect.top);

          // C. Primary CTA is visible and interactive
          await expect(page.locator(".hero-actions .primary")).toBeVisible();

          // D. Hero stage has healthy full hero height (not 128-160px strip)
          expect(stageRect.height).toBeGreaterThanOrEqual(350);

          // E. Collection section starts naturally after hero
          expect(collectionTop).toBeGreaterThanOrEqual(stageRect.bottom);
        }
      }
      const headerInteractiveSelector = width <= 700 ? ".mobile-nav-toggle" : "header .desktop-nav a";
      for (const selector of [
        ".button",
        ".categories button",
        headerInteractiveSelector,
      ]) {
        for (const box of await page.locator(selector).evaluateAll((es) =>
          es.map((e) => ({
            h: e.getBoundingClientRect().height,
            right: e.getBoundingClientRect().right,
            left: e.getBoundingClientRect().left,
          })),
        )) {
          expect(box.h).toBeGreaterThanOrEqual(44);
          expect(box.left).toBeGreaterThanOrEqual(0);
          expect(box.right).toBeLessThanOrEqual(width);
        }
      }
      for (const h of await page
        .locator(".course-pill")
        .evaluateAll((es) => es.map((e) => e.getBoundingClientRect().height))) {
        expect(h).toBeGreaterThanOrEqual(44);
      }
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
      expect(failures).toEqual([]);
      await page.screenshot({
        path: testInfo.outputPath(`${name}-${width}.png`),
        fullPage: true,
      });
    });
  }
}

test("collection directory scales from one to four RTL columns", async ({
  page,
}) => {
  for (const [width, expectedColumns] of [
    [320, 1],
    [360, 2],
    [768, 3],
    [1400, 4],
    [1920, 4],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/index.html");
    const grid = page.locator(".collection-grid");
    await expect(grid.locator(":scope > .collection-tile")).toHaveCount(11);
    const alignedRight = await page
      .locator(".collection-tile")
      .first()
      .evaluate((tile) => {
        const card = tile.getBoundingClientRect();
        const parent = tile.parentElement.getBoundingClientRect();
        return Math.abs(card.right - parent.right) < 1;
      });
    expect(alignedRight).toBe(true);

    const positions = await grid.evaluate((element) => {
      const templateColumns = getComputedStyle(element).gridTemplateColumns;
      const columns = templateColumns.trim().split(/\s+/).length;
      const leftEdges = [...element.querySelectorAll(".collection-tile")].map(
        (tile) => Math.round(tile.getBoundingClientRect().left),
      );
      return { columns, visibleColumns: new Set(leftEdges).size };
    });
    expect(positions.columns).toBe(expectedColumns);
    expect(positions.visibleColumns).toBe(expectedColumns);
    await expect(grid.locator(":scope > .collection-tile")).toHaveCount(11);
  }
});

test("navigation, filters, Persian search, empty state and safe downloads", async ({
  page,
}, testInfo) => {
  await page.goto("/index.html");
  await page.locator(".collection-tile").first().click();
  await expect(page).toHaveURL(/library\.html\?course=lab-optics$/);

  // Optics lab has 17 total items: 1 manual, 15 reports, 1 supplementary (xlsx)
  await expect(page.locator(".resource")).toHaveCount(17);

  await page.locator("[data-category=report]").click();
  await expect(page.locator(".resource")).toHaveCount(15);
  await expect(page.locator("[data-category=report]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.locator("[data-category=manual]").click();
  await expect(page.locator(".resource")).toHaveCount(1);

  await page.locator("[data-category=all]").click();
  await expect(page.locator(".resource")).toHaveCount(17);

  // Search with Arabic kaf variant "مایكلسون" matching "مایکلسون"
  await page.getByRole("searchbox").fill("مایكلسون");
  await expect(page.locator(".resource")).toHaveCount(3);

  // Search with Fraunhofer
  await page.getByRole("searchbox").fill("فرانهوفر");
  await expect(page.locator(".resource")).toHaveCount(1);
  await expect(page.locator(".resource h3")).toContainText("فرانهوفر");

  // Empty state
  await page.getByRole("searchbox").fill("عبارت_بدون_نتیجه_تست");
  await expect(page.locator(".empty")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("no-results.png"),
    fullPage: true,
  });

  // Reset restores full 86 published resources
  await page.getByRole("button", { name: "پاک کردن فیلترها و جست‌وجو" }).click();
  await expect(page.locator(".resource")).toHaveCount(86);
  await expect(page.locator(".download:disabled")).toHaveCount(86);
  await expect(page.locator(".download").first()).toHaveAccessibleName(
    /دانلود .+؛ به‌زودی/,
  );

  let requestCount = 0;
  page.on("request", () => requestCount++);
  const requestCountBeforeClick = requestCount;
  const clicks = await page.evaluate(() => {
    let count = 0;
    document.addEventListener("click", () => count++, true);
    document.querySelector(".download").click();
    return count;
  });
  expect(clicks).toBe(0);
  expect(requestCount).toBe(requestCountBeforeClick);
  expect(
    await page
      .locator(".download")
      .evaluateAll((els) =>
        els.every((el) => !el.classList.contains("primary")),
      ),
  ).toBe(true);
  await expect(
    page
      .locator(".download")
      .first()
      .evaluate((el) => getComputedStyle(el).cursor),
  ).resolves.toBe("not-allowed");
  await expect(
    page.locator('a[download],a[href="#"],a[href="#download"]'),
  ).toHaveCount(0);

  // Course pills test: click "فیزیک جدید" (7 published resources including textbooks and solutions)
  await page.locator('.course-pill[data-course="modern-physics"]').click();
  await expect(page).toHaveURL(/course=modern-physics/);
  await expect(page.locator(".resource")).toHaveCount(7);

  await page.reload();
  await expect(page.locator(".resource")).toHaveCount(7);

  // Test textbook category filter on modern-physics: exactly 2 textbooks
  await page.locator('button[data-category="textbook"]').click();
  await expect(page).toHaveURL(/category=textbook/);
  await expect(page.locator(".resource")).toHaveCount(2);

  // Test solution category filter on modern-physics: exactly 2 solutions
  await page.locator('button[data-category="solution"]').click();
  await expect(page).toHaveURL(/category=solution/);
  await expect(page.locator(".resource")).toHaveCount(2);
});

test("homepage hero secondary CTA jumps to educational collections section", async ({
  page,
}) => {
  await page.goto("/index.html");
  const secondaryCta = page.locator(".hero-actions a.secondary");
  await expect(secondaryCta).toHaveAttribute("href", "#courses");
  await expect(page.locator("section#courses")).toBeVisible();

  await secondaryCta.click();

  // URL should have #courses hash and remain on homepage without navigating to library.html
  expect(page.url()).toMatch(/\/(index\.html)?#courses$/);
  expect(page.url()).not.toContain("library.html");
  await expect(page.locator("#courses")).toBeInViewport();
});

for (const width of [320, 390, 700]) {
  for (const pageName of ["index", "library"]) {
    test(`${pageName}: mobile hamburger navigation matrix at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/${pageName}.html`);
      await page.evaluate(() => document.fonts.ready);

      const toggle = page.locator(".mobile-nav-toggle");
      const panel = page.locator("#mobile-nav");
      const desktopNav = page.locator(".desktop-nav");

      // 1. Initial state: mobile menu is closed, desktop links hidden
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toHaveAttribute("aria-label", "باز کردن منو");
      await expect(panel).toBeHidden();
      await expect(desktopNav).toBeHidden();

      // Verify no duplicate visible navigation links while menu is closed
      await expect(page.locator("header nav:visible a")).toHaveCount(0);

      // 2. Minimum 44x44px touch target for toggle
      const toggleBox = await toggle.boundingBox();
      expect(toggleBox).not.toBeNull();
      expect(toggleBox.width).toBeGreaterThanOrEqual(44);
      expect(toggleBox.height).toBeGreaterThanOrEqual(44);

      // 3. Click opens menu
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(toggle).toHaveAttribute("aria-label", "بستن منو");
      await expect(panel).toBeVisible();

      // Exactly 2 visible navigation links when open
      await expect(page.locator("header nav:visible a")).toHaveCount(2);

      // 4. Mobile links are visible and correctly labeled
      const homeLink = panel.locator('a[href="./index.html"]');
      const libraryLink = panel.locator('a[href="./library.html"]');
      await expect(homeLink).toBeVisible();
      await expect(homeLink).toHaveText("خانه");
      await expect(libraryLink).toBeVisible();
      await expect(libraryLink).toHaveText("منابع");

      // 5. Active page marked by aria-current
      if (pageName === "index") {
        await expect(homeLink).toHaveAttribute("aria-current", "page");
        await expect(libraryLink).not.toHaveAttribute("aria-current");
      } else {
        await expect(libraryLink).toHaveAttribute("aria-current", "page");
        await expect(homeLink).not.toHaveAttribute("aria-current");
      }

      // 6. Escape closes menu, hides panel, and restores focus to toggle
      await page.keyboard.press("Escape");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(panel).toBeHidden();
      await expect(toggle).toBeFocused();

      // 7. Click outside closes menu
      await toggle.click();
      await expect(panel).toBeVisible();
      await page.mouse.click(10, 500); // click outside in the main body
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(panel).toBeHidden();

      // 8. Resizing to desktop (701px) hides toggle, closes panel, and displays desktop nav
      await toggle.click();
      await expect(panel).toBeVisible();
      await page.setViewportSize({ width: 701, height: 800 });
      await expect(toggle).toBeHidden();
      await expect(panel).toBeHidden();
      await expect(desktopNav).toBeVisible();
      await expect(page.locator("header .desktop-nav a:visible")).toHaveCount(2);
    });
  }
}

test("mobile hamburger navigation link interaction navigates correctly", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/index.html");
  await page.click(".mobile-nav-toggle");
  await page.click('#mobile-nav a[href="./library.html"]');
  await expect(page).toHaveURL(/library.html$/);
  await expect(page.locator(".resource")).toHaveCount(86);

  // From library back to home
  await page.click(".mobile-nav-toggle");
  await page.click('#mobile-nav a[href="./index.html"]');
  await expect(page).toHaveURL(/\/(index\.html)?$/);
  await expect(page.locator(".hero-stage")).toBeVisible();
});

test("mobile primary CTA click is not obstructed by background canvas or overlays", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/index.html");
  await page.waitForSelector('.hero-stage[data-ready="true"]');

  // Verify hit testing resolves directly to the button
  const cta = page.locator(".hero-actions a.primary");
  await expect(cta).toBeVisible();
  const ctaBox = await cta.boundingBox();
  expect(ctaBox).not.toBeNull();

  const hitElementTag = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    return el ? el.closest("a.primary") !== null : false;
  }, { x: ctaBox.x + ctaBox.width / 2, y: ctaBox.y + ctaBox.height / 2 });

  expect(hitElementTag).toBe(true);

  // Click navigates to library.html
  await cta.click();
  await expect(page).toHaveURL(/library.html$/);
});

test("mobile secondary CTA click jumps to educational collections section", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/index.html");
  await page.waitForSelector('.hero-stage[data-ready="true"]');

  const secondaryCta = page.locator(".hero-actions a.secondary");
  await expect(secondaryCta).toBeVisible();
  await secondaryCta.click();
  await expect(page.locator(".collection")).toBeInViewport();
});
