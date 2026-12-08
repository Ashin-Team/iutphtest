import { test, expect } from "@playwright/test";
import http from "node:http";
import fs from "node:fs/promises";
import { loadConfig } from "../dist-server/server/config.js";
import { createAppServer } from "../dist-server/server/app.js";
import { resources } from "../dist-server/catalog.js";

const SAMPLE_TOKEN = "TestShareToken123";
const MOCK_BYTES = Buffer.from(
  "%PDF-1.5\n%Mock Physics Resource Bytes for Automated Test\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n",
  "utf8",
);

// Pick real curated resources from the 86-item catalog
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

test("browser download flow: verified buttons trigger native download via hidden iframe while keeping top-level page on /library.html and disabled buttons stay disabled @smoke", async ({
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
        "Content-Length": String(MOCK_BYTES.length),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(sampleFraunhoferPdf.filename)}; filename="${encodeURIComponent(sampleFraunhoferPdf.filename)}"`,
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy": "default-src 'none';",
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

  await page.route(
    `http://127.0.0.1:${davPort}/public.php/dav/files/${SAMPLE_TOKEN}/**`,
    async (route) => {
      await route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Length": String(MOCK_BYTES.length),
          "Content-Disposition": `attachment; filename="${encodeURIComponent(sampleFraunhoferPdf.filename)}"`,
          "X-Frame-Options": "SAMEORIGIN",
          "Content-Security-Policy": "default-src 'none';",
        },
        body: MOCK_BYTES,
      });
    },
  );

  try {
    await page.goto(`${appOrigin}/library.html`);

    // 4 resources in mock XML become enabled; remaining 82 published resources stay disabled
    await expect(page.locator("button.download:not(:disabled)")).toHaveCount(4);
    await expect(page.locator("button.download:disabled")).toHaveCount(82);

    await expect(
      page.locator(`[data-id="${sampleFraunhoferPdf.id}"] button.download`),
    ).toHaveText("دانلود");

    // Click enabled download button for Fraunhofer diffraction report
    const downloadPromise1 = page.waitForEvent("download");
    await page
      .locator(`[data-id="${sampleFraunhoferPdf.id}"] button.download`)
      .click();
    const download1 = await downloadPromise1;

    expect(download1.suggestedFilename()).toBe(sampleFraunhoferPdf.filename);
    expect(download1.url()).toContain(
      `http://127.0.0.1:${davPort}/public.php/dav/files/${SAMPLE_TOKEN}/`,
    );
    const savedPath = await download1.path();
    const downloadedBytes = await fs.readFile(savedPath);
    expect(downloadedBytes.equals(MOCK_BYTES)).toBe(true);

    // Top-level URL stays on /library.html, no new visible tab opened
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);
    await expect(page.locator("#download-frame")).toHaveCount(1);
    await expect(page.locator("#download-frame")).toBeHidden();
    await expect(page.locator("#download-feedback")).toContainText(
      `دانلود «${sampleFraunhoferPdf.title}» آغاز شد.`,
    );

    // Repeated click reuses the same hidden iframe without adding more iframes or tabs
    const downloadPromise2 = page.waitForEvent("download");
    await page
      .locator(`[data-id="${sampleFraunhoferPdf.id}"] button.download`)
      .click();
    const download2 = await downloadPromise2;
    expect(download2.suggestedFilename()).toBe(sampleFraunhoferPdf.filename);
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);
    await expect(page.locator("#download-frame")).toHaveCount(1);

    // Simulate upstream failure when clicking download: user stays on /library.html and sees Persian error message
    failHeadCheck = true;
    resolver.clearCache();
    await page
      .locator(`[data-id="${sampleOpticsManual.id}"] button.download`)
      .click();
    await expect(page.locator("#download-feedback")).toBeVisible();
    await expect(page.locator("#download-feedback")).toHaveAttribute(
      "data-tone",
      "error",
    );
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);

    // Filtering and search continue to work normally after an upstream error
    await page.getByRole("searchbox").fill("فرانهوفر");
    await expect(page.locator(".resource")).toHaveCount(1);

    // Security regression: navigating the hidden iframe to a maliciously crafted ID with </script>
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

test("browser download flow on Optics course page: verifies availability, enables verified files, triggers native download via hidden iframe on /library.html?course=lab-optics, handles upstream error and keeps URL stable", async ({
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
        "Content-Length": String(MOCK_BYTES.length),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(sampleFraunhoferPdf.filename)}; filename="${encodeURIComponent(sampleFraunhoferPdf.filename)}"`,
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy": "default-src 'none';",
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

  await page.route(
    `http://127.0.0.1:${davPort}/public.php/dav/files/${SAMPLE_TOKEN}/**`,
    async (route) => {
      await route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Length": String(MOCK_BYTES.length),
          "Content-Disposition": `attachment; filename="${encodeURIComponent(sampleFraunhoferPdf.filename)}"`,
          "X-Frame-Options": "SAMEORIGIN",
          "Content-Security-Policy": "default-src 'none';",
        },
        body: MOCK_BYTES,
      });
    },
  );

  try {
    await page.goto(`${appOrigin}/library.html?course=lab-optics`);

    // In Optics Laboratory (17 total files), 3 are in mock XML (Fraunhofer PDF, Optics Manual PDF, and Optics XLSX)
    // 3 become enabled; 14 remain disabled ("ناموجود")
    await expect(page.locator("button.download:not(:disabled)")).toHaveCount(3);
    await expect(page.locator("button.download:disabled")).toHaveCount(14);

    // Verify Fraunhofer download button text is "دانلود"
    const fraunhoferBtn = page.locator(`[data-id="${sampleFraunhoferPdf.id}"] button.download`);
    await expect(fraunhoferBtn).toHaveText("دانلود");

    // Click enabled button: triggers native browser download
    const downloadPromise1 = page.waitForEvent("download");
    await fraunhoferBtn.click();
    const download1 = await downloadPromise1;

    expect(download1.suggestedFilename()).toBe(sampleFraunhoferPdf.filename);
    const savedPath = await download1.path();
    const downloadedBytes = await fs.readFile(savedPath);
    expect(downloadedBytes.equals(MOCK_BYTES)).toBe(true);

    // URL remains unchanged on /library.html?course=lab-optics
    expect(page.url()).toBe(`${appOrigin}/library.html?course=lab-optics`);
    expect(context.pages()).toHaveLength(1);
    await expect(page.locator("#download-frame")).toHaveCount(1);
    await expect(page.locator("#download-frame")).toBeHidden();
    await expect(page.locator("#course-download-feedback")).toContainText(
      `دانلود «${sampleFraunhoferPdf.title}» آغاز شد.`,
    );

    // Repeated download reuses the hidden iframe
    const downloadPromise2 = page.waitForEvent("download");
    await fraunhoferBtn.click();
    const download2 = await downloadPromise2;
    expect(download2.suggestedFilename()).toBe(sampleFraunhoferPdf.filename);
    expect(page.url()).toBe(`${appOrigin}/library.html?course=lab-optics`);
    expect(context.pages()).toHaveLength(1);
    await expect(page.locator("#download-frame")).toHaveCount(1);

    // Upstream failure (503): displays Persian error feedback, keeps URL stable, retains button for retry
    failHeadCheck = true;
    resolver.clearCache();
    const manualBtn = page.locator(`[data-id="${sampleOpticsManual.id}"] button.download`);
    await manualBtn.click();

    await expect(page.locator("#course-download-feedback")).toBeVisible();
    await expect(page.locator("#course-download-feedback")).toHaveAttribute(
      "data-tone",
      "error",
    );
    expect(page.url()).toBe(`${appOrigin}/library.html?course=lab-optics`);
    expect(context.pages()).toHaveLength(1);

    // Search and filter inside optics course still work properly after error
    await page.locator("#course-local-search").fill("فرانهوفر");
    await expect(page.locator(".resource")).toHaveCount(1);
  } finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => mockWebDav.close(resolve));
  }
});

test("[LIVE IUTBox] smoke test: verifies real share metadata and performs hidden-iframe browser download of verified resource when live share URL is provided", async ({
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
    expect(resJson.resources).toHaveLength(86);
    expect(resJson.resources.every((r) => r.available)).toBe(true);
    for (const revId of [
      "file_5fd7bdf50974ef05",
      "file_e78a653ba0514344",
      "file_38095ec86e0c5941",
      "file_d2ec0ea777f1164d",
    ]) {
      expect(resJson.resources.some((r) => r.id === revId)).toBe(false);
      const revCheck = await fetch(`${appOrigin}/api/download/${revId}`);
      expect(revCheck.status).toBe(404);
    }

    await page.goto(`${appOrigin}/library.html`);
    await expect(page.locator("button.download:not(:disabled)")).toHaveCount(
      86,
    );

    const targetResource = sampleFraunhoferPdf;
    const downloadPromise = page.waitForEvent("download", { timeout: 25000 });
    await page
      .locator(`[data-id="${targetResource.id}"] button.download`)
      .click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe(targetResource.filename);
    expect(download.url()).toContain("/public.php/dav/files/");
    expect(page.url()).toBe(`${appOrigin}/library.html`);
    expect(context.pages()).toHaveLength(1);
  } finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
