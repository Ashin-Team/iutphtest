import { test, expect } from "@playwright/test";
import http from "node:http";
import {
  loadConfig,
  parseDotEnvContent,
  validateShareUrl,
} from "../dist-server/server/config.js";
import {
  discoverShareResources,
  isAllowedMimeType,
  matchCuratedResources,
  parseMultiStatusXml,
  validateWebDavHref,
} from "../dist-server/server/webdav.js";
import {
  createAppServer,
  serializeJsonForHtmlScript,
} from "../dist-server/server/app.js";
import { resources, CATEGORY_LABELS } from "../dist-server/catalog.js";
import { collections } from "../dist-server/collections.js";

const SAMPLE_TOKEN = "TestShareToken123";

test("config validation enforces HTTPS, valid Nextcloud share format, and rejects unsafe URLs @smoke", async () => {
  const parsedEnv = parseDotEnvContent(`
    # Comment line
    HOST=127.0.0.1
    PORT=3001
    IUTBOX_SHARE_URL="https://iutbox.iut.ac.ir/index.php/s/${SAMPLE_TOKEN}"
  `);
  expect(parsedEnv.HOST).toBe("127.0.0.1");
  expect(parsedEnv.PORT).toBe("3001");
  expect(parsedEnv.IUTBOX_SHARE_URL).toBe(
    `https://iutbox.iut.ac.ir/index.php/s/${SAMPLE_TOKEN}`,
  );

  const valid = loadConfig({
    env: parsedEnv,
    ignoreDotEnv: true,
  });
  expect(valid.configured).toBe(true);
  expect(valid.share?.shareOrigin).toBe("https://iutbox.iut.ac.ir");
  expect(valid.share?.shareToken).toBe(SAMPLE_TOKEN);
  expect(valid.share?.davRootUrl).toBe(
    `https://iutbox.iut.ac.ir/public.php/dav/files/${SAMPLE_TOKEN}/`,
  );

  const insecure = validateShareUrl(
    `http://iutbox.iut.ac.ir/index.php/s/${SAMPLE_TOKEN}`,
    { cacheTtlSeconds: 600, requestTimeoutMs: 5000, allowInsecureTestHttp: false },
  );
  expect(insecure.ok).toBe(false);

  const withCreds = validateShareUrl(
    `https://user:secret@iutbox.iut.ac.ir/index.php/s/${SAMPLE_TOKEN}`,
    { cacheTtlSeconds: 600, requestTimeoutMs: 5000 },
  );
  expect(withCreds.ok).toBe(false);

  const badPath = validateShareUrl(
    "https://iutbox.iut.ac.ir/public.php/dav/files/anything",
    { cacheTtlSeconds: 600, requestTimeoutMs: 5000 },
  );
  expect(badPath.ok).toBe(false);
});

test("curated catalog data model strictly verifies all 86 files, 11 courses, byte sum, formats, and absence of legacy items @smoke", async () => {
  // 1. Exact counts
  expect(resources).toHaveLength(86);
  expect(collections).toHaveLength(11);

  // 2. Course-by-course counts matching Section 04:
  // آز اپتیک: 17, آز پایه ۱: 11, آز پایه ۲: 10, آز پایه ۳: 2, آز تکمیلی: 7, آز جامد: 15,
  // آز جدید: 1, آز شیمی: 14, آز هسته‌ای: 1, فیزیک جدید: 7, فیزیک پایه ۳: 1
  const expectedCourseCounts = {
    "lab-optics": 17,
    "lab-physics-1": 11,
    "lab-physics-2": 10,
    "lab-physics-3": 2,
    "lab-advanced-physics": 7,
    "lab-solid-state": 15,
    "lab-modern-physics": 1,
    "lab-chemistry": 14,
    "lab-nuclear-physics": 1,
    "modern-physics": 7,
    "physics-3": 1,
  };

  for (const [courseId, expectedCount] of Object.entries(expectedCourseCounts)) {
    const course = collections.find((c) => c.id === courseId);
    expect(course, `Course ${courseId} must exist`).toBeDefined();
    const courseFiles = resources.filter((r) => r.courseId === courseId);
    expect(courseFiles, `Course ${courseId} file count`).toHaveLength(expectedCount);
    expect(course?.resourceIds, `Course ${courseId} resourceIds length`).toHaveLength(expectedCount);
  }

  // 3. Exactly 86 unique IDs and 86 unique exact relative paths
  const idSet = new Set(resources.map((r) => r.id));
  expect(idSet.size).toBe(86);

  const pathSet = new Set(resources.map((r) => r.relativePath));
  expect(pathSet.size).toBe(86);

  // 4. Exact byte sum: 486,978,155
  const totalBytes = resources.reduce((sum, r) => sum + r.sizeBytes, 0);
  expect(totalBytes).toBe(486978155);

  // 5. File format distribution: exactly 83 PDF, 1 DOCX, 1 XLSX, 1 JPG
  const pdfs = resources.filter((r) => r.extension === ".pdf");
  const docx = resources.filter((r) => r.extension === ".docx");
  const xlsx = resources.filter((r) => r.extension === ".xlsx");
  const jpg = resources.filter((r) => r.extension === ".jpg" || r.extension === ".jpeg");

  expect(pdfs).toHaveLength(83);
  expect(docx).toHaveLength(1);
  expect(xlsx).toHaveLength(1);
  expect(jpg).toHaveLength(1);

  expect(docx[0].filename).toBe("گزارشکار پراش اشعه ایکس.docx");
  expect(docx[0].mimeType).toBe(
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  );

  expect(xlsx[0].filename).toBe("Book1-مالوس.xlsx");
  expect(xlsx[0].mimeType).toBe(
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );

  expect(jpg[0].filename).toBe("Screenshot_20260201_232100_Chrome.jpg");
  expect(jpg[0].mimeType).toBe("image/jpeg");

  // 6. Absolute absence of the 9 obsolete legacy report filenames and obsolete IDs
  const legacyReportNames = [
    "میلیکان.pdf",
    "فوتوالکتریک.pdf",
    "فرانک هرتز.pdf",
    "فرانک.pdf",
    "زیمن.pdf",
    "جسم سیاه.pdf",
    "تامسون.pdf",
    "آز نسبت بار به جرم الکترون1.pdf",
    "آز بالمر1.pdf",
  ];

  for (const legacy of legacyReportNames) {
    const found = resources.find((r) => r.filename === legacy);
    expect(found, `Obsolete file ${legacy} must NOT exist in new catalog`).toBeUndefined();
  }

  for (let i = 1; i <= 9; i++) {
    const legacyId = `report-${i}`;
    const found = resources.find((r) => r.id === legacyId);
    expect(found, `Legacy ID ${legacyId} must NOT exist in new catalog`).toBeUndefined();
  }

  // 7. Preservation of Persian ZWNJ, double spaces, and punctuation in filenames
  const doubleSpaceFile = resources.find(
    (r) => r.filename === "آز تداخل سنج  مایکلسون2.pdf",
  );
  expect(doubleSpaceFile).toBeDefined();

  const zwnjFile = resources.find(
    (r) => r.filename === "دستورکار-آزمایشگاه-فیزیک-هسته_ای.pdf",
  );
  expect(zwnjFile).toBeDefined();

  const parenFile = resources.find(
    (r) => r.filename === "آزمایشگاه عمومی یک ( مهر 1403 (.pdf",
  );
  expect(parenFile).toBeDefined();

  // 8. Categories taxonomy verification and publication review status
  const published = resources.filter((r) => r.published);
  const requiresReview = resources.filter((r) => r.requiresReview);
  expect(published).toHaveLength(86);
  expect(requiresReview).toHaveLength(4);

  for (const r of resources) {
    expect(CATEGORY_LABELS[r.category]).toBeDefined();
    expect(r.sizeBytes).toBeGreaterThan(0);
    expect(r.published).toBe(true);
  }
});

test("WebDAV Multi-Status parser and matcher handle nested 4-level paths, non-PDF types, and reject malicious paths @smoke", async () => {
  const share = validateShareUrl(
    `https://iutbox.iut.ac.ir/index.php/s/${SAMPLE_TOKEN}`,
    { cacheTtlSeconds: 600, requestTimeoutMs: 5000 },
  ).value;

  expect(isAllowedMimeType(".pdf", "application/pdf")).toBe(true);
  expect(isAllowedMimeType(".pdf", "application/pdf; charset=utf-8")).toBe(true);
  expect(isAllowedMimeType(".pdf", "text/html")).toBe(false);
  expect(isAllowedMimeType(".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe(true);
  expect(isAllowedMimeType(".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).toBe(true);
  expect(isAllowedMimeType(".jpg", "image/jpeg")).toBe(true);
  expect(isAllowedMimeType(".exe", "application/octet-stream")).toBe(false);

  // Build a multi-status XML representing a slice of the real 4-level tree
  const sampleOpticsRel =
    "آزمایشگاه‌ها/آز اپتیک/دستورکار/دستور_کار_ازمایشگاه_اپتیک_مخصوص_دانشجو_مهر_401.pdf";
  const sampleXlsxRel =
    "آزمایشگاه‌ها/آز اپتیک/گزارشکار/گزارشکار تایپ شده دوران مجازی/Book1-مالوس.xlsx";
  const sampleDocxRel =
    "آزمایشگاه‌ها/آز جامد/گزارشکار/گزارشکار پراش اشعه ایکس.docx";

  const xml = `<?xml version="1.0" encoding="utf-8" ?>
<d:multistatus xmlns:d="DAV:">
  <d:response>
    <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/</d:href>
    <d:propstat>
      <d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/${sampleOpticsRel.split("/").map(encodeURIComponent).join("/")}</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>دستور_کار_ازمایشگاه_اپتیک_مخصوص_دانشجو_مهر_401.pdf</d:displayname>
        <d:getcontentlength>3607366</d:getcontentlength>
        <d:getcontenttype>application/pdf</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/${sampleXlsxRel.split("/").map(encodeURIComponent).join("/")}</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>Book1-مالوس.xlsx</d:displayname>
        <d:getcontentlength>15915</d:getcontentlength>
        <d:getcontenttype>application/vnd.openxmlformats-officedocument.spreadsheetml.sheet</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/${sampleDocxRel.split("/").map(encodeURIComponent).join("/")}</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>گزارشکار پراش اشعه ایکس.docx</d:displayname>
        <d:getcontentlength>83871</d:getcontentlength>
        <d:getcontenttype>application/vnd.openxmlformats-officedocument.wordprocessingml.document</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <!-- 87th extra unapproved file on WebDAV: must never be auto-published -->
  <d:response>
    <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/extra-unapproved-file.pdf</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>extra-unapproved-file.pdf</d:displayname>
        <d:getcontentlength>999999</d:getcontentlength>
        <d:getcontenttype>application/pdf</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
</d:multistatus>`;

  const rawEntries = parseMultiStatusXml(xml);

  // Security checks: malicious cross-origin and path traversal hrefs
  expect(
    validateWebDavHref(
      "https://attacker.example.com/public.php/dav/files/TestShareToken123/file.pdf",
      share,
    ).ok,
  ).toBe(false);
  expect(
    validateWebDavHref(
      `/public.php/dav/files/${SAMPLE_TOKEN}/../../etc/passwd`,
      share,
    ).ok,
  ).toBe(false);

  const matched = matchCuratedResources(rawEntries, share);

  // Still strictly 86 curated resources, extra unapproved file is rejected from catalog
  expect(matched.resources).toHaveLength(86);
  expect(
    matched.resources.find((r) => r.id === "extra-unapproved-file"),
  ).toBeUndefined();

  const byPath = Object.fromEntries(
    matched.resources.map((r) => [r.catalogFilename, r]),
  );

  // Optics manual is available
  const opticsManual = matched.resources.find(
    (r) => r.relativePath === sampleOpticsRel,
  );
  expect(opticsManual?.available).toBe(true);
  expect(opticsManual?.status).toBe("available");
  expect(opticsManual?.sizeBytes).toBe(3607366);

  // Optics XLSX is available with correct spreadsheet MIME
  const xlsxItem = matched.resources.find(
    (r) => r.relativePath === sampleXlsxRel,
  );
  expect(xlsxItem?.available).toBe(true);
  expect(xlsxItem?.status).toBe("available");
  expect(xlsxItem?.mimeType).toBe(
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );

  // Solid state DOCX is available with wordprocessingml MIME
  const docxItem = matched.resources.find(
    (r) => r.relativePath === sampleDocxRel,
  );
  expect(docxItem?.available).toBe(true);
  expect(docxItem?.status).toBe("available");
  expect(docxItem?.mimeType).toBe(
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  );

  // Items not in the mock XML report missing
  const missingItem = matched.resources.find(
    (r) => r.relativePath.startsWith("فیزیک جدید/"),
  );
  expect(missingItem?.available).toBe(false);
  expect(missingItem?.status).toBe("missing");
});

test("discoverShareResources handles Depth: infinity 403 fallback to Depth: 1 folder traversal", async () => {
  const share = validateShareUrl(
    `https://iutbox.iut.ac.ir/index.php/s/${SAMPLE_TOKEN}`,
    { cacheTtlSeconds: 600, requestTimeoutMs: 5000 },
  ).value;

  const sampleRel =
    "آزمایشگاه‌ها/آز جدید/دستورکار/دستور کار آزمایشگاه فیزیک جدید.pdf";
  const calls = [];

  const mockFetch = async (url, init) => {
    const depth = init?.headers?.Depth;
    calls.push({ url: String(url), depth });

    if (depth === "infinity") {
      return new Response("Forbidden depth infinity", { status: 403 });
    }

    const u = new URL(String(url));
    const pathname = decodeURIComponent(u.pathname);

    if (pathname === `/public.php/dav/files/${SAMPLE_TOKEN}/`) {
      return new Response(
        `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/</d:href>
            <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
          </d:response>
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/%D8%A2%D8%B2%D9%85%D8%A7%DB%8C%D8%B4%DA%AF%D8%A7%D9%87%E2%80%8C%D9%87%D8%A7/</d:href>
            <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
          </d:response>
        </d:multistatus>`,
        { status: 207 },
      );
    }

    if (pathname === `/public.php/dav/files/${SAMPLE_TOKEN}/آزمایشگاه‌ها/`) {
      return new Response(
        `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/%D8%A2%D8%B2%D9%85%D8%A7%DB%8C%D8%B4%DA%AF%D8%A7%D9%87%E2%80%8C%D9%87%D8%A7/%D8%A2%D8%B2%20%D8%AC%D8%AF%DB%8C%D8%AF/</d:href>
            <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
          </d:response>
        </d:multistatus>`,
        { status: 207 },
      );
    }

    if (
      pathname ===
      `/public.php/dav/files/${SAMPLE_TOKEN}/آزمایشگاه‌ها/آز جدید/`
    ) {
      return new Response(
        `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/%D8%A2%D8%B2%D9%85%D8%A7%DB%8C%D8%B4%DA%AF%D8%A7%D9%87%E2%80%8C%D9%87%D8%A7/%D8%A2%D8%B2%20%D8%AC%D8%AF%DB%8C%D8%AF/%D8%AF%D8%B3%D8%AA%D9%88%D8%B1%DA%A9%D8%A7%D8%B1/</d:href>
            <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
          </d:response>
        </d:multistatus>`,
        { status: 207 },
      );
    }

    if (
      pathname ===
      `/public.php/dav/files/${SAMPLE_TOKEN}/آزمایشگاه‌ها/آز جدید/دستورکار/`
    ) {
      return new Response(
        `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/${sampleRel.split("/").map(encodeURIComponent).join("/")}</d:href>
            <d:propstat>
              <d:prop>
                <d:displayname>دستور کار آزمایشگاه فیزیک جدید.pdf</d:displayname>
                <d:getcontentlength>3528844</d:getcontentlength>
                <d:getcontenttype>application/pdf</d:getcontenttype>
                <d:resourcetype/>
              </d:prop>
              <d:status>HTTP/1.1 200 OK</d:status>
            </d:propstat>
          </d:response>
        </d:multistatus>`,
        { status: 207 },
      );
    }

    return new Response(
      `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"></d:multistatus>`,
      { status: 207 },
    );
  };

  const discovered = await discoverShareResources(share, mockFetch);
  expect(calls[0].depth).toBe("infinity");
  expect(calls.filter((c) => c.depth === "1").length).toBeGreaterThanOrEqual(1);

  const modernLabManual = discovered.resources.find(
    (r) => r.relativePath === sampleRel,
  );
  expect(modernLabManual?.available).toBe(true);
  expect(modernLabManual?.sizeBytes).toBe(3528844);
});

test("Backend HTTP API endpoints: /api/health, /api/resources, /api/download/:id/check, /api/download/:id, caching, and upstream error handling @smoke", async () => {
  let upstreamFail = false;
  let propfindCount = 0;
  let headCheckCount = 0;

  // We choose two real curated resources for the mock:
  // 1) Smallest file: Book1-مالوس.xlsx (file_7b4b5a1cc722c08a, 15915 bytes)
  // 2) Optics manual: دستور_کار_ازمایشگاه_اپتیک_مخصوص_دانشجو_مهر_401.pdf (file_da22f353542f36af, 3607366 bytes)
  const xlsxRes = resources.find((r) => r.extension === ".xlsx");
  const manualRes = resources.find(
    (r) =>
      r.filename === "دستور_کار_ازمایشگاه_اپتیک_مخصوص_دانشجو_مهر_401.pdf",
  );

  const mockUpstream = http.createServer((req, res) => {
    if (upstreamFail) {
      res.writeHead(503, { "Content-Type": "text/plain" });
      res.end("Upstream unavailable");
      return;
    }

    if (req.method === "PROPFIND") {
      propfindCount++;
      const xml = `<?xml version="1.0" encoding="utf-8" ?>
<d:multistatus xmlns:d="DAV:">
  <d:response>
    <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/</d:href>
    <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/${manualRes.relativePath.split("/").map(encodeURIComponent).join("/")}</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>${manualRes.filename}</d:displayname>
        <d:getcontentlength>${manualRes.sizeBytes}</d:getcontentlength>
        <d:getcontenttype>application/pdf</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/${xlsxRes.relativePath.split("/").map(encodeURIComponent).join("/")}</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>${xlsxRes.filename}</d:displayname>
        <d:getcontentlength>${xlsxRes.sizeBytes}</d:getcontentlength>
        <d:getcontenttype>application/vnd.openxmlformats-officedocument.spreadsheetml.sheet</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
</d:multistatus>`;
      res.writeHead(207, { "Content-Type": "application/xml; charset=utf-8" });
      res.end(xml);
      return;
    }

    if (req.method === "HEAD") {
      headCheckCount++;
      res.writeHead(200, {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Length": String(xlsxRes.sizeBytes),
        "Content-Disposition": `attachment; filename="${xlsxRes.filename}"`,
      });
      res.end();
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => mockUpstream.listen(0, "127.0.0.1", resolve));
  const upstreamPort = mockUpstream.address().port;
  const mockShareUrl = `http://127.0.0.1:${upstreamPort}/index.php/s/${SAMPLE_TOKEN}`;

  const config = loadConfig({
    env: {
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: "0",
      IUTBOX_SHARE_URL: mockShareUrl,
      IUTBOX_CACHE_TTL_SECONDS: "600",
    },
    ignoreDotEnv: true,
    allowInsecureTestHttp: true,
  });

  const { server, resolver } = createAppServer({ config });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const apiBase = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Health endpoint reports 82 published totalCurated
    const healthRes = await fetch(`${apiBase}/api/health`);
    expect(healthRes.status).toBe(200);
    const healthData = await healthRes.json();
    expect(healthData.ok).toBe(true);
    expect(healthData.configured).toBe(true);
    expect(healthData.upstreamReachable).toBe(true);
    expect(healthData.totalCurated).toBe(86);
    expect(healthData.availableCount).toBe(2);
    expect(JSON.stringify(healthData)).not.toContain(SAMPLE_TOKEN);

    // 2. Resources endpoint returns 82 published items with courseId and category
    const res1 = await fetch(`${apiBase}/api/resources`);
    expect(res1.status).toBe(200);
    const resData = await res1.json();
    expect(resData.resources).toHaveLength(86);
    expect(resData.resources[0].courseId).toBeDefined();
    expect(resData.resources[0].category).toBeDefined();
    expect(propfindCount).toBe(1);

    // 2b. The 4 approved modern physics items are published in /api/resources
    const approvedIds = [
      "file_5fd7bdf50974ef05",
      "file_e78a653ba0514344",
      "file_38095ec86e0c5941",
      "file_d2ec0ea777f1164d",
    ];
    for (const revId of approvedIds) {
      expect(resData.resources.some((r) => r.id === revId)).toBe(true);
      const resItem = resData.resources.find((r) => r.id === revId);
      expect(resItem.courseId).toBe("modern-physics");
      expect(["textbook", "solution"]).toContain(resItem.category);
      const checkRev = await fetch(`${apiBase}/api/download/${revId}/check`);
      expect(checkRev.status).toBe(404);
      const checkRevData = await checkRev.json();
      expect(checkRevData.available).toBe(false);
      expect(checkRevData.status).toBe("missing");
      const dlRev = await fetch(`${apiBase}/api/download/${revId}`, {
        redirect: "manual",
      });
      expect(dlRev.status).toBe(404);
      expect(dlRev.headers.get("location")).toBeNull();
    }

    // 3. Check known available XLSX resource
    const checkOk = await fetch(`${apiBase}/api/download/${xlsxRes.id}/check`);
    expect(checkOk.status).toBe(200);
    const checkOkBody = await checkOk.json();
    expect(checkOkBody.ok).toBe(true);
    expect(checkOkBody.available).toBe(true);
    expect(checkOkBody.downloadPath).toBe(`/api/download/${xlsxRes.id}`);
    expect(headCheckCount).toBe(1);

    // 4. Redirect endpoint returns 302 to exact WebDAV location without proxying
    const dlRes = await fetch(`${apiBase}/api/download/${xlsxRes.id}`, {
      redirect: "manual",
    });
    expect(dlRes.status).toBe(302);
    expect(dlRes.headers.get("location")).toBe(
      `http://127.0.0.1:${upstreamPort}/public.php/dav/files/${SAMPLE_TOKEN}/${xlsxRes.relativePath.split("/").map(encodeURIComponent).join("/")}`,
    );

    // 5. Obsolete legacy IDs (e.g. report-1, report-4, manual) return 404
    for (const obsoleteId of ["report-1", "report-4", "manual", "not-a-resource"]) {
      const checkObsolete = await fetch(
        `${apiBase}/api/download/${obsoleteId}/check`,
      );
      expect(checkObsolete.status).toBe(404);
      const dlObsolete = await fetch(`${apiBase}/api/download/${obsoleteId}`, {
        redirect: "manual",
      });
      expect(dlObsolete.status).toBe(404);
      expect(dlObsolete.headers.get("location")).toBeNull();
    }

    // 6. Upstream failure handling: safe 503
    upstreamFail = true;
    resolver.clearCache();
    const failCheck = await fetch(`${apiBase}/api/download/${xlsxRes.id}/check`);
    expect(failCheck.status).toBe(503);
    const failData = await failCheck.json();
    expect(failData.available).toBe(false);
    expect(failData.status).toBe("upstream_error");

    // 7. Reflected XSS protection on iframe error page
    for (const maliciousId of [
      '</script><script>window.__xss=1</script>',
      '</SCRIPT ><img src=x onerror="window.__xss=2">',
    ]) {
      const xssRes = await fetch(
        `${apiBase}/api/download/${encodeURIComponent(maliciousId)}?iframe=1`,
        {
          headers: { Accept: "text/html,application/xhtml+xml" },
          redirect: "manual",
        },
      );
      expect(xssRes.status).toBe(404);
      const xssHtml = await xssRes.text();
      expect(xssHtml.match(/<script\b/gi) ?? []).toHaveLength(1);
      expect(xssHtml).not.toContain("window.__xss");
      expect(xssHtml).toContain("منبع درخواستی در فهرست کتابخانه وجود ندارد.");
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => mockUpstream.close(resolve));
  }
});

test("all four modern-physics resources are published and correctly configured in catalog and WebDAV resolver", async () => {
  const expectedItems = [
    {
      id: "file_5fd7bdf50974ef05",
      courseId: "modern-physics",
      category: "solution",
      title: "حل‌المسائل فیزیک جدید تیپلر (ویرایش ششم)",
      filename: "حل_المسائل_ویرایش_ششم_فیزیک_جدید_تیلپر_.pdf",
      relativePath: "فیزیک جدید/تیپلر/حل_المسائل_ویرایش_ششم_فیزیک_جدید_تیلپر_.pdf",
      subgroup: "کتاب و حل‌المسائل تیپلر",
      extension: ".pdf",
      mimeType: "application/pdf",
      sizeBytes: 11911444,
    },
    {
      id: "file_e78a653ba0514344",
      courseId: "modern-physics",
      category: "textbook",
      title: "کتاب فیزیک جدید تیپلر (ویرایش ششم)",
      filename: "ویرایش ششم فیزیک جدید تیپلر .pdf",
      relativePath: "فیزیک جدید/تیپلر/ویرایش ششم فیزیک جدید تیپلر .pdf",
      subgroup: "کتاب و حل‌المسائل تیپلر",
      extension: ".pdf",
      mimeType: "application/pdf",
      sizeBytes: 16058115,
    },
    {
      id: "file_38095ec86e0c5941",
      courseId: "modern-physics",
      category: "solution",
      title: "حل تمرین‌های فیزیک جدید کرین (فصل‌های ۱ تا ۷ فارسی)",
      filename: "حل فیزیک جدید کرین فارسی 1تا7.pdf",
      relativePath: "فیزیک جدید/کرین/حل فیزیک جدید کرین فارسی 1تا7.pdf",
      subgroup: "کتاب و حل‌المسائل کرین",
      extension: ".pdf",
      mimeType: "application/pdf",
      sizeBytes: 2591256,
    },
    {
      id: "file_d2ec0ea777f1164d",
      courseId: "modern-physics",
      category: "textbook",
      title: "کتاب فیزیک جدید کرین (ترجمه فارسی)",
      filename: "فیزیک جدید کرین.pdf",
      relativePath: "فیزیک جدید/کرین/فیزیک جدید کرین.pdf",
      subgroup: "کتاب و حل‌المسائل کرین",
      extension: ".pdf",
      mimeType: "application/pdf",
      sizeBytes: 37111112,
    },
  ];

  // 1. Verify exact fields in curated catalog
  for (const exp of expectedItems) {
    const res = resources.find((r) => r.id === exp.id);
    expect(res, `Resource ${exp.id} must exist in catalog`).toBeDefined();
    expect(res.courseId).toBe(exp.courseId);
    expect(res.category).toBe(exp.category);
    expect(res.title).toBe(exp.title);
    expect(res.filename).toBe(exp.filename);
    expect(res.relativePath).toBe(exp.relativePath);
    expect(res.subgroup).toBe(exp.subgroup);
    expect(res.extension).toBe(exp.extension);
    expect(res.mimeType).toBe(exp.mimeType);
    expect(res.sizeBytes).toBe(exp.sizeBytes);
    expect(res.published).toBe(true);
    expect(res.requiresReview).toBe(true);
  }

  // 2. Mock WebDAV upstream containing all 4 items and verify resolution, check, and 302 redirect
  const mockServer = http.createServer((req, res) => {
    if (req.method === "PROPFIND") {
      let responsesXml = `<d:response><d:href>/public.php/dav/files/${SAMPLE_TOKEN}/</d:href><d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`;
      for (const item of expectedItems) {
        responsesXml += `<d:response>
          <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/${item.relativePath.split("/").map(encodeURIComponent).join("/")}</d:href>
          <d:propstat>
            <d:prop>
              <d:displayname>${item.filename}</d:displayname>
              <d:getcontentlength>${item.sizeBytes}</d:getcontentlength>
              <d:getcontenttype>${item.mimeType}</d:getcontenttype>
              <d:resourcetype/>
            </d:prop>
            <d:status>HTTP/1.1 200 OK</d:status>
          </d:propstat>
        </d:response>`;
      }
      res.writeHead(207, { "Content-Type": "application/xml; charset=utf-8" });
      res.end(`<?xml version="1.0" encoding="utf-8" ?><d:multistatus xmlns:d="DAV:">${responsesXml}</d:multistatus>`);
      return;
    }

    if (req.method === "HEAD") {
      const match = expectedItems.find((item) =>
        req.url.includes(item.relativePath.split("/").map(encodeURIComponent).join("/")),
      );
      if (match) {
        res.writeHead(200, {
          "Content-Type": match.mimeType,
          "Content-Length": String(match.sizeBytes),
          "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(match.filename)}`,
        });
        res.end();
        return;
      }
      res.writeHead(404);
      res.end();
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => mockServer.listen(0, "127.0.0.1", resolve));
  const port = mockServer.address().port;
  const mockShare = `http://127.0.0.1:${port}/index.php/s/${SAMPLE_TOKEN}`;

  const cfg = loadConfig({
    env: {
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: "0",
      IUTBOX_SHARE_URL: mockShare,
      IUTBOX_CACHE_TTL_SECONDS: "600",
    },
    ignoreDotEnv: true,
    allowInsecureTestHttp: true,
  });

  const { server: appServer } = createAppServer({ config: cfg });
  await new Promise((resolve) => appServer.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${appServer.address().port}`;

  try {
    const health = await fetch(`${base}/api/health`).then((r) => r.json());
    expect(health.totalCurated).toBe(86);
    expect(health.availableCount).toBe(4);

    for (const item of expectedItems) {
      const checkRes = await fetch(`${base}/api/download/${item.id}/check`);
      expect(checkRes.status).toBe(200);
      const checkData = await checkRes.json();
      expect(checkData.ok).toBe(true);
      expect(checkData.available).toBe(true);
      expect(checkData.downloadPath).toBe(`/api/download/${item.id}`);
      expect(checkData.sizeBytes).toBe(item.sizeBytes);

      const dlRes = await fetch(`${base}/api/download/${item.id}`, { redirect: "manual" });
      expect(dlRes.status).toBe(302);
      expect(dlRes.headers.get("location")).toContain(encodeURIComponent(item.filename.trim()));
    }

    // Verify unknown/unapproved ID returns 404
    const unapprovedRes = await fetch(`${base}/api/download/file_unapproved_fake/check`);
    expect(unapprovedRes.status).toBe(404);
  } finally {
    await new Promise((resolve) => appServer.close(resolve));
    await new Promise((resolve) => mockServer.close(resolve));
  }
});
