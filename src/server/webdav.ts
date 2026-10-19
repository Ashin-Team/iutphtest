import {
  normalize,
  resources,
  type CuratedResource,
  type ResourceCategory,
} from "../catalog.js";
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
  courseId: string;
  title: string;
  category: ResourceCategory;
  catalogFilename: string | null;
  relativePath: string;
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

export const ALLOWED_MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

export function isAllowedMimeType(
  extension: string,
  contentType: string | null,
): boolean {
  if (!contentType) return false;
  const baseMime = contentType.split(";")[0].trim().toLowerCase();
  const ext = extension.toLowerCase();
  const expected = ALLOWED_MIME_BY_EXT[ext];
  return expected !== undefined && baseMime === expected;
}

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

function evaluateResourceCandidate(
  resource: CuratedResource,
  candidates: ValidatedWebDavEntry[],
): ResolvedCatalogResource {
  if (!resource.published) {
    return {
      id: resource.id,
      courseId: resource.courseId,
      title: resource.title,
      category: resource.category,
      catalogFilename: resource.filename,
      relativePath: resource.relativePath,
      available: false,
      status: "missing",
      message: "این منبع در حال حاضر منتشر نشده است.",
      resolvedFilename: null,
      sizeBytes: null,
      mimeType: null,
      rawHref: null,
      directUrl: null,
      etag: null,
      lastModified: null,
    };
  }

  if (candidates.length === 0) {
    return {
      id: resource.id,
      courseId: resource.courseId,
      title: resource.title,
      category: resource.category,
      catalogFilename: resource.filename,
      relativePath: resource.relativePath,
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
      courseId: resource.courseId,
      title: resource.title,
      category: resource.category,
      catalogFilename: resource.filename,
      relativePath: resource.relativePath,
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
  const validExtension = leafName
    .toLowerCase()
    .endsWith(resource.extension.toLowerCase());
  const validMime = isAllowedMimeType(resource.extension, match.contentType);
  const validSize = match.contentLength !== null && match.contentLength > 0;

  if (!validExtension || !validMime || !validSize) {
    return {
      id: resource.id,
      courseId: resource.courseId,
      title: resource.title,
      category: resource.category,
      catalogFilename: resource.filename,
      relativePath: resource.relativePath,
      available: false,
      status: "invalid_mime",
      message: "فایل مخزن دارای نوع محتوا یا فرمت معتبر نیست.",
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
    courseId: resource.courseId,
    title: resource.title,
    category: resource.category,
    catalogFilename: resource.filename,
    relativePath: resource.relativePath,
    available: true,
    status: "available",
    message: "آماده دانلود",
    resolvedFilename: leafName,
    sizeBytes: match.contentLength,
    mimeType: match.contentType,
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

  // Group candidate files by decoded relative path (exact segments joined by "/")
  const filesByRelativePath = new Map<string, ValidatedWebDavEntry[]>();

  for (const entry of validatedEntries) {
    if (entry.isCollection) continue;
    const relPath = entry.segments.join("/");
    const existing = filesByRelativePath.get(relPath) ?? [];
    existing.push(entry);
    filesByRelativePath.set(relPath, existing);
  }

  const resolvedResources: ResolvedCatalogResource[] = resources.map(
    (resource) => {
      const candidates = filesByRelativePath.get(resource.relativePath) ?? [];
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
  const visitedDirectoryPaths = new Set<string>();

  let infinitySucceeded = false;
  let needDepth1Fallback = false;

  const infResult = await sendPropfind(
    share.davRootUrl,
    "infinity",
    share.requestTimeoutMs,
    fetchImpl,
  );

  if (infResult.status === 207) {
    const parsed = parseMultiStatusXml(infResult.xml);
    collectedRawEntries.push(...parsed);
    infinitySucceeded = true;
  } else if ([400, 403, 405, 501].includes(infResult.status)) {
    needDepth1Fallback = true;
  } else {
    throw new Error(
      `پاسخ نامعتبر از سرویس WebDAV دریافت شد (کد وضعیت ${infResult.status}).`,
    );
  }

  let needRecursiveExploration = needDepth1Fallback;

  if (infinitySucceeded) {
    const validated: ValidatedWebDavEntry[] = [];
    for (const e of collectedRawEntries) {
      const v = validateWebDavHref(e.href, share);
      if (v.ok) {
        validated.push({ ...e, ...v });
      }
    }

    for (const entry of validated) {
      if (entry.isCollection) {
        visitedDirectoryPaths.add(entry.rawPath);
      }
    }

    const maxDepth = Math.max(0, ...validated.map((e) => e.segments.length));
    const collectionsPresent = validated.filter(
      (e) => e.isCollection && e.segments.length > 0,
    );

    // Detect shallow infinity response where collections lack expected files
    const hasUnexpandedCollections = collectionsPresent.some((col) => {
      const colPath = col.segments.join("/");
      const hasChildren = validated.some(
        (e) =>
          !e.isCollection && e.segments.join("/").startsWith(colPath + "/"),
      );
      const expectsResources = resources.some((r) =>
        r.relativePath.startsWith(colPath + "/"),
      );
      return expectsResources && !hasChildren;
    });

    if (maxDepth <= 1 && collectionsPresent.length > 0) {
      needRecursiveExploration = true;
    } else if (hasUnexpandedCollections) {
      needRecursiveExploration = true;
    }
  }

  if (needRecursiveExploration) {
    const queue: string[] = [];

    if (!visitedDirectoryPaths.has(share.davRootPath)) {
      visitedDirectoryPaths.add(share.davRootPath);
      queue.push(share.davRootUrl);
    } else {
      const validated: ValidatedWebDavEntry[] = [];
      for (const e of collectedRawEntries) {
        const v = validateWebDavHref(e.href, share);
        if (v.ok) {
          validated.push({ ...e, ...v });
        }
      }

      for (const entry of validated) {
        if (entry.isCollection) {
          const colPath = entry.segments.join("/");
          const hasChildren = validated.some(
            (e) =>
              e.segments.join("/").startsWith(colPath + "/") &&
              e.segments.length > entry.segments.length,
          );
          if (!hasChildren) {
            queue.push(entry.directUrl);
          }
        }
      }
    }

    const MAX_DIRECTORIES = 150;
    let directoriesVisited = 0;

    while (queue.length > 0 && directoriesVisited < MAX_DIRECTORIES) {
      const dirUrl = queue.shift()!;
      directoriesVisited++;

      const res = await sendPropfind(
        dirUrl,
        "1",
        share.requestTimeoutMs,
        fetchImpl,
      );
      if (res.status === 207) {
        const entries = parseMultiStatusXml(res.xml);
        for (const entry of entries) {
          collectedRawEntries.push(entry);
          const v = validateWebDavHref(entry.href, share);
          if (v.ok && entry.isCollection && v.rawPath !== share.davRootPath) {
            if (!visitedDirectoryPaths.has(v.rawPath)) {
              visitedDirectoryPaths.add(v.rawPath);
              queue.push(v.directUrl);
            }
          }
        }
      } else {
        throw new Error(
          `خواندن پوشه در WebDAV ناموفق بود (کد وضعیت ${res.status}).`,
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
  expectedExtension?: string,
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
    const leafName = validated.segments[validated.segments.length - 1];
    const ext =
      expectedExtension ??
      (leafName.includes(".") ? "." + leafName.split(".").pop() : "");

    if (!isAllowedMimeType(ext, contentType)) {
      return {
        ok: false,
        status: res.status,
        message: "نوع محتوای بازگشتی از سرور مبدا معتبر نیست.",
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
      contentType,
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
