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
  await page.locator("#course-local-search").fill("مایكلسون");
  await expect(page.locator(".resource")).toHaveCount(3);
  await expect(page.locator("#course-local-search")).toBeFocused();
});

async function assertRtlLayoutAtWidth(page, name, width) {
  await page.setViewportSize({ width, height: width >= 1024 ? 900 : 844 });
  const ctx = `${name}@${width}px`;
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    ctx,
  ).toBe(true);
  expect(
    await page.evaluate(
      () =>
        document.fonts.check("400 16px Vazirmatn") &&
        document.fonts.check("700 32px Estedad"),
    ),
    ctx,
  ).toBe(true);

  if (name === "library") {
    // Course page for Optics: exactly 17 curated resources
    await expect(page.locator(".resource")).toHaveCount(17);
    await expect(page.locator(".download:disabled")).toHaveCount(17);
    expect(await page.locator(".download").allTextContents(), ctx).toEqual(
      Array(17).fill("به‌زودی"),
    );
    await expect(page.locator(".course-hero h1")).toHaveText("آزمایشگاه اپتیک");
    await expect(page.locator(".course-hero-stage")).toBeVisible();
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

    // Visible global search bar above collection grid
    await expect(page.locator("#home-search-input")).toBeVisible();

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

      // Stage bounds significantly overlap H1 bounds on mobile
      expect(stageRect.top, ctx).toBeLessThanOrEqual(headlineRect.top);
      expect(stageRect.bottom, ctx).toBeGreaterThanOrEqual(headlineRect.bottom);
      expect(stageRect.top, ctx).toBeLessThan(ctaRect.top);
      await expect(page.locator(".hero-actions .primary")).toBeVisible();
      expect(stageRect.height, ctx).toBeGreaterThanOrEqual(350);
      expect(collectionTop, ctx).toBeGreaterThanOrEqual(stageRect.bottom);
    }
  }

  // Check min 44x44px touch targets on interactive controls
  const headerInteractiveSelector = width <= 700 ? ".mobile-nav-toggle" : "header .desktop-nav a";
  for (const selector of [
    ".button",
    ".course-categories button",
    headerInteractiveSelector,
  ]) {
    for (const box of await page.locator(selector).evaluateAll((es) =>
      es.map((e) => ({
        h: e.getBoundingClientRect().height,
        right: e.getBoundingClientRect().right,
        left: e.getBoundingClientRect().left,
      })),
    )) {
      expect(box.h, `${ctx} ${selector}`).toBeGreaterThanOrEqual(44);
      expect(box.left, `${ctx} ${selector}`).toBeGreaterThanOrEqual(0);
      expect(box.right, `${ctx} ${selector}`).toBeLessThanOrEqual(width);
    }
  }

  // Mobile header controls adjacency: search and hamburger side-by-side with 8-16px gap
  if (width <= 700) {
    const searchBtn = page.locator("#header-search-trigger");
    const toggleBtn = page.locator(".mobile-nav-toggle");
    await expect(searchBtn).toBeVisible();
    await expect(toggleBtn).toBeVisible();

    const sBox = await searchBtn.boundingBox();
    const tBox = await toggleBtn.boundingBox();
    expect(sBox.height, ctx).toBeGreaterThanOrEqual(44);
    expect(sBox.width, ctx).toBeGreaterThanOrEqual(44);
    expect(tBox.height, ctx).toBeGreaterThanOrEqual(44);
    expect(tBox.width, ctx).toBeGreaterThanOrEqual(44);

    const sCenterY = sBox.y + sBox.height / 2;
    const tCenterY = tBox.y + tBox.height / 2;
    expect(Math.abs(sCenterY - tCenterY), ctx).toBeLessThanOrEqual(2);

    const btnGap = Math.abs(sBox.x - (tBox.x + tBox.width));
    expect(btnGap, ctx).toBeGreaterThanOrEqual(8);
    expect(btnGap, ctx).toBeLessThanOrEqual(16);

    const brandBox = await page.locator("header .brand").boundingBox();
    expect(brandBox.x + brandBox.width, ctx).toBeLessThanOrEqual(width);
    expect(sBox.x, ctx).toBeGreaterThanOrEqual(0);
    expect(tBox.x, ctx).toBeGreaterThanOrEqual(0);
  }
}

for (const [name, width] of [
  ["index", 360],
  ["library", 360],
  ["index", 1440],
]) {
  test(`${name}: RTL and layout at ${width}px @smoke`, async ({ page }) => {
    const errors = [],
      external = [],
      failures = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      const host = new URL(r.url()).hostname;
      if (host !== "127.0.0.1" && host !== "localhost")
        external.push(r.url());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) failures.push(r.url());
    });

    await page.setViewportSize({ width, height: width >= 1024 ? 900 : 844 });
    const targetUrl = name === "library" ? "/library.html?course=lab-optics" : `/${name}.html`;
    await page.goto(targetUrl);
    await page.evaluate(() => document.fonts.ready);
    await assertRtlLayoutAtWidth(page, name, width);

    expect(errors).toEqual([]);
    expect(external).toEqual([]);
    expect(failures).toEqual([]);
  });
}

for (const [name, widths] of [
  ["index", [320, 375, 390, 520, 600, 700, 768, 1024, 1920]],
  ["library", [320, 375, 390, 520, 600, 700, 768, 1024, 1440, 1920]],
]) {
  test(`${name}: RTL and layout across remaining responsive viewports (${widths.join(", ")}px)`, async ({
    page,
  }) => {
    const errors = [],
      external = [],
      failures = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      const host = new URL(r.url()).hostname;
      if (host !== "127.0.0.1" && host !== "localhost")
        external.push(r.url());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) failures.push(r.url());
    });

    await page.setViewportSize({ width: widths[0], height: 844 });
    const targetUrl = name === "library" ? "/library.html?course=lab-optics" : `/${name}.html`;
    await page.goto(targetUrl);
    await page.evaluate(() => document.fonts.ready);

    for (const width of widths) {
      await assertRtlLayoutAtWidth(page, name, width);
    }

    expect(errors).toEqual([]);
    expect(external).toEqual([]);
    expect(failures).toEqual([]);
  });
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

test("navigation, filters, Persian search, empty state and safe downloads @smoke", async ({
  page,
}, testInfo) => {
  await page.goto("/index.html");
  await page.locator(".collection-tile").first().click();
  await expect(page).toHaveURL(/library\.html\?course=lab-optics$/);

  // Optics lab has 17 total items: 1 manual, 15 reports, 1 supplementary (xlsx)
  await expect(page.locator(".resource")).toHaveCount(17);

  await page.locator(".course-categories [data-category=report]").click();
  await expect(page.locator(".resource")).toHaveCount(15);
  await expect(page.locator(".course-categories [data-category=report]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.locator(".course-categories [data-category=manual]").click();
  await expect(page.locator(".resource")).toHaveCount(1);

  await page.locator(".course-categories [data-category=all]").click();
  await expect(page.locator(".resource")).toHaveCount(17);

  // Local Search with Arabic kaf variant "مایكلسون" matching "مایکلسون"
  await page.locator("#course-local-search").fill("مایكلسون");
  await expect(page.locator(".resource")).toHaveCount(3);

  // Search with Fraunhofer
  await page.locator("#course-local-search").fill("فرانهوفر");
  await expect(page.locator(".resource")).toHaveCount(1);
  await expect(page.locator(".resource h3")).toContainText("فرانهوفر");

  // Empty state
  await page.locator("#course-local-search").fill("عبارت_بدون_نتیجه_تست");
  await expect(page.locator(".empty")).toBeVisible();

  // Reset restores full 17 optics published resources
  await page.getByRole("button", { name: "پاک کردن فیلترها و جست‌وجو" }).click();
  await expect(page.locator(".resource")).toHaveCount(17);
  await expect(page.locator(".download:disabled")).toHaveCount(17);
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

  // Navigate to theory course: modern-physics
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".resource")).toHaveCount(7);
  await expect(page.locator(".course-hero-copy .badge")).toContainText("درس نظری");
  await expect(page.locator(".course-hero h1")).toHaveText("فیزیک جدید");

  // Test textbook category filter on modern-physics: exactly 2 textbooks
  await page.locator('.course-categories button[data-category="textbook"]').click();
  await expect(page).toHaveURL(/category=textbook/);
  await expect(page.locator(".resource")).toHaveCount(2);

  // Test solution category filter on modern-physics: exactly 2 solutions
  await page.locator('.course-categories button[data-category="solution"]').click();
  await expect(page).toHaveURL(/category=solution/);
  await expect(page.locator(".resource")).toHaveCount(2);
});

test("all 11 courses render usable course detail pages with correct counts", async ({ page }) => {
  for (const collection of collections) {
    await page.goto(`/library.html?course=${collection.slug}`);
    const expectedCount = resources.filter(
      (r) => r.courseId === collection.id && r.published,
    ).length;
    await expect(page.locator(".course-hero h1")).toHaveText(collection.title);
    await expect(page.locator(".resource")).toHaveCount(expectedCount);
    await expect(page.locator(".breadcrumb [aria-current='page']")).toHaveText(collection.title);
  }
});

test("bare /library.html behaves according to compatibility adapter decision without dead ends @smoke", async ({ page }) => {
  await page.goto("/library.html");
  // Compatibility adapter renders full archive with 86 resources and clear heading
  await expect(page.locator(".resource")).toHaveCount(86);
  await expect(page.locator(".library-intro h1")).toHaveText("فهرست کامل منابع و فایل‌ها");
  await expect(page.locator(".download:disabled")).toHaveCount(86);
});

test("invalid course slug shows friendly recovery path", async ({ page }) => {
  await page.goto("/library.html?course=non-existent-course-slug");
  await expect(page.locator("h2")).toContainText("یافت نشد");
  const recoverBtn = page.locator("a.button.primary");
  await expect(recoverBtn).toHaveAttribute("href", "./index.html#courses");
  await recoverBtn.click();
  await expect(page).toHaveURL(/\/(index\.html)?#courses$/);
});

test("global search queries courses and resources with character normalization @smoke", async ({ page }) => {
  await page.goto("/index.html");

  // Search for Michelson using Arabic kaf "مایكلسون"
  await page.fill("#home-search-input", "مایكلسون");
  await page.waitForTimeout(300);

  // Expect resource results for Michelson
  const resourceResults = page.locator(".search-resource-card");
  await expect(resourceResults).toHaveCount(3);

  // Click on the first search result: navigates directly to optics course and resource anchor
  await resourceResults.first().click();
  await expect(page).toHaveURL(/library\.html\?course=lab-optics#resource-/);
  await expect(page.locator(".course-hero h1")).toHaveText("آزمایشگاه اپتیک");
});

test("homepage hero secondary CTA jumps to search section", async ({
  page,
}) => {
  await page.goto("/index.html");
  const secondaryCta = page.locator(".hero-actions a.secondary");
  await expect(secondaryCta).toHaveAttribute("href", "#global-search-anchor");
  await expect(page.locator("#global-search-anchor")).toBeVisible();

  await secondaryCta.click();
  expect(page.url()).toMatch(/\/(index\.html)?#global-search-anchor$/);
  expect(page.url()).not.toContain("library.html");
  await expect(page.locator("#global-search-anchor")).toBeInViewport();
});

for (const pageName of ["index", "library"]) {
  test(`${pageName}: mobile hamburger navigation matrix across 320px, 390px, and 700px`, async ({ page }) => {
    const targetUrl = pageName === "library" ? "/library.html?course=lab-optics" : `/${pageName}.html`;
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(targetUrl);
    await page.evaluate(() => document.fonts.ready);

    const toggle = page.locator(".mobile-nav-toggle");
    const panel = page.locator("#mobile-nav");
    const desktopNav = page.locator(".desktop-nav");

    for (const width of [320, 390, 700]) {
      const ctx = `${pageName}@${width}px`;
      await page.setViewportSize({ width, height: 844 });

      // 1. Initial state: mobile menu is closed, desktop links hidden
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toHaveAttribute("aria-label", "باز کردن منو");
      await expect(panel).toBeHidden();
      await expect(desktopNav).toBeHidden();

      // 2. Minimum 44x44px touch target for toggle
      const toggleBox = await toggle.boundingBox();
      expect(toggleBox, ctx).not.toBeNull();
      expect(toggleBox.width, ctx).toBeGreaterThanOrEqual(44);
      expect(toggleBox.height, ctx).toBeGreaterThanOrEqual(44);

      // 3. Click opens menu
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(toggle).toHaveAttribute("aria-label", "بستن منو");
      await expect(panel).toBeVisible();

      // Mobile links are visible
      const homeLink = panel.locator('a[href="./index.html"]');
      const coursesLink = panel.locator('a[href="./index.html#courses"]');
      await expect(homeLink).toBeVisible();
      await expect(homeLink).toHaveText("خانه");
      await expect(coursesLink).toBeVisible();
      await expect(coursesLink).toHaveText("مجموعه‌های آموزشی");

      // 4. Escape closes menu, hides panel, and restores focus to toggle
      await page.keyboard.press("Escape");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(panel).toBeHidden();
      await expect(toggle).toBeFocused();

      // 5. Click outside closes menu
      await toggle.click();
      await expect(panel).toBeVisible();
      await page.mouse.click(10, 500);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(panel).toBeHidden();

      // 6. Resizing to desktop (701px) hides toggle, closes panel, and displays desktop nav
      await toggle.click();
      await expect(panel).toBeVisible();
      await page.setViewportSize({ width: 701, height: 800 });
      await expect(toggle).toBeHidden();
      await expect(panel).toBeHidden();
      await expect(desktopNav).toBeVisible();
    }
  });
}

test("mobile primary CTA click is not obstructed by background canvas or overlays", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/index.html");
  await page.waitForSelector('.hero-stage[data-ready="true"]');

  const cta = page.locator(".hero-actions a.primary");
  await expect(cta).toBeVisible();
  const ctaBox = await cta.boundingBox();
  expect(ctaBox).not.toBeNull();

  const hitElementTag = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    return el ? el.closest("a.primary") !== null : false;
  }, { x: ctaBox.x + ctaBox.width / 2, y: ctaBox.y + ctaBox.height / 2 });

  expect(hitElementTag).toBe(true);
  await cta.click();
  expect(page.url()).toMatch(/\/(index\.html)?#courses$/);
  expect(page.url()).not.toContain("library.html");
});

test("all 11 courses have no decorative topic chips and present grounded editorial copy", async ({ page }) => {
  test.slow();
  for (const collection of collections) {
    await page.goto(`/library.html?course=${collection.slug}`);

    // Decorative topic chips must be absent from all 11 course heroes
    await expect(page.locator(".course-topics")).toHaveCount(0);
    await expect(page.locator(".topic-pill")).toHaveCount(0);

    // Lead paragraph is visible and non-empty
    const lead = page.locator(".course-lead");
    await expect(lead).toBeVisible();
    const leadText = (await lead.textContent())?.trim() ?? "";
    expect(leadText.length).toBeGreaterThan(20);

    // One-file and two-file courses without secondary paragraph do not render an empty element
    if (["lab-physics-3", "lab-modern-physics", "lab-nuclear-physics", "physics-3"].includes(collection.slug)) {
      await expect(page.locator(".course-secondary")).toHaveCount(0);
    } else {
      await expect(page.locator(".course-secondary")).toBeVisible();
    }

    // Heading and CTA point to catalog section
    await expect(page.locator(".course-hero h1")).toHaveText(collection.title);
    await expect(page.locator(".course-hero a.primary")).toHaveAttribute("href", "#catalog-section");
  }
});

test("homepage cards and global search display updated source-grounded descriptions", async ({ page }) => {
  await page.goto("/index.html");

  // Verify all 11 homepage cards show updated descriptions
  const tiles = page.locator(".collection-tile");
  await expect(tiles).toHaveCount(11);

  for (const collection of collections) {
    const tile = tiles.filter({ has: page.locator(`h3:text-is("${collection.title}")`) });
    await expect(tile).toBeVisible();
    await expect(tile.locator("p")).toHaveText(collection.description);
  }

  // Verify global search modal displays corresponding descriptions
  await page.fill("#home-search-input", "دستورکار");
  await page.waitForTimeout(250);
  const searchCards = page.locator(".search-course-card");
  const count = await searchCards.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const card = searchCards.nth(i);
    const title = (await card.locator("h4").textContent())?.trim();
    const course = collections.find((c) => c.title === title);
    if (course) {
      await expect(card.locator("p")).toHaveText(course.description);
    }
  }
});

test("lab-physics-3 renders exactly both heat and sound manuals", async ({ page }) => {
  await page.goto("/library.html?course=lab-physics-3");
  const resCards = page.locator(".resource");
  await expect(resCards).toHaveCount(2);
  await expect(resCards.nth(0)).toContainText("دستور کار بخش حرارت");
  await expect(resCards.nth(1)).toContainText("دستورکار بخش صوت");
});
