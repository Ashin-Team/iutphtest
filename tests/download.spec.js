import { test, expect } from "@playwright/test";
import http from "node:http";
import fs from "node:fs/promises";
import { loadConfig } from "../dist-server/server/config.js";
import { createAppServer } from "../dist-server/server/app.js";

const SAMPLE_TOKEN = "TestShareToken123";
const MOCK_PDF_BYTES = Buffer.from(
  "%PDF-1.5\n%Mock Physics Lab Report PDF\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n",
  "utf8",
);

function buildMockMultiStatusXml(token = SAMPLE_TOKEN) {
  return `<?xml version="1.0"?>
<d:multistatus xmlns:d="DAV:">
  <d:response>
    <d:href>/public.php/dav/files/${token}/</d:href>
    <d:propstat><d:prop><d:displayname>آز جدید</d:displayname><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%20%da%a9%d8%a7%d8%b1/</d:href>
    <d:propstat><d:prop><d:displayname>دستور کار</d:displayname><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%20%da%a9%d8%a7%d8%b1/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%20%da%a9%d8%a7%d8%b1%20%d8%a2%d8%b2%d9%85%d8%a7%db%8c%d8%b4%da%af%d8%a7%d9%87%20%d9%81%db%8c%d8%b2%db%8c%da%a9%20%d8%ac%d8%af%db%8c%d8%af.pdf</d:href>
    <d:propstat><d:prop><d:displayname>دستور کار آزمایشگاه فیزیک جدید.pdf</d:displayname><d:getcontentlength>${MOCK_PDF_BYTES.length}</d:getcontentlength><d:getcontenttype>application/pdf</d:getcontenttype><d:resourcetype/></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/</d:href>
    <d:propstat><d:prop><d:displayname>گزارشکار</d:displayname><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/%d9%85%db%8c%d9%84%db%8c%da%a9%d8%a7%d9%86.pdf</d:href>
    <d:propstat><d:prop><d:displayname>میلیکان.pdf</d:displayname><d:getcontentlength>${MOCK_PDF_BYTES.length}</d:getcontentlength><d:getcontenttype>application/pdf</d:getcontenttype><d:resourcetype/></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/%d9%81%d8%b1%d8%a7%d9%86%da%a9%20%d9%87%d8%b1%d8%aa%d8%b2.pdf</d:href>
    <d:propstat><d:prop><d:displayname>فرانک هرتز.pdf</d:displayname><d:getcontentlength>${MOCK_PDF_BYTES.length}</d:getcontentlength><d:getcontenttype>application/pdf</d:getcontenttype><d:resourcetype/></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/%d9%81%d8%b1%d8%a7%d9%86%da%a9.pdf</d:href>
    <d:propstat><d:prop><d:displayname>فرانک.pdf</d:displayname><d:getcontentlength>${MOCK_PDF_BYTES.length}</d:getcontentlength><d:getcontenttype>application/pdf</d:getcontenttype><d:resourcetype/></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
</d:multistatus>`;
}

test("browser download flow: verified buttons trigger native download via hidden iframe while keeping top-level page on /library.html and disabled buttons stay disabled", async ({
  browser,
}) => {
  let failHeadCheck = false;

  const mockWebDav = http.createServer((req, res) => {
    if (req.method === "PROPFIND") {
      res.writeHead(207, { "Content-Type": "application/xml; charset=utf-8" });
      res.end(buildMockMultiStatusXml(SAMPLE_TOKEN));
      return;
    }

    if (req.method === "HEAD" || req.method === "GET") {
      if (failHeadCheck) {
        res.writeHead(503, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<html><body>IUTBox Error Page</body></html>");
        return;
      }

      const headers = {
        "Content-Type": "application/pdf",
        "Content-Length": String(MOCK_PDF_BYTES.length),
        "Content-Disposition":
          "attachment; filename*=UTF-8''%D9%81%D8%B1%D8%A7%D9%86%DA%A9.pdf; filename=\"%D9%81%D8%B1%D8%A7%D9%86%DA%A9.pdf\"",
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy": "default-src 'none';",
      };
      res.writeHead(200, headers);
      if (req.method === "HEAD") {
        res.end();
      } else {
        res.end(MOCK_PDF_BYTES);
      }
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => mockWebDav.listen(0, "127.0.0.1", resolve));
  const davPort = mockWebDav.address().port;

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

  const { server, resolver } = createAppServer({ config });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const appOrigin = `http://127.0.0.1:${server.address().port}`;

  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  // Fulfill the browser's redirected GET to the mock WebDAV file in-memory via CDP
  // so host-level download managers (like IDM on Windows) do not intercept plain-HTTP localhost sockets
  await page.route(
    `http://127.0.0.1:${davPort}/public.php/dav/files/${SAMPLE_TOKEN}/**`,
    async (route) => {
      await route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Length": String(MOCK_PDF_BYTES.length),
          "Content-Disposition":
            "attachment; filename*=UTF-8''%D9%81%D8%B1%D8%A7%D9%86%DA%A9.pdf; filename=\"%D9%81%D8%B1%D8%A7%D9%86%DA%A9.pdf\"",
          "X-Frame-Options": "SAMEORIGIN",
          "Content-Security-Policy": "default-src 'none';",
        },
        body: MOCK_PDF_BYTES,
      });
    },
  );

  try {
    await page.goto(`${appOrigin}/library.html`);

    // 4 resources in mock XML (manual, report-1, report-3, report-4) should become enabled; 6 missing remain disabled
    await expect(page.locator("button.download:not(:disabled)")).toHaveCount(4);
    await expect(page.locator("button.download:disabled")).toHaveCount(6);
    await expect(
      page.locator('[data-id="report-4"] button.download'),
    ).toHaveText("دانلود");
    await expect(
      page.locator('[data-id="report-2"] button.download'),
    ).toHaveText("ناموجود");

    // Click enabled download button for report-4 (فرانک.pdf)
    const downloadPromise1 = page.waitForEvent("download");
    await page.locator('[data-id="report-4"] button.download').click();
    const download1 = await downloadPromise1;

    expect(download1.suggestedFilename()).toBe("فرانک.pdf");
    expect(download1.url()).toContain(
      `http://127.0.0.1:${davPort}/public.php/dav/files/${SAMPLE_TOKEN}/`,
    );
    const savedPath = await download1.path();
    const downloadedBytes = await fs.readFile(savedPath);
    expect(downloadedBytes.equals(MOCK_PDF_BYTES)).toBe(true);

    // Top-level URL stays on /library.html, no new visible tab opened
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);
    await expect(page.locator("#download-frame")).toHaveCount(1);
    await expect(page.locator("#download-frame")).toBeHidden();
    await expect(page.locator("#download-feedback")).toContainText(
      "دانلود «فرانک» آغاز شد.",
    );

    // Repeated click reuses the same hidden iframe without adding more iframes or tabs
    const downloadPromise2 = page.waitForEvent("download");
    await page.locator('[data-id="report-4"] button.download').click();
    const download2 = await downloadPromise2;
    expect(download2.suggestedFilename()).toBe("فرانک.pdf");
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);
    await expect(page.locator("#download-frame")).toHaveCount(1);

    // Simulate upstream failure when clicking download: user stays on /library.html and sees Persian error message
    failHeadCheck = true;
    resolver.clearCache();
    await page.locator('[data-id="report-1"] button.download').click();
    await expect(page.locator("#download-feedback")).toBeVisible();
    await expect(page.locator("#download-feedback")).toHaveAttribute(
      "data-tone",
      "error",
    );
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);

    // Filtering and search continue to work normally after an upstream error
    await page.getByRole("searchbox").fill("میلیکان");
    await expect(page.locator(".resource")).toHaveCount(1);

    // Security regression: navigating the hidden iframe to a maliciously crafted ID with </script>
    // must NEVER execute injected JS and must still report the Persian error to the parent page via postMessage
    await page.evaluate(() => {
      window.__xssMarker = false;
      const feedback = document.querySelector("#download-feedback");
      if (feedback) {
        feedback.textContent = "";
        feedback.hidden = true;
      }
      const frame = document.querySelector("#download-frame");
      const maliciousPayload =
        '</script><script>window.__xssMarker=true;if(window.parent){window.parent.__xssMarker=true;}</script>';
      frame.src = `/api/download/${encodeURIComponent(maliciousPayload)}?iframe=1&ts=${Date.now()}`;
    });

    await expect(page.locator("#download-feedback")).toBeVisible();
    await expect(page.locator("#download-feedback")).toHaveAttribute(
      "data-tone",
      "error",
    );
    await expect(page.locator("#download-feedback")).toContainText(
      "منبع درخواستی در فهرست کتابخانه وجود ندارد.",
    );
    expect(await page.evaluate(() => window.__xssMarker)).toBe(false);
    const frameMarker = await page
      .frame({ name: "download-frame" })
      ?.evaluate(() => Boolean(window.__xssMarker));
    expect(frameMarker).toBe(false);
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);
  } finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => mockWebDav.close(resolve));
  }
});

test("[LIVE IUTBox] smoke test: verifies real share metadata and performs hidden-iframe browser download of فرانک.pdf when live share URL is provided", async ({
  browser,
}) => {
  const liveShareUrl = process.env.IUTBOX_SHARE_URL?.trim() || "";
  test.skip(
    !liveShareUrl,
    "Set IUTBOX_SHARE_URL in environment to run the live IUTBox smoke test.",
  );

  const config = loadConfig({
    env: {
      NODE_ENV: "production",
      HOST: "127.0.0.1",
      PORT: "0",
      IUTBOX_SHARE_URL: liveShareUrl,
      IUTBOX_CACHE_TTL_SECONDS: "600",
    },
    ignoreDotEnv: true,
  });

  const { server } = createAppServer({ config });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const appOrigin = `http://127.0.0.1:${server.address().port}`;

  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  try {
    const resStatus = await fetch(`${appOrigin}/api/resources`);
    expect(resStatus.status).toBe(200);
    const resJson = await resStatus.json();
    expect(resJson.configured).toBe(true);
    expect(resJson.upstreamAvailable).toBe(true);
    expect(resJson.resources).toHaveLength(10);
    expect(resJson.resources.every((r) => r.available)).toBe(true);

    await page.goto(`${appOrigin}/library.html`);
    await expect(page.locator("button.download:not(:disabled)")).toHaveCount(
      10,
    );

    const downloadPromise = page.waitForEvent("download", { timeout: 25000 });
    await page.locator('[data-id="report-4"] button.download').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("فرانک.pdf");
    expect(download.url()).toContain("/public.php/dav/files/");
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);
  } finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
