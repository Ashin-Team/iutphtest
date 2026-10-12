import { normalize, resources, type Resource } from "../catalog.js";
import type { ValidatedShareConfig } from "./config.js";

export type WebDavRawEntry = {
  href: string;
  displayname: string | null;
  contentLength: number | null;
  contentType: string | null;
  lastModified: string | null;
  etag: string | null;
  isCollection: boolean;
};

export type ValidatedWebDavEntry = WebDavRawEntry & {
  rawPath: string;
  directUrl: string;
  segments: string[];
};

export type ResourceAvailabilityStatus =
  | "available"
  | "missing"
  | "ambiguous"
  | "invalid_mime"
  | "unconfigured"
  | "upstream_error";

export type ResolvedCatalogResource = {
  id: string;
  title: string;
  category: "manual" | "report";
  catalogFilename: string | null;
  available: boolean;
  status: ResourceAvailabilityStatus;
  message: string;
  resolvedFilename: string | null;
  sizeBytes: number | null;
  mimeType: string | null;
  rawHref: string | null;
  directUrl: string | null;
  etag: string | null;
  lastModified: string | null;
};

const PROPFIND_XML_BODY = `<?xml version="1.0" encoding="utf-8" ?>
<d:propfind xmlns:d="DAV:">
  <d:prop>
    <d:displayname/>
    <d:getcontentlength/>
    <d:getcontenttype/>
    <d:getlastmodified/>
    <d:getetag/>
    <d:resourcetype/>
  </d:prop>
</d:propfind>`;

export const normalizeCompact = (value: string): string =>
  normalize(value).replace(/\s+/g, "");

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#([0-9]+);/g, (_, dec) =>
      String.fromCodePoint(parseInt(dec, 10)),
    )
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function extractXmlTag(block: string, localName: string): string | null {
  const regex = new RegExp(
    `<(?:[A-Za-z0-9_-]+:)?${localName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[A-Za-z0-9_-]+:)?${localName}>`,
    "i",
  );
  const match = block.match(regex);
  if (!match) return null;
  return decodeXmlEntities(match[1].trim());
}

function hasSelfClosingOrEmptyTag(block: string, localName: string): boolean {
  const regex = new RegExp(
    `<(?:[A-Za-z0-9_-]+:)?${localName}(?:\\s[^>]*)?\\/>|<(?:[A-Za-z0-9_-]+:)?${localName}(?:\\s[^>]*)?>\\s*<\\/(?:[A-Za-z0-9_-]+:)?${localName}>`,
    "i",
  );
  return regex.test(block);
}

export function parseMultiStatusXml(xml: string): WebDavRawEntry[] {
  if (!/<(?:[A-Za-z0-9_-]+:)?multistatus[\s>]/i.test(xml)) {
    throw new Error("پاسخ XML دریافتی از نوع WebDAV Multi-Status معتبر نیست.");
  }

  const responseRegex =
    /<(?:[A-Za-z0-9_-]+:)?response(?:\s[^>]*)?>([\s\S]*?)<\/(?:[A-Za-z0-9_-]+:)?response>/gi;
  const propstatRegex =
    /<(?:[A-Za-z0-9_-]+:)?propstat(?:\s[^>]*)?>([\s\S]*?)<\/(?:[A-Za-z0-9_-]+:)?propstat>/gi;

  const entries: WebDavRawEntry[] = [];

  for (const responseMatch of xml.matchAll(responseRegex)) {
    const responseBlock = responseMatch[1];
    const href = extractXmlTag(responseBlock, "href");
    if (!href) continue;

    const propstats = [...responseBlock.matchAll(propstatRegex)].map(
      (m) => m[1],
    );

    const okPropBlocks: string[] = [];
    if (propstats.length > 0) {
      for (const ps of propstats) {
        const statusText = extractXmlTag(ps, "status") ?? "";
        if (/\b200\b/.test(statusText) || !statusText) {
          const propBlock = extractXmlTag(ps, "prop") ?? ps;
          okPropBlocks.push(propBlock);
        }
      }
    } else {
      okPropBlocks.push(responseBlock);
    }

    const combinedProps = okPropBlocks.join("\n");
    const displayname = extractXmlTag(combinedProps, "displayname");
    const rawLength = extractXmlTag(combinedProps, "getcontentlength");
    const contentLength =
      rawLength !== null && /^[0-9]+$/.test(rawLength)
        ? Number(rawLength)
        : null;
    const contentType = extractXmlTag(combinedProps, "getcontenttype");
    const lastModified = extractXmlTag(combinedProps, "getlastmodified");
    const etag = extractXmlTag(combinedProps, "getetag");
    const resourcetypeBlock =
      extractXmlTag(combinedProps, "resourcetype") ?? "";
    const isCollection = hasSelfClosingOrEmptyTag(
      resourcetypeBlock,
      "collection",
    );

    entries.push({
      href,
      displayname: displayname || null,
      contentLength,
      contentType: contentType || null,
      lastModified: lastModified || null,
      etag: etag || null,
      isCollection,
    });
  }

  return entries;
}

export function validateWebDavHref(
  rawHref: string,
  share: ValidatedShareConfig,
):
  | {
      ok: true;
      rawPath: string;
      directUrl: string;
      segments: string[];
    }
  | { ok: false; reason: string } {
  const trimmed = rawHref.trim();
  if (!trimmed || /[\x00-\x1f\x7f\\]/.test(trimmed)) {
    return { ok: false, reason: "کاراکتر غیرمجاز در مسیر WebDAV" };
  }

  let rawPath = trimmed;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return { ok: false, reason: "آدرس کامل WebDAV نامعتبر است" };
    }
    if (
      parsed.origin !== share.shareOrigin ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash
    ) {
      return { ok: false, reason: "دامنه یا پارامتر آدرس WebDAV غیرمجاز است" };
    }
    rawPath = parsed.pathname;
  }

  if (
    !rawPath.startsWith(share.davRootPath) ||
    rawPath.includes("?") ||
    rawPath.includes("#") ||
    rawPath.includes("..")
  ) {
    return { ok: false, reason: "مسیر خارج از ریشه اشتراک مجاز است" };
  }

  const relativeRaw = rawPath.slice(share.davRootPath.length);
  const rawSegments = relativeRaw.split("/").filter((s) => s.length > 0);
  const decodedSegments: string[] = [];

  for (const seg of rawSegments) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      return { ok: false, reason: "کدگذاری درصد (URI) در مسیر نامعتبر است" };
    }
    if (
      !decoded ||
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      /[\x00-\x1f\x7f]/.test(decoded)
    ) {
      return { ok: false, reason: "قطعه مسیر نامعتبر یا ناامن است" };
    }
    decodedSegments.push(decoded);
  }

  return {
    ok: true,
    rawPath,
    directUrl: `${share.shareOrigin}${rawPath}`,
    segments: decodedSegments,
  };
}

function isManualFolder(folderName: string): boolean {
  return normalizeCompact(folderName) === normalizeCompact("دستورکار");
}

function isReportsFolder(folderName: string): boolean {
  return normalizeCompact(folderName) === normalizeCompact("گزارشکار");
}

function isMatchingManualFilename(filename: string): boolean {
  const norm = normalize(filename);
  if (!norm.endsWith(".pdf")) return false;
  const base = norm.slice(0, -4).trim();
  const compactBase = normalizeCompact(base);
  return (
    compactBase === normalizeCompact("دستور کار فیزیک جدید") ||
    compactBase === normalizeCompact("دستور کار آزمایشگاه فیزیک جدید")
  );
}

function isMatchingReportFilename(
  candidateFilename: string,
  expectedFilename: string,
): boolean {
  return normalize(candidateFilename) === normalize(expectedFilename);
}

function isPdfMimeType(contentType: string | null): boolean {
  if (!contentType) return false;
  const baseMime = contentType.split(";")[0].trim().toLowerCase();
  return baseMime === "application/pdf";
}

function evaluateResourceCandidate(
  resource: Resource,
  candidates: ValidatedWebDavEntry[],
): ResolvedCatalogResource {
  if (candidates.length === 0) {
    return {
      id: resource.id,
      title: resource.title,
      category: resource.category,
      catalogFilename: resource.filename,
      available: false,
      status: "missing",
      message: "این فایل در حال حاضر در مخزن موجود نیست.",
      resolvedFilename: null,
      sizeBytes: null,
      mimeType: null,
      rawHref: null,
      directUrl: null,
      etag: null,
      lastModified: null,
    };
  }

  if (candidates.length > 1) {
    return {
      id: resource.id,
      title: resource.title,
      category: resource.category,
      catalogFilename: resource.filename,
      available: false,
      status: "ambiguous",
      message:
        "بیش از یک فایل منطبق در مخزن یافت شد؛ دانلود تا رفع ابهام غیرفعال است.",
      resolvedFilename: null,
      sizeBytes: null,
      mimeType: null,
      rawHref: null,
      directUrl: null,
      etag: null,
      lastModified: null,
    };
  }

  const match = candidates[0];
  const leafName = match.segments[match.segments.length - 1];
  const validExtension = leafName.toLowerCase().endsWith(".pdf");
  const validMime = isPdfMimeType(match.contentType);
  const validSize = match.contentLength !== null && match.contentLength > 0;

  if (!validExtension || !validMime || !validSize) {
    return {
      id: resource.id,
      title: resource.title,
      category: resource.category,
      catalogFilename: resource.filename,
      available: false,
      status: "invalid_mime",
      message: "فایل مخزن از نوع PDF معتبر نیست.",
      resolvedFilename: leafName,
      sizeBytes: match.contentLength,
      mimeType: match.contentType,
      rawHref: null,
      directUrl: null,
      etag: match.etag,
      lastModified: match.lastModified,
    };
  }

  return {
    id: resource.id,
    title: resource.title,
    category: resource.category,
    catalogFilename: resource.filename,
    available: true,
    status: "available",
    message: "آماده دانلود",
    resolvedFilename: leafName,
    sizeBytes: match.contentLength,
    mimeType: "application/pdf",
    rawHref: match.rawPath,
    directUrl: match.directUrl,
    etag: match.etag,
    lastModified: match.lastModified,
  };
}

export function matchCuratedResources(
  rawEntries: WebDavRawEntry[],
  share: ValidatedShareConfig,
): {
  validatedEntries: ValidatedWebDavEntry[];
  resources: ResolvedCatalogResource[];
} {
  const dedupedByPath = new Map<string, ValidatedWebDavEntry>();

  for (const entry of rawEntries) {
    const validated = validateWebDavHref(entry.href, share);
    if (!validated.ok) continue;
    dedupedByPath.set(validated.rawPath, {
      ...entry,
      rawPath: validated.rawPath,
      directUrl: validated.directUrl,
      segments: validated.segments,
    });
  }

  const validatedEntries = [...dedupedByPath.values()];

  const manualFiles = validatedEntries.filter(
    (e) =>
      !e.isCollection &&
      e.segments.length === 2 &&
      isManualFolder(e.segments[0]),
  );

  const reportFiles = validatedEntries.filter(
    (e) =>
      !e.isCollection &&
      e.segments.length === 2 &&
      isReportsFolder(e.segments[0]),
  );

  const resolvedResources: ResolvedCatalogResource[] = resources.map(
    (resource) => {
      if (resource.category === "manual") {
        const candidates = manualFiles.filter((file) => {
          const leafName = file.segments[1];
          const displayMatches =
            !file.displayname || isMatchingManualFilename(file.displayname);
          return isMatchingManualFilename(leafName) && displayMatches;
        });
        return evaluateResourceCandidate(resource, candidates);
      }

      const expectedFilename = resource.filename;
      if (!expectedFilename) {
        return evaluateResourceCandidate(resource, []);
      }

      const candidates = reportFiles.filter((file) => {
        const leafName = file.segments[1];
        const displayMatches =
          !file.displayname ||
          isMatchingReportFilename(file.displayname, expectedFilename);
        return (
          isMatchingReportFilename(leafName, expectedFilename) && displayMatches
        );
      });
      return evaluateResourceCandidate(resource, candidates);
    },
  );

  return {
    validatedEntries,
    resources: resolvedResources,
  };
}

async function sendPropfind(
  url: string,
  depth: "1" | "infinity",
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<{ status: number; xml: string }> {
  const response = await fetchImpl(url, {
    method: "PROPFIND",
    headers: {
      Depth: depth,
      "Content-Type": "application/xml; charset=utf-8",
      Accept: "application/xml, text/xml;q=0.9",
    },
    body: PROPFIND_XML_BODY,
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
  });

  const text = await response.text();
  return { status: response.status, xml: text };
}

export async function discoverShareResources(
  share: ValidatedShareConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<{
  validatedEntries: ValidatedWebDavEntry[];
  resources: ResolvedCatalogResource[];
}> {
  const collectedRawEntries: WebDavRawEntry[] = [];
  let needDepth1Root = false;

  const infResult = await sendPropfind(
    share.davRootUrl,
    "infinity",
    share.requestTimeoutMs,
    fetchImpl,
  );

  if (infResult.status === 207) {
    const parsed = parseMultiStatusXml(infResult.xml);
    collectedRawEntries.push(...parsed);
  } else if ([400, 403, 405, 501].includes(infResult.status)) {
    needDepth1Root = true;
  } else {
    throw new Error(
      `پاسخ نامعتبر از سرویس WebDAV دریافت شد (کد وضعیت ${infResult.status}).`,
    );
  }

  if (needDepth1Root) {
    const rootResult = await sendPropfind(
      share.davRootUrl,
      "1",
      share.requestTimeoutMs,
      fetchImpl,
    );
    if (rootResult.status !== 207) {
      throw new Error(
        `فراخوانی PROPFIND ریشه اشتراک ناموفق بود (کد وضعیت ${rootResult.status}).`,
      );
    }
    collectedRawEntries.push(...parseMultiStatusXml(rootResult.xml));
  }

  // Check if manual or reports collection folders need Depth: 1 traversal
  const currentValidated = collectedRawEntries
    .map((entry) => {
      const v = validateWebDavHref(entry.href, share);
      return v.ok ? { ...entry, ...v } : null;
    })
    .filter((v): v is ValidatedWebDavEntry & { ok: true } => v !== null);

  const relevantFolders = currentValidated.filter(
    (entry) =>
      entry.isCollection &&
      entry.segments.length === 1 &&
      (isManualFolder(entry.segments[0]) || isReportsFolder(entry.segments[0])),
  );

  for (const folder of relevantFolders) {
    const folderName = folder.segments[0];
    const hasChildrenAlready = currentValidated.some(
      (entry) =>
        entry.segments.length >= 2 && entry.segments[0] === folderName,
    );
    if (!hasChildrenAlready) {
      const subResult = await sendPropfind(
        folder.directUrl,
        "1",
        share.requestTimeoutMs,
        fetchImpl,
      );
      if (subResult.status === 207) {
        collectedRawEntries.push(...parseMultiStatusXml(subResult.xml));
      } else {
        throw new Error(
          `خواندن پوشه «${folderName}» در WebDAV ناموفق بود (کد وضعیت ${subResult.status}).`,
        );
      }
    }
  }

  return matchCuratedResources(collectedRawEntries, share);
}

export async function verifyDirectFileHead(
  directUrl: string,
  share: ValidatedShareConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<
  | {
      ok: true;
      contentType: string;
      contentLength: number | null;
      contentDisposition: string | null;
    }
  | { ok: false; status: number | null; message: string }
> {
  const validated = validateWebDavHref(directUrl, share);
  if (!validated.ok) {
    return {
      ok: false,
      status: null,
      message: "آدرس مستقیم فایل نامعتبر است.",
    };
  }

  try {
    const res = await fetchImpl(validated.directUrl, {
      method: "HEAD",
      redirect: "manual",
      signal: AbortSignal.timeout(share.requestTimeoutMs),
    });

    if (res.status !== 200) {
      return {
        ok: false,
        status: res.status,
        message: "فایل درخواستی در سرور مبدا در دسترس نیست.",
      };
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!isPdfMimeType(contentType)) {
      return {
        ok: false,
        status: res.status,
        message: "نوع محتوای بازگشتی از سرور مبدا PDF معتبر نیست.",
      };
    }

    const rawLength = res.headers.get("content-length");
    const contentLength =
      rawLength && /^[0-9]+$/.test(rawLength) ? Number(rawLength) : null;
    if (contentLength !== null && contentLength <= 0) {
      return {
        ok: false,
        status: res.status,
        message: "اندازه فایل در سرور مبدا نامعتبر است.",
      };
    }

    const contentDisposition = res.headers.get("content-disposition");
    return {
      ok: true,
      contentType: "application/pdf",
      contentLength,
      contentDisposition,
    };
  } catch {
    return {
      ok: false,
      status: null,
      message:
        "ارتباط با سرور مخزن فایل برقرار نشد. لطفاً چند لحظه دیگر دوباره تلاش کنید.",
    };
  }
}
