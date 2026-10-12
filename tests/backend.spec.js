import { test, expect } from "@playwright/test";
import http from "node:http";
import {
  loadConfig,
  parseDotEnvContent,
  validateShareUrl,
} from "../dist-server/server/config.js";
import {
  discoverShareResources,
  matchCuratedResources,
  parseMultiStatusXml,
  validateWebDavHref,
} from "../dist-server/server/webdav.js";
import {
  createAppServer,
  serializeJsonForHtmlScript,
} from "../dist-server/server/app.js";

const SAMPLE_TOKEN = "TestShareToken123";

function buildFullMultiStatusXml(token = SAMPLE_TOKEN, options = {}) {
  const manualFolderEncoded =
    options.manualFolderEncoded ??
    "%d8%af%d8%b3%d8%aa%d9%88%d8%b1%20%da%a9%d8%a7%d8%b1";
  const manualFolderDisplay = options.manualFolderDisplay ?? "دستور کار";
  const manualMime = options.manualMime ?? "application/pdf";
  const includeExtraFile = options.includeExtraFile ?? true;
  const duplicateFrank = options.duplicateFrank ?? false;
  const omitZeeman = options.omitZeeman ?? false;

  const reports = [
    ["%d9%85%db%8c%d9%84%db%8c%da%a9%d8%a7%d9%86.pdf", "میلیکان.pdf", 1306896],
    [
      "%d9%81%d9%88%d8%aa%d9%88%d8%a7%d9%84%da%a9%d8%aa%d8%b1%db%8c%da%a9.pdf",
      "فوتوالکتریک.pdf",
      881447,
    ],
    [
      "%d9%81%d8%b1%d8%a7%d9%86%da%a9%20%d9%87%d8%b1%d8%aa%d8%b2.pdf",
      "فرانک هرتز.pdf",
      109936,
    ],
    ["%d9%81%d8%b1%d8%a7%d9%86%da%a9.pdf", "فرانک.pdf", 109936],
    ...(omitZeeman
      ? []
      : [["%d8%b2%db%8c%d9%85%d9%86.pdf", "زیمن.pdf", 151956]]),
    [
      "%d8%ac%d8%b3%d9%85%20%d8%b3%db%8c%d8%a7%d9%87.pdf",
      "جسم سیاه.pdf",
      1045193,
    ],
    ["%d8%aa%d8%a7%d9%85%d8%b3%d9%88%d9%86.pdf", "تامسون.pdf", 975910],
    [
      "%d8%a2%d8%b2%20%d9%86%d8%b3%d8%a8%d8%aa%20%d8%a8%d8%a7%d8%b1%20%d8%a8%d9%87%20%d8%ac%d8%b1%d9%85%20%d8%a7%d9%84%da%a9%d8%aa%d8%b1%d9%88%d9%861.pdf",
      "آز نسبت بار به جرم الکترون1.pdf",
      858243,
    ],
    [
      "%d8%a2%d8%b2%20%d8%a8%d8%a7%d9%84%d9%85%d8%b11.pdf",
      "آز بالمر1.pdf",
      1121824,
    ],
  ];

  const reportNodes = reports
    .map(
      ([enc, name, size]) => `
  <d:response>
    <d:href>/public.php/dav/files/${token}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/${enc}</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>${name}</d:displayname>
        <d:getcontentlength>${size}</d:getcontentlength>
        <d:getcontenttype>application/pdf</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>`,
    )
    .join("");

  const extraNode = includeExtraFile
    ? `
  <d:response>
    <d:href>/public.php/dav/files/${token}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/extra-unrelated.pdf</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>extra-unrelated.pdf</d:displayname>
        <d:getcontentlength>54321</d:getcontentlength>
        <d:getcontenttype>application/pdf</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>`
    : "";

  const duplicateFrankNode = duplicateFrank
    ? `
  <d:response>
    <d:href>/public.php/dav/files/${token}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/%d9%81%d8%b1%d8%a7%d9%86%d9%83.pdf</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>فرانك.pdf</d:displayname>
        <d:getcontentlength>109936</d:getcontentlength>
        <d:getcontenttype>application/pdf</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>`
    : "";

  return `<?xml version="1.0"?>
<d:multistatus xmlns:d="DAV:" xmlns:s="http://sabredav.org/ns" xmlns:oc="http://owncloud.org/ns" xmlns:nc="http://nextcloud.org/ns">
  <d:response>
    <d:href>/public.php/dav/files/${token}/</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>آز جدید</d:displayname>
        <d:resourcetype><d:collection/></d:resourcetype>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
    <d:propstat>
      <d:prop><d:getcontentlength/><d:getcontenttype/></d:prop>
      <d:status>HTTP/1.1 404 Not Found</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/${manualFolderEncoded}/</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>${manualFolderDisplay}</d:displayname>
        <d:resourcetype><d:collection/></d:resourcetype>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/${manualFolderEncoded}/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%20%da%a9%d8%a7%d8%b1%20%d8%a2%d8%b2%d9%85%d8%a7%db%8c%d8%b4%da%af%d8%a7%d9%87%20%d9%81%db%8c%d8%b2%db%8c%da%a9%20%d8%ac%d8%af%db%8c%d8%af.pdf</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>دستور کار آزمایشگاه فیزیک جدید.pdf</d:displayname>
        <d:getcontentlength>3528844</d:getcontentlength>
        <d:getcontenttype>${manualMime}</d:getcontenttype>
        <d:resourcetype/>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/public.php/dav/files/${token}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>گزارشکار</d:displayname>
        <d:resourcetype><d:collection/></d:resourcetype>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  ${reportNodes}
  ${extraNode}
  ${duplicateFrankNode}
</d:multistatus>`;
}

test("config validation enforces HTTPS, valid Nextcloud share format, and rejects unsafe URLs", async () => {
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

test("WebDAV Multi-Status parser and matcher handle Persian/Arabic variants, missing/ambiguous/wrong-MIME files, and reject unsafe hrefs", async () => {
  const share = validateShareUrl(
    `https://iutbox.iut.ac.ir/index.php/s/${SAMPLE_TOKEN}`,
    { cacheTtlSeconds: 600, requestTimeoutMs: 5000 },
  ).value;

  const xml = buildFullMultiStatusXml(SAMPLE_TOKEN, {
    includeExtraFile: true,
    duplicateFrank: true,
    omitZeeman: true,
    manualMime: "text/html",
  });

  const rawEntries = parseMultiStatusXml(xml);
  // Inject a malicious cross-origin and path-traversal href to ensure they are rejected
  rawEntries.push({
    href: "https://evil.example.com/public.php/dav/files/TestShareToken123/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/%d8%b2%db%8c%d9%85%d9%86.pdf",
    displayname: "زیمن.pdf",
    contentLength: 1000,
    contentType: "application/pdf",
    lastModified: null,
    etag: null,
    isCollection: false,
  });
  rawEntries.push({
    href: `/public.php/dav/files/${SAMPLE_TOKEN}/../../etc/passwd`,
    displayname: "زیمن.pdf",
    contentLength: 1000,
    contentType: "application/pdf",
    lastModified: null,
    etag: null,
    isCollection: false,
  });

  expect(
    validateWebDavHref(
      "https://evil.example.com/public.php/dav/files/TestShareToken123/a.pdf",
      share,
    ).ok,
  ).toBe(false);
  expect(
    validateWebDavHref(
      `/public.php/dav/files/${SAMPLE_TOKEN}/../secret.pdf`,
      share,
    ).ok,
  ).toBe(false);

  const matched = matchCuratedResources(rawEntries, share);
  // Always exactly the 10 curated resources; extra-unrelated.pdf is never added
  expect(matched.resources).toHaveLength(10);

  const byId = Object.fromEntries(matched.resources.map((r) => [r.id, r]));

  // Manual had text/html MIME -> invalid_mime
  expect(byId["manual"].available).toBe(false);
  expect(byId["manual"].status).toBe("invalid_mime");

  // report-3 (فرانک هرتز.pdf) is uniquely matched and not confused with فرانک.pdf
  expect(byId["report-3"].available).toBe(true);
  expect(byId["report-3"].resolvedFilename).toBe("فرانک هرتز.pdf");
  expect(byId["report-3"].rawHref).toBe(
    `/public.php/dav/files/${SAMPLE_TOKEN}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/%d9%81%d8%b1%d8%a7%d9%86%da%a9%20%d9%87%d8%b1%d8%aa%d8%b2.pdf`,
  );

  // report-4 (فرانک.pdf) had duplicate Arabic-kaf variant -> ambiguous
  expect(byId["report-4"].available).toBe(false);
  expect(byId["report-4"].status).toBe("ambiguous");

  // report-5 (زیمن.pdf) was omitted -> missing
  expect(byId["report-5"].available).toBe(false);
  expect(byId["report-5"].status).toBe("missing");

  // Other reports (e.g. report-1 میلیکان.pdf) are available
  expect(byId["report-1"].available).toBe(true);
  expect(byId["report-1"].sizeBytes).toBe(1306896);
});

test("discoverShareResources falls back from Depth:infinity (403) to Depth:1 folder traversal", async () => {
  const share = validateShareUrl(
    `https://iutbox.iut.ac.ir/index.php/s/${SAMPLE_TOKEN}`,
    { cacheTtlSeconds: 600, requestTimeoutMs: 5000 },
  ).value;

  const calls = [];
  const mockFetch = async (url, init) => {
    const depth = init?.headers?.Depth;
    calls.push({ url: String(url), method: init?.method, depth });

    if (depth === "infinity") {
      return new Response("Forbidden depth infinity", { status: 403 });
    }

    const u = new URL(String(url));
    if (u.pathname === `/public.php/dav/files/${SAMPLE_TOKEN}/`) {
      return new Response(
        `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/</d:href>
            <d:propstat><d:prop><d:displayname>آز جدید</d:displayname><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
          </d:response>
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%da%a9%d8%a7%d8%b1/</d:href>
            <d:propstat><d:prop><d:displayname>دستورکار</d:displayname><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
          </d:response>
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/</d:href>
            <d:propstat><d:prop><d:displayname>گزارشکار</d:displayname><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
          </d:response>
        </d:multistatus>`,
        { status: 207 },
      );
    }

    if (
      u.pathname ===
      `/public.php/dav/files/${SAMPLE_TOKEN}/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%da%a9%d8%a7%d8%b1/`
    ) {
      return new Response(
        `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">
          <d:response>
            <d:href>/public.php/dav/files/${SAMPLE_TOKEN}/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%da%a9%d8%a7%d8%b1/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%20%da%a9%d8%a7%d8%b1%20%d8%a2%d8%b2%d9%85%d8%a7%db%8c%d8%b4%da%af%d8%a7%d9%87%20%d9%81%db%8c%d8%b2%db%8c%da%a9%20%d8%ac%d8%af%db%8c%d8%af.pdf</d:href>
            <d:propstat><d:prop><d:displayname>دستور کار آزمایشگاه فیزیک جدید.pdf</d:displayname><d:getcontentlength>3528844</d:getcontentlength><d:getcontenttype>application/pdf</d:getcontenttype><d:resourcetype/></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
          </d:response>
        </d:multistatus>`,
        { status: 207 },
      );
    }

    return new Response(
      buildFullMultiStatusXml(SAMPLE_TOKEN, {
        manualFolderEncoded: "%d8%af%d8%b3%d8%aa%d9%88%d8%b1%da%a9%d8%a7%d8%b1",
        manualFolderDisplay: "دستورکار",
      }),
      { status: 207 },
    );
  };

  const discovered = await discoverShareResources(share, mockFetch);
  expect(calls.map((c) => c.depth)).toEqual(["infinity", "1", "1", "1"]);
  expect(discovered.resources.every((r) => r.available)).toBe(true);
});

test("Backend HTTP API endpoints: /api/health, /api/resources, /api/download/:id/check, /api/download/:id, caching, and upstream error handling", async () => {
  let upstreamFail = false;
  let propfindCount = 0;
  let pdfGetCount = 0;

  const mockUpstream = http.createServer((req, res) => {
    if (upstreamFail) {
      res.writeHead(503, { "Content-Type": "text/plain" });
      res.end("Upstream unavailable");
      return;
    }

    if (req.method === "PROPFIND") {
      propfindCount++;
      const xml = buildFullMultiStatusXml(SAMPLE_TOKEN, { omitZeeman: true });
      res.writeHead(207, { "Content-Type": "application/xml; charset=utf-8" });
      res.end(xml);
      return;
    }

    if (req.method === "HEAD") {
      res.writeHead(200, {
        "Content-Type": "application/pdf",
        "Content-Length": "109936",
        "Content-Disposition": "attachment; filename=\"frank.pdf\"",
      });
      res.end();
      return;
    }

    if (req.method === "GET") {
      pdfGetCount++;
      res.writeHead(200, { "Content-Type": "application/pdf" });
      res.end("%PDF-1.5 mock body");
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
    // 1. Health endpoint
    const healthRes = await fetch(`${apiBase}/api/health`);
    expect(healthRes.status).toBe(200);
    const healthData = await healthRes.json();
    expect(healthData.ok).toBe(true);
    expect(healthData.configured).toBe(true);
    expect(healthData.upstreamReachable).toBe(true);
    expect(healthData.availableCount).toBe(9);
    expect(JSON.stringify(healthData)).not.toContain(SAMPLE_TOKEN);

    // 2. Resources endpoint uses cached PROPFIND result
    const res1 = await fetch(`${apiBase}/api/resources`);
    expect(res1.status).toBe(200);
    const resData = await res1.json();
    expect(resData.resources).toHaveLength(10);
    expect(propfindCount).toBe(1);
    expect(JSON.stringify(resData)).not.toContain(SAMPLE_TOKEN);

    // 3. Check known available resource (report-4 = فرانک.pdf)
    const checkOk = await fetch(`${apiBase}/api/download/report-4/check`);
    expect(checkOk.status).toBe(200);
    const checkOkBody = await checkOk.json();
    expect(checkOkBody.ok).toBe(true);
    expect(checkOkBody.available).toBe(true);
    expect(checkOkBody.downloadPath).toBe("/api/download/report-4");

    // 4. Redirect endpoint returns 302 to exact WebDAV href and never fetches PDF body
    const dlRes = await fetch(`${apiBase}/api/download/report-4`, {
      redirect: "manual",
    });
    expect(dlRes.status).toBe(302);
    expect(dlRes.headers.get("location")).toBe(
      `http://127.0.0.1:${upstreamPort}/public.php/dav/files/${SAMPLE_TOKEN}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/%d9%81%d8%b1%d8%a7%d9%86%da%a9.pdf`,
    );
    expect(await dlRes.text()).toBe("");
    expect(pdfGetCount).toBe(0);

    // 5. Missing resource (report-5 = زیمن.pdf) returns 404
    const checkMissing = await fetch(`${apiBase}/api/download/report-5/check`);
    expect(checkMissing.status).toBe(404);
    const missingBody = await checkMissing.json();
    expect(missingBody.available).toBe(false);
    expect(missingBody.status).toBe("missing");

    // 6. Unknown ID returns 404
    const checkUnknown = await fetch(
      `${apiBase}/api/download/not-a-resource/check`,
    );
    expect(checkUnknown.status).toBe(404);
    const dlUnknown = await fetch(`${apiBase}/api/download/not-a-resource`, {
      redirect: "manual",
    });
    expect(dlUnknown.status).toBe(404);
    expect(dlUnknown.headers.get("location")).toBeNull();

    // 7. Simulated upstream failure returns safe 503 Persian message without redirect
    upstreamFail = true;
    resolver.clearCache();
    const failCheck = await fetch(`${apiBase}/api/download/report-4/check`);
    expect(failCheck.status).toBe(503);
    const failData = await failCheck.json();
    expect(failData.available).toBe(false);
    expect(failData.status).toBe("upstream_error");

    const failDl = await fetch(`${apiBase}/api/download/report-4`, {
      redirect: "manual",
    });
    expect(failDl.status).toBe(503);
    expect(failDl.headers.get("location")).toBeNull();

    // 8. Static serving works for / and /library.html even while upstream is down
    const homeHtml = await fetch(`${apiBase}/`);
    expect(homeHtml.status).toBe(200);
    expect(await homeHtml.text()).toContain("کتابخانه فیزیک");

    const libHtml = await fetch(`${apiBase}/library.html`);
    expect(libHtml.status).toBe(200);

    // 9. Reflected XSS regression check on iframe error page (GET /api/download/:id?iframe=1 with Accept: text/html)
    for (const maliciousId of [
      '</script><script>window.__xss=1</script>',
      '</SCRIPT ><img src=x onerror="window.__xss=2">',
      '<!--</script><svg onload=window.__xss=3>-->\u2028\u2029',
    ]) {
      const xssRes = await fetch(
        `${apiBase}/api/download/${encodeURIComponent(maliciousId)}?iframe=1`,
        {
          headers: { Accept: "text/html,application/xhtml+xml" },
          redirect: "manual",
        },
      );
      expect(xssRes.status).toBe(404);
      expect(xssRes.headers.get("location")).toBeNull();
      expect(xssRes.headers.get("content-type")).toContain("text/html");
      const xssHtml = await xssRes.text();

      // Must contain exactly one <script> and one </script>, with no injected markup or executable payload
      expect(xssHtml.match(/<script\b/gi) ?? []).toHaveLength(1);
      expect(xssHtml.match(/<\/script/gi) ?? []).toHaveLength(1);
      expect(xssHtml).not.toContain("window.__xss");
      expect(xssHtml).not.toContain("<img");
      expect(xssHtml).not.toContain("<svg");
      expect(xssHtml).toContain("window.parent.postMessage(");
      expect(xssHtml).toContain("منبع درخواستی در فهرست کتابخانه وجود ندارد.");
    }

    // 10. Boundary cases for HTML-script JSON serialization
    const boundaryInput = {
      type: "physics-library:download-error",
      message: `</script></SCRIPT ><!-- --> & ' " \u2028 \u2029`,
    };
    const serialized = serializeJsonForHtmlScript(boundaryInput);
    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain(">");
    expect(serialized).not.toContain("&");
    expect(serialized).not.toContain("'");
    expect(serialized).not.toContain("\u2028");
    expect(serialized).not.toContain("\u2029");
    expect(JSON.parse(serialized)).toEqual(boundaryInput);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => mockUpstream.close(resolve));
  }
});
