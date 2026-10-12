import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { loadConfig, type AppConfig } from "./config.js";
import { ResourceResolver } from "./resolver.js";

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

function sendJson(
  req: IncomingMessage,
  res: ServerResponse,
  statusCode: number,
  payload: unknown,
): void {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body, "utf8"),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "no-referrer",
  });
  if (req.method === "HEAD") {
    res.end();
  } else {
    res.end(body);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function serializeJsonForHtmlScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/'/g, "\\u0027")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function sendIframeErrorPage(
  req: IncomingMessage,
  res: ServerResponse,
  statusCode: number,
  message: string,
): void {
  const payloadJson = serializeJsonForHtmlScript({
    type: "physics-library:download-error",
    message,
  });
  const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>خطا در دانلود</title></head><body><p>${escapeHtml(message)}</p><script>try{if(window.parent&&window.parent!==window){window.parent.postMessage(${payloadJson},window.location.origin);}}catch(e){}</script></body></html>`;
  res.writeHead(statusCode, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": Buffer.byteLength(html, "utf8"),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "no-referrer",
  });
  if (req.method === "HEAD") {
    res.end();
  } else {
    res.end(html);
  }
}

export async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse,
  resolver: ResourceResolver,
): Promise<boolean> {
  const rawUrl = req.url ?? "/";
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl, "http://127.0.0.1");
  } catch {
    return false;
  }

  const pathname = parsedUrl.pathname;
  if (pathname !== "/api" && !pathname.startsWith("/api/")) {
    return false;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(req, res, 405, {
      ok: false,
      message: "متد درخواست مجاز نیست.",
    });
    return true;
  }

  if (pathname === "/api/health") {
    const health = await resolver.getHealth();
    sendJson(req, res, 200, health);
    return true;
  }

  if (pathname === "/api/resources") {
    const status = await resolver.getResourcesStatus();
    sendJson(req, res, 200, status);
    return true;
  }

  const checkMatch = pathname.match(/^\/api\/download\/([^/]+)\/check$/);
  if (checkMatch) {
    let id = "";
    try {
      id = decodeURIComponent(checkMatch[1]);
    } catch {
      sendJson(req, res, 400, {
        ok: false,
        available: false,
        status: "unknown_id",
        message: "شناسه منبع نامعتبر است.",
      });
      return true;
    }

    const result = await resolver.checkResourceDownload(id);
    sendJson(req, res, result.httpStatus, result.body);
    return true;
  }

  const downloadMatch = pathname.match(/^\/api\/download\/([^/]+)$/);
  if (downloadMatch) {
    let id = "";
    try {
      id = decodeURIComponent(downloadMatch[1]);
    } catch {
      sendJson(req, res, 400, {
        ok: false,
        available: false,
        status: "unknown_id",
        message: "شناسه منبع نامعتبر است.",
      });
      return true;
    }

    const result = await resolver.resolveResourceRedirect(id);
    if (result.ok) {
      res.writeHead(result.httpStatus, {
        Location: result.location,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Referrer-Policy": "no-referrer",
      });
      res.end();
      return true;
    }

    const isIframeRequest =
      req.headers["sec-fetch-dest"] === "iframe" ||
      parsedUrl.searchParams.get("iframe") === "1";
    const acceptHeader = String(req.headers.accept ?? "");
    if (isIframeRequest && acceptHeader.includes("text/html")) {
      sendIframeErrorPage(req, res, result.httpStatus, result.message);
      return true;
    }

    sendJson(req, res, result.httpStatus, {
      ok: false,
      id,
      available: false,
      status: result.status,
      message: result.message,
    });
    return true;
  }

  sendJson(req, res, 404, {
    ok: false,
    message: "مسیر API مورد نظر یافت نشد.",
  });
  return true;
}

async function handleStaticRequest(
  req: IncomingMessage,
  res: ServerResponse,
  distDir: string,
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(req, res, 405, {
      ok: false,
      message: "متد درخواست مجاز نیست.",
    });
    return;
  }

  let pathname = "/";
  try {
    pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
  } catch {
    sendJson(req, res, 400, { ok: false, message: "آدرس نامعتبر است." });
    return;
  }

  let decodedPathname: string;
  try {
    decodedPathname = decodeURIComponent(pathname);
  } catch {
    sendJson(req, res, 400, { ok: false, message: "آدرس نامعتبر است." });
    return;
  }

  if (decodedPathname.includes("\0") || decodedPathname.includes("\\")) {
    sendJson(req, res, 400, { ok: false, message: "آدرس نامعتبر است." });
    return;
  }

  let relativeTarget = decodedPathname;
  if (relativeTarget === "/" || relativeTarget === "") {
    relativeTarget = "/index.html";
  } else if (relativeTarget === "/library") {
    relativeTarget = "/library.html";
  }

  const rootResolved = resolve(distDir);
  const candidatePath = resolve(rootResolved, "." + relativeTarget);

  if (
    candidatePath !== rootResolved &&
    !candidatePath.startsWith(rootResolved + sep)
  ) {
    sendJson(req, res, 403, { ok: false, message: "دسترسی غیرمجاز." });
    return;
  }

  try {
    const fileStat = await stat(candidatePath);
    if (!fileStat.isFile()) {
      sendJson(req, res, 404, {
        ok: false,
        message: "صفحه یا فایل مورد نظر یافت نشد.",
      });
      return;
    }

    const ext = extname(candidatePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
    const isImmutableAsset =
      relativeTarget.startsWith("/assets/") && ext !== ".html";
    const cacheControl = isImmutableAsset
      ? "public, max-age=31536000, immutable"
      : "no-cache";

    const content = await readFile(candidatePath);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": content.byteLength,
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "no-referrer",
    });
    if (req.method === "HEAD") {
      res.end();
    } else {
      res.end(content);
    }
  } catch {
    sendJson(req, res, 404, {
      ok: false,
      message: "صفحه یا فایل مورد نظر یافت نشد.",
    });
  }
}

export function createAppServer(options: {
  config?: AppConfig;
  resolver?: ResourceResolver;
  fetchImpl?: typeof fetch;
  distDir?: string;
} = {}): {
  server: Server;
  config: AppConfig;
  resolver: ResourceResolver;
} {
  const config = options.config ?? loadConfig();
  const resolver =
    options.resolver ?? new ResourceResolver(config, options.fetchImpl);
  const distDir = options.distDir ?? resolve(process.cwd(), "dist");

  const server = createServer(async (req, res) => {
    try {
      const handled = await handleApiRequest(req, res, resolver);
      if (handled) return;
      await handleStaticRequest(req, res, distDir);
    } catch {
      if (!res.headersSent) {
        sendJson(req, res, 500, {
          ok: false,
          message: "خطای داخلی سرور رخ داده است.",
        });
      } else {
        res.end();
      }
    }
  });

  return { server, config, resolver };
}
