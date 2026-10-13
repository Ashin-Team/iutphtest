import { test, expect } from "@playwright/test";

test.describe("Motion Design & Accessibility Suite", () => {
  test("homepage: initial entrance animations run and leave all elements fully visible with zero console errors", async ({
    page,
  }) => {
    const consoleErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto("/");

    // Verify key hero elements exist and are visible
    const badge = page.locator(".hero-copy .badge");
    const h1 = page.locator(".hero h1");
    const desc = page.locator(".hero-copy p");
    const actions = page.locator(".hero-actions");
    const wave = page.locator(".wave-panel");

    await expect(badge).toBeVisible();
    await expect(h1).toBeVisible();
    await expect(desc).toBeVisible();
    await expect(actions).toBeVisible();
    await expect(wave).toBeVisible();

    // Verify opacity resolves to 1 (not stuck at 0)
    await expect(h1).toHaveCSS("opacity", "1");
    await expect(badge).toHaveCSS("opacity", "1");
    await expect(wave).toHaveCSS("opacity", "1");

    // Collection section is visible
    const collection = page.locator(".collection-tile");
    await expect(collection).toBeVisible();
    await expect(collection).toHaveCSS("opacity", "1");

    // Filter out expected standard Vite debug notices
    const realErrors = consoleErrors.filter(
      (err) => !err.includes("favicon.ico") && !err.includes("vite"),
    );
    expect(realErrors).toEqual([]);
  });

  test("reduced motion: prefers-reduced-motion disables animations and renders content immediately", async ({
    page,
  }) => {
    // Emulate prefers-reduced-motion: reduce
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const badge = page.locator(".hero-copy .badge");
    const h1 = page.locator(".hero h1");
    const wave = page.locator(".wave-panel");
    const tile = page.locator(".collection-tile");

    // In reduced motion, elements should be immediately visible and have opacity 1
    await expect(badge).toBeVisible();
    await expect(h1).toBeVisible();
    await expect(wave).toBeVisible();
    await expect(tile).toBeVisible();

    await expect(h1).toHaveCSS("opacity", "1");
    await expect(wave).toHaveCSS("opacity", "1");

    // Now check library page under reduced motion
    await page.goto("/library.html");
    const libraryH1 = page.locator(".library-intro h1");
    const controls = page.locator(".controls");
    const search = page.locator("#search");

    await expect(libraryH1).toBeVisible();
    await expect(libraryH1).toHaveCSS("opacity", "1");
    await expect(controls).toBeVisible();
    await expect(search).toBeVisible();
  });

  test("library: C6 persistent rerender safety — rapid search typing does NOT re-trigger card entrance animations", async ({
    page,
  }) => {
    await page.goto("/library.html");

    const catalog = page.locator("#catalog");
    await expect(catalog).toBeVisible();

    // Initially, cards load
    const initialReportRows = page.locator(".report-row");
    await expect(initialReportRows).toHaveCount(9);

    // Wait for the initial mount lifecycle (700ms) to settle
    await page.waitForTimeout(800);

    // #catalog should not have initial-mount class anymore
    await expect(catalog).not.toHaveClass(/initial-mount/);

    const searchInput = page.locator("#search");

    // Type character by character: 'ف' -> 'فر' -> 'فران' -> 'فرانک'
    await searchInput.type("ف", { delay: 50 });
    // Catalog should NOT have regained initial-mount class
    await expect(catalog).not.toHaveClass(/initial-mount/);

    await searchInput.type("ر", { delay: 50 });
    await expect(catalog).not.toHaveClass(/initial-mount/);

    await searchInput.type("ا", { delay: 50 });
    await expect(catalog).not.toHaveClass(/initial-mount/);

    await searchInput.type("نک", { delay: 50 });
    await expect(catalog).not.toHaveClass(/initial-mount/);

    // Filtered results are immediately visible without stuck opacity
    const filteredRows = page.locator(".report-row");
    await expect(filteredRows).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      await expect(filteredRows.nth(i)).toBeVisible();
      await expect(filteredRows.nth(i)).toHaveCSS("opacity", "1");
    }

    // Reset search
    await searchInput.fill("");
    await expect(page.locator(".report-row")).toHaveCount(9);
    await expect(catalog).not.toHaveClass(/initial-mount/);
  });

  test("library: category toggle updates results smoothly without replaying card entrance animations", async ({
    page,
  }) => {
    await page.goto("/library.html");
    await page.waitForTimeout(800);

    const catalog = page.locator("#catalog");
    const manualBtn = page.locator('[data-category="manual"]');
    const reportBtn = page.locator('[data-category="report"]');
    const allBtn = page.locator('[data-category="all"]');

    // Click 'manual'
    await manualBtn.click();
    await expect(manualBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".manual")).toHaveCount(1);
    await expect(page.locator(".report-row")).toHaveCount(0);
    await expect(catalog).not.toHaveClass(/initial-mount/);

    // Click 'report'
    await reportBtn.click();
    await expect(reportBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".manual")).toHaveCount(0);
    await expect(page.locator(".report-row")).toHaveCount(9);
    await expect(catalog).not.toHaveClass(/initial-mount/);

    // Click 'all'
    await allBtn.click();
    await expect(allBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".manual")).toHaveCount(1);
    await expect(page.locator(".report-row")).toHaveCount(9);
    await expect(catalog).not.toHaveClass(/initial-mount/);
  });

  test("library: empty state reveals gracefully and reset button restores state", async ({
    page,
  }) => {
    await page.goto("/library.html");
    const searchInput = page.locator("#search");

    await searchInput.fill("یک_متن_کاملا_ناموجود_xyz");
    const emptyState = page.locator(".empty");
    await expect(emptyState).toBeVisible();
    await expect(emptyState.locator("h2")).toHaveText("فایلی با این نام یافت نشد");

    const resetBtn = page.locator("#reset");
    await expect(resetBtn).toBeVisible();
    await resetBtn.click();

    await expect(page.locator(".report-row")).toHaveCount(9);
    await expect(searchInput).toHaveValue("");
  });

  test("keyboard accessibility: tab navigation can reach buttons and links", async ({
    page,
  }) => {
    await page.goto("/");
    // Tab through skip link and brand
    await page.keyboard.press("Tab");
    const skipLink = page.locator(".skip");
    await expect(skipLink).toBeFocused();

    await page.keyboard.press("Tab");
    const brand = page.locator(".site-header .brand");
    await expect(brand).toBeFocused();

    await page.keyboard.press("Tab");
    const homeNav = page.locator('.site-header nav a[href="./index.html"]');
    await expect(homeNav).toBeFocused();
  });

  test("interactive targets maintain >=44px touch targets", async ({
    page,
  }) => {
    await page.goto("/library.html");

    const categoryButtons = page.locator(".categories button");
    const count = await categoryButtons.count();
    for (let i = 0; i < count; i++) {
      const box = await categoryButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box.height).toBeGreaterThanOrEqual(44);
    }

    const downloadButtons = page.locator("button.download");
    const dlCount = await downloadButtons.count();
    for (let i = 0; i < Math.min(dlCount, 3); i++) {
      const box = await downloadButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });
});
