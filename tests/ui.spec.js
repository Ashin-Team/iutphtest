import { test, expect } from "@playwright/test";

test("archive artwork outage leaves reduced-motion navigation and search usable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/instrument-fragments.svg", route => route.abort());
  await page.goto("/");
  await expect(page.locator(".hero h1")).toHaveCSS("opacity", "1");
  await expect(page.locator(".wave-scene")).toHaveAttribute("data-motion", "paused");
  await page.locator(".collection-tile").click();
  await expect(page).toHaveURL(/library\.html$/);
  await page.getByRole("searchbox").fill("ميليكان");
  await expect(page.locator(".resource")).toHaveCount(1);
  await expect(page.locator(".resource h3")).toHaveText("آزمایش میلیکان");
  await expect(page.getByRole("searchbox")).toBeFocused();
});

for (const width of [320, 360, 375, 390, 768, 1024, 1440, 1920]) {
  for (const name of ["index", "library"]) {
    test(`${name}: RTL and layout at ${width}px`, async ({
      page,
    }, testInfo) => {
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
        await expect(page.locator(".resource")).toHaveCount(10);
        await expect(page.locator(".download:disabled")).toHaveCount(10);
        expect(await page.locator(".download").allTextContents()).toEqual(
          Array(10).fill("به‌زودی"),
        );
        await expect(page.locator(".manual")).not.toContainText("PDF");
        await expect(page.locator(".filename bdi")).toHaveText([
          "میلیکان.pdf",
          "فوتوالکتریک.pdf",
          "فرانک هرتز.pdf",
          "فرانک.pdf",
          "زیمن.pdf",
          "جسم سیاه.pdf",
          "تامسون.pdf",
          "آز نسبت بار به جرم الکترون1.pdf",
          "آز بالمر1.pdf",
        ]);
      } else {
        await expect(page.locator(".collection-tile")).toHaveCount(1);
        await expect(page.locator(".category-card")).toHaveCount(0);
        await expect(page.locator(".collection-tile")).toHaveAttribute(
          "href",
          "./library.html",
        );
        await expect(page.locator(".collection-total")).toHaveText("۱۰ منبع");
        await expect(page.locator(".collection-breakdown")).toHaveText(
          "۱ دستورکار · ۹ گزارشکار",
        );
        await expect(page.locator('.wave-scene[role="img"]')).toBeVisible();
        await expect(page.locator('.wave-scene')).toHaveAccessibleName(
          'طرح نمادین تداخل موج‌های فیروزه‌ای و بنفش',
        );
        if (width <= 700) {
          const headlineTop = await page
            .locator("h1")
            .evaluate((e) => e.getBoundingClientRect().top);
          const waveTop = await page
            .locator(".wave-panel")
            .evaluate((e) => e.getBoundingClientRect().top);
          const collectionTop = await page
            .locator(".collection")
            .evaluate((e) => e.getBoundingClientRect().top);
          const waveHeight = await page
            .locator(".wave-panel")
            .evaluate((e) => e.getBoundingClientRect().height);
          expect(headlineTop).toBeLessThan(waveTop);
          expect(waveHeight).toBeLessThanOrEqual(160);
          expect(collectionTop).toBeLessThan(640);
        }
      }
      for (const selector of [
        ".button",
        ".categories button",
        "header nav a",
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
    await expect(grid.locator(":scope > .collection-tile")).toHaveCount(1);
    const alignedRight = await page
      .locator(".collection-tile")
      .evaluate((tile) => {
        const card = tile.getBoundingClientRect();
        const parent = tile.parentElement.getBoundingClientRect();
        return Math.abs(card.right - parent.right) < 1;
      });
    expect(alignedRight).toBe(true);

    const positions = await grid.evaluate((element, total) => {
      const templateColumns = getComputedStyle(element).gridTemplateColumns;
      const columns = templateColumns.trim().split(/\s+/).length;
      const template = element.querySelector(".collection-tile");
      for (let i = 1; i < total; i++) {
        const tile = template.cloneNode(true);
        tile.setAttribute("data-test-only", "true");
        element.append(tile);
      }
      const leftEdges = [...element.querySelectorAll(".collection-tile")].map(
        (tile) => Math.round(tile.getBoundingClientRect().left),
      );
      element
        .querySelectorAll("[data-test-only]")
        .forEach((tile) => tile.remove());
      return { columns, visibleColumns: new Set(leftEdges).size };
    }, 8);
    expect(positions.columns).toBe(expectedColumns);
    expect(positions.visibleColumns).toBe(expectedColumns);
    await expect(grid.locator(":scope > .collection-tile")).toHaveCount(1);
  }
});

test("navigation, filters, Persian search, empty state and safe downloads", async ({
  page,
}, testInfo) => {
  await page.goto("/index.html");
  await page.locator(".collection-tile").click();
  await expect(page).toHaveURL(/library\.html$/);
  await page.locator("[data-category=report]").click();
  await expect(page.locator(".resource")).toHaveCount(9);
  await expect(page.locator("[data-category=report]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator("[data-category=manual]").click();
  await expect(page.locator(".resource")).toHaveCount(1);
  await page.locator("[data-category=all]").click();
  await page.getByRole("searchbox").fill("ميليكان");
  await expect(page.locator(".resource")).toHaveCount(1);
  await expect(page.locator(".resource h3")).toHaveText("آزمایش میلیکان");
  await page.getByRole("searchbox").fill("فرانک");
  await expect(page.locator(".resource")).toHaveCount(2);
  await page.getByRole("searchbox").fill("بدون نتیجه");
  await expect(page.locator(".empty")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("no-results.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "پاک کردن جست‌وجو" }).click();
  await expect(page.locator(".resource")).toHaveCount(10);
  await expect(page.locator(".download:disabled")).toHaveCount(10);
  await expect(page.locator(".download").first()).toHaveAccessibleName(
    "دانلود دستور کار فیزیک جدید؛ به‌زودی",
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
  await page.reload();
  await expect(page.locator(".resource")).toHaveCount(10);
});

test("premium archive uses light inline experiment vignettes without affecting resources", async ({page}) => {
  await page.goto("/library.html");
  await expect(page.locator(".resource")).toHaveCount(10);
  await expect(page.locator(".report-thumb")).toHaveCount(9);
  await expect(page.locator(".report-thumb use")).toHaveCount(9);
  await expect(page.locator("img")).toHaveCount(0);
  await page.locator("[data-category=manual]").click();
  await expect(page.locator(".report-thumb")).toHaveCount(0);
  await page.locator("[data-category=report]").click();
  await expect(page.locator(".report-thumb")).toHaveCount(9);
  await page.getByRole("searchbox").fill("ميليكان");
  await expect(page.locator(".report-thumb")).toHaveCount(1);
});

test("homepage remains an animated single-scene hero with compact collection navigation", async ({page}) => {
  await page.setViewportSize({width: 375, height: 844});
  await page.goto("/");
  await expect(page.locator(".wave-scene")).toHaveCount(1);
  await expect(page.locator(".collection-tile")).toHaveCount(1);
  const waveHeight = await page.locator(".wave-panel").evaluate(e => e.getBoundingClientRect().height);
  expect(waveHeight).toBeLessThanOrEqual(160);
  const columns = await page.locator(".collection-grid").evaluate(e => getComputedStyle(e).gridTemplateColumns.trim().split(/\\s+/).length);
  expect(columns).toBe(2);
});
