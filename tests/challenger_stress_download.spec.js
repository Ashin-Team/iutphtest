import { test, expect } from "@playwright/test";
import http from "node:http";
import fs from "node:fs/promises";
import { loadConfig } from "../dist-server/server/config.js";
import { createAppServer } from "../dist-server/server/app.js";
import { resources } from "../dist-server/catalog.js";

const SAMPLE_TOKEN = "StressTestShareToken777";
const MOCK_BYTES = Buffer.from("%PDF-1.5\n%Mock Optics Data\n%%EOF\n", "utf8");

// Pick representative resources
const sampleOpticsManual = resources.find(
  (r) => r.filename === "دستور_کار_ازمایشگاه_اپتیک_مخصوص_دانشجو_مهر_401.pdf",
);
const sampleFraunhoferPdf = resources.find(
  (r) => r.filename === "پراش فرانهوفر.pdf",
);
const sampleXlsx = resources.find((r) => r.extension === ".xlsx");
const sampleDocx = resources.find((r) => r.extension === ".docx");

function buildMockMultiStatusXml(token = SAMPLE_TOKEN) {
  const activeResources = [
    sampleOpticsManual,
    sampleFraunhoferPdf,
    sampleXlsx,
    sampleDocx,
  ].filter(Boolean);

  const responses = activeResources
    .map(
      (r) => `
  <d:response>
    <d:href>/public.php/dav/files/${token}/${r.relativePath.split("/").map(encodeURIComponent).join("/")}</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>${r.filename}</d:displayname>
        <d:getcontentlength>${MOCK_BYTES.length}</d:getcontentlength>
        <d:getcontenttype>${r.mimeType}</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>`,
    )
    .join("");

  return `<?xml version="1.0" encoding="utf-8" ?>
<d:multistatus xmlns:d="DAV:">
  <d:response>
    <d:href>/public.php/dav/files/${token}/</d:href>
    <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  ${responses}
</d:multistatus>`;
}

test.describe("Milestone M1 Challenger Stress Suite", () => {
  let mockWebDav;
  let davPort;
  let server;
  let appOrigin;
  let resolver;

  test.beforeEach(async () => {
    mockWebDav = http.createServer((req, res) => {
      if (req.method === "PROPFIND") {
        res.writeHead(207, { "Content-Type": "application/xml; charset=utf-8" });
        res.end(buildMockMultiStatusXml(SAMPLE_TOKEN));
        return;
      }
      if (req.method === "HEAD" || req.method === "GET") {
        const headers = {
          "Content-Type": "application/pdf",
          "Content-Length": String(MOCK_BYTES.length),
          "Content-Disposition": `attachment; filename="${encodeURIComponent(sampleFraunhoferPdf.filename)}"`,
          "X-Frame-Options": "SAMEORIGIN",
        };
        res.writeHead(200, headers);
        if (req.method === "HEAD") {
          res.end();
        } else {
          res.end(MOCK_BYTES);
        }
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise((resolve) => mockWebDav.listen(0, "127.0.0.1", resolve));
    davPort = mockWebDav.address().port;

    const config = loadConfig({
      env: {
        NODE_ENV: "production",
        HOST: "127.0.0.1",
        PORT: "0",
        IUTBOX_SHARE_URL: `http://127.0.0.1:${davPort}/index.php/s/${SAMPLE_TOKEN}`,
        IUTBOX_CACHE_TTL_SECONDS: "600",
      },
      ignoreDotEnv: true,
      allowInsecureTestHttp: true,
    });

    const app = createAppServer({ config });
    server = app.server;
    resolver = app.resolver;
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    appOrigin = `http://127.0.0.1:${server.address().port}`;
  });

  test.afterEach(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mockWebDav) await new Promise((resolve) => mockWebDav.close(resolve));
  });

  test("Stress Matrix 1: Status codes (404 missing, 409 ambiguous, 422 invalid_mime) permanently disable button as ناموجود with Persian messages", async ({
    browser,
  }) => {
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();

    try {
      await page.goto(`${appOrigin}/library.html?course=lab-optics`);

      const testCases = [
        {
          target: sampleFraunhoferPdf,
          status: 404,
          body: {
            ok: false,
            available: false,
            status: "missing",
            message: "منبع درخواستی در مخزن یافت نشد.",
          },
        },
        {
          target: sampleOpticsManual,
          status: 409,
          body: {
            ok: false,
            available: false,
            status: "ambiguous",
            message: "چندین فایل منطبق در شاخه یافت شد.",
          },
        },
        {
          target: sampleXlsx,
          status: 422,
          body: {
            ok: false,
            available: false,
            status: "invalid_mime",
            message: "قالب فایل درخواستی معتبر نیست.",
          },
        },
      ];

      for (const tc of testCases) {
        // Mock specific check response
        await page.route(
          `**/api/download/${encodeURIComponent(tc.target.id)}/check`,
          async (route) => {
            await route.fulfill({
              status: tc.status,
              contentType: "application/json",
              body: JSON.stringify(tc.body),
            });
          },
        );

        const btn = page.locator(`[data-id="${tc.target.id}"] button.download`);
        await expect(btn).toBeVisible();
        await expect(btn).not.toBeDisabled();
        await expect(btn).toHaveText("دانلود");

        // Click to trigger download check
        await btn.click();

        // Must show feedback with the authoritative Persian error
        const feedback = page.locator("#course-download-feedback");
        await expect(feedback).toBeVisible();
        await expect(feedback).toHaveAttribute("data-tone", "error");
        await expect(feedback).toContainText(tc.body.message);

        // Button must become permanently disabled and text must be ناموجود
        await expect(btn).toBeDisabled();
        await expect(btn).toHaveText("ناموجود");
        await expect(btn).toHaveAttribute("title", tc.body.message);

        // Verify that clicking disabled button has no effect (disabled buttons don't fire click)
        let routeHitAgain = false;
        await page.route(
          `**/api/download/${encodeURIComponent(tc.target.id)}/check`,
          async (route) => {
            routeHitAgain = true;
            await route.fulfill({ status: 200, json: { ok: true, available: true } });
          },
        );
        await btn.click({ force: true }).catch(() => {});
        expect(routeHitAgain).toBe(false);
        await expect(btn).toBeDisabled();
        await expect(btn).toHaveText("ناموجود");
      }
    } finally {
      await context.close();
    }
  });

  test("Stress Matrix 2: Transient errors (503 upstream_error & network timeout) keep button enabled as دانلود and allow immediate retry", async ({
    browser,
  }) => {
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();

    try {
      await page.goto(`${appOrigin}/library.html?course=lab-optics`);
      const btn = page.locator(`[data-id="${sampleFraunhoferPdf.id}"] button.download`);
      await expect(btn).toHaveText("دانلود");

      // 1. Simulate 503 upstream_error
      let callCount = 0;
      await page.route(
        `**/api/download/${encodeURIComponent(sampleFraunhoferPdf.id)}/check`,
        async (route) => {
          callCount++;
          if (callCount === 1) {
            await route.fulfill({
              status: 503,
              contentType: "application/json",
              body: JSON.stringify({
                ok: false,
                available: false,
                status: "upstream_error",
                message: "ارتباط با سرور مخزن فایل برقرار نشد.",
              }),
            });
          } else {
            await route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify({
                ok: true,
                available: true,
                status: "ready",
                message: "دانلود آغاز شد.",
                downloadPath: `/api/download/${encodeURIComponent(sampleFraunhoferPdf.id)}`,
              }),
            });
          }
        },
      );

      // Trigger first click: 503 upstream_error
      await btn.click();
      const feedback = page.locator("#course-download-feedback");
      await expect(feedback).toBeVisible();
      await expect(feedback).toHaveAttribute("data-tone", "error");
      await expect(feedback).toContainText("ارتباط با سرور مخزن فایل برقرار نشد.");

      // Button must REMAIN enabled and text must be دانلود (allowing retry)
      await expect(btn).not.toBeDisabled();
      await expect(btn).toHaveText("دانلود");

      // Trigger second click (retry): 200 OK -> triggers hidden iframe download
      await btn.click();
      await expect(feedback).toHaveAttribute("data-tone", "info");
      await expect(feedback).toContainText("دانلود آغاز شد.");
      await expect(btn).not.toBeDisabled();
      await expect(btn).toHaveText("دانلود");

      // 2. Simulate Network Failure (abort)
      let netCallCount = 0;
      await page.route(
        `**/api/download/${encodeURIComponent(sampleOpticsManual.id)}/check`,
        async (route) => {
          netCallCount++;
          if (netCallCount === 1) {
            await route.abort("failed");
          } else {
            await route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify({
                ok: true,
                available: true,
                status: "ready",
                message: "دانلود دستور کار آغاز شد.",
                downloadPath: `/api/download/${encodeURIComponent(sampleOpticsManual.id)}`,
              }),
            });
          }
        },
      );

      const manualBtn = page.locator(`[data-id="${sampleOpticsManual.id}"] button.download`);
      await manualBtn.click();
      await expect(feedback).toBeVisible();
      await expect(feedback).toHaveAttribute("data-tone", "error");
      await expect(feedback).toContainText("خطا در برقراری ارتباط با سرور کتابخانه");

      // Button must REMAIN enabled and text must be دانلود
      await expect(manualBtn).not.toBeDisabled();
      await expect(manualBtn).toHaveText("دانلود");

      // Retry network failure
      await manualBtn.click();
      await expect(feedback).toHaveAttribute("data-tone", "info");
      await expect(feedback).toContainText("دانلود دستور کار آغاز شد.");
    } finally {
      await context.close();
    }
  });

  test("Stress Matrix 3: Single active in-flight check gate blocks concurrent checks across resources", async ({
    browser,
  }) => {
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();

    try {
      await page.goto(`${appOrigin}/library.html?course=lab-optics`);

      let releaseGate;
      const gate = new Promise((resolve) => {
        releaseGate = resolve;
      });

      let check1Count = 0;
      let check2Count = 0;

      await page.route(
        `**/api/download/${encodeURIComponent(sampleFraunhoferPdf.id)}/check`,
        async (route) => {
          check1Count++;
          await gate;
          await route.fulfill({
            status: 200,
            json: {
              ok: true,
              available: true,
              downloadPath: `/api/download/${encodeURIComponent(sampleFraunhoferPdf.id)}`,
            },
          });
        },
      );

      await page.route(
        `**/api/download/${encodeURIComponent(sampleOpticsManual.id)}/check`,
        async (route) => {
          check2Count++;
          await route.fulfill({
            status: 200,
            json: {
              ok: true,
              available: true,
              downloadPath: `/api/download/${encodeURIComponent(sampleOpticsManual.id)}`,
            },
          });
        },
      );

      const btn1 = page.locator(`[data-id="${sampleFraunhoferPdf.id}"] button.download`);
      const btn2 = page.locator(`[data-id="${sampleOpticsManual.id}"] button.download`);

      // Click resource 1
      await btn1.click();
      await expect(btn1).toHaveClass(/checking/);
      await expect(btn1).toHaveAttribute("aria-busy", "true");
      await expect(btn1).toBeDisabled();

      // Attempt rapid second click on resource 1
      await btn1.click({ force: true }).catch(() => {});

      // Attempt clicking resource 2 while resource 1 check is in-flight
      await btn2.click();

      // Check counts: resource 2 must NOT have initiated a check!
      expect(check1Count).toBe(1);
      expect(check2Count).toBe(0);
      await expect(btn2).not.toHaveClass(/checking/);

      // Release the in-flight check
      releaseGate();

      // Once finished, btn1 returns to normal
      await expect(btn1).not.toHaveClass(/checking/);
      await expect(btn1).not.toBeDisabled();
      await expect(btn1).toHaveText("دانلود");

      // Now clicking btn2 works cleanly
      await btn2.click();
      expect(check2Count).toBe(1);
    } finally {
      await context.close();
    }
  });

  test("Stress Matrix 4: Surgical DOM updates preserve search text, active category filter, and scroll position on course page", async ({
    browser,
  }) => {
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();

    try {
      await page.goto(`${appOrigin}/library.html?course=lab-optics`);

      // 1. User sets search query
      const searchBox = page.locator("#course-local-search");
      await searchBox.fill("فرانهوفر");
      await expect(page.locator(".resource")).toHaveCount(1);
      expect(await searchBox.inputValue()).toBe("فرانهوفر");

      // 2. User scrolls page down
      await page.evaluate(() => window.scrollTo(0, 300));
      const scrollBefore = await page.evaluate(() => window.scrollY);
      expect(scrollBefore).toBeGreaterThanOrEqual(150);

      // 3. Mark the catalog container and existing resource rows AFTER search filter is applied
      await page.evaluate(() => {
        const container = document.querySelector("#course-catalog-items");
        if (container) container.__challengerContainerMarker = 9999;
        document.querySelectorAll(".resource").forEach((row, idx) => {
          row.__challengerRowMarker = 1000 + idx;
        });
      });

      // Configure mock check with delay
      let releaseGate;
      const gate = new Promise((resolve) => {
        releaseGate = resolve;
      });
      await page.route(
        `**/api/download/${encodeURIComponent(sampleFraunhoferPdf.id)}/check`,
        async (route) => {
          await gate;
          await route.fulfill({
            status: 200,
            json: {
              ok: true,
              available: true,
              downloadPath: `/api/download/${encodeURIComponent(sampleFraunhoferPdf.id)}`,
            },
          });
        },
      );

      const btn = page.locator(`[data-id="${sampleFraunhoferPdf.id}"] button.download`);
      await btn.click();

      // During checking:
      await expect(btn).toHaveClass(/checking/);
      expect(await searchBox.inputValue()).toBe("فرانهوفر");
      expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

      // Release check response
      releaseGate();
      await expect(btn).not.toHaveClass(/checking/);

      // After download check completed:
      // A. Search input must still be exactly "فرانهوفر"
      expect(await searchBox.inputValue()).toBe("فرانهوفر");

      // B. Scroll position must be preserved
      expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

      // C. DOM nodes must be 100% the same object references (Surgical update, NO re-render of catalog)
      const markersPreserved = await page.evaluate(() => {
        const container = document.querySelector("#course-catalog-items");
        const containerOk = container && container.__challengerContainerMarker === 9999;
        const rows = document.querySelectorAll(".resource");
        let rowsOk = rows.length > 0;
        rows.forEach((row) => {
          if (row.__challengerRowMarker === undefined) rowsOk = false;
        });
        return { containerOk, rowsOk };
      });

      expect(markersPreserved.containerOk).toBe(true);
      expect(markersPreserved.rowsOk).toBe(true);
    } finally {
      await context.close();
    }
  });

  test("Stress Matrix 5: Compatibility route /library.html handles full error matrix surgically", async ({
    browser,
  }) => {
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();

    try {
      await page.goto(`${appOrigin}/library.html`);

      // 1. User applies search query
      const searchBox = page.getByRole("searchbox");
      await searchBox.fill("فرانهوفر");
      await expect(page.locator(".resource")).toHaveCount(1);
      expect(await searchBox.inputValue()).toBe("فرانهوفر");

      // 2. User scrolls down
      await page.evaluate(() => window.scrollTo(0, 250));
      const scrollBefore = await page.evaluate(() => window.scrollY);

      // 3. Mark DOM nodes AFTER user applied search query
      await page.evaluate(() => {
        const catalog = document.querySelector("#catalog");
        if (catalog) catalog.__challengerCatalogMarker = 8888;
        document.querySelectorAll(".resource").forEach((row, idx) => {
          row.__challengerRowMarker = 5000 + idx;
        });
      });

      // 404 test on compatibility page
      await page.route(
        `**/api/download/${encodeURIComponent(sampleFraunhoferPdf.id)}/check`,
        async (route) => {
          await route.fulfill({
            status: 404,
            json: {
              ok: false,
              available: false,
              status: "missing",
              message: "منبع درخواستی در فهرست کتابخانه وجود ندارد.",
            },
          });
        },
      );

      const btn = page.locator(`[data-id="${sampleFraunhoferPdf.id}"] button.download`);
      await btn.click();

      // Button becomes permanently disabled with ناموجود
      await expect(btn).toBeDisabled();
      await expect(btn).toHaveText("ناموجود");

      // Feedback shows authoritative error
      const feedback = page.locator("#download-feedback");
      await expect(feedback).toBeVisible();
      await expect(feedback).toHaveAttribute("data-tone", "error");
      await expect(feedback).toContainText("منبع درخواستی در فهرست کتابخانه وجود ندارد.");

      // Search input preserved
      expect(await searchBox.inputValue()).toBe("فرانهوفر");

      // Scroll position preserved
      expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

      // DOM markers preserved (no re-render of catalog or resource row)
      const markersPreserved = await page.evaluate(() => {
        const catalog = document.querySelector("#catalog");
        const catalogOk = catalog && catalog.__challengerCatalogMarker === 8888;
        const rows = document.querySelectorAll(".resource");
        let rowsOk = rows.length > 0;
        rows.forEach((row) => {
          if (row.__challengerRowMarker === undefined) rowsOk = false;
        });
        return { catalogOk, rowsOk };
      });

      expect(markersPreserved.catalogOk).toBe(true);
      expect(markersPreserved.rowsOk).toBe(true);
    } finally {
      await context.close();
    }
  });

  test("Stress Matrix 6: Unconfigured resources display به‌زودی and remain disabled", async ({
    browser,
  }) => {
    // Start a server with unconfigured share URL
    const unconfigConfig = loadConfig({
      env: {
        NODE_ENV: "production",
        HOST: "127.0.0.1",
        PORT: "0",
        IUTBOX_SHARE_URL: "",
      },
      ignoreDotEnv: true,
      allowInsecureTestHttp: true,
    });
    const unconfigApp = createAppServer({ config: unconfigConfig });
    await new Promise((resolve) => unconfigApp.server.listen(0, "127.0.0.1", resolve));
    const unconfigOrigin = `http://127.0.0.1:${unconfigApp.server.address().port}`;

    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      await page.goto(`${unconfigOrigin}/library.html?course=lab-optics`);
      const buttons = page.locator("button.download");
      const count = await buttons.count();
      expect(count).toBeGreaterThan(0);

      // All buttons must be disabled with text "به‌زودی"
      for (let i = 0; i < count; i++) {
        const btn = buttons.nth(i);
        await expect(btn).toBeDisabled();
        await expect(btn).toHaveText("به‌زودی");
      }
    } finally {
      await context.close();
      await new Promise((resolve) => unconfigApp.server.close(resolve));
    }
  });
});
