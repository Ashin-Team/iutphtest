import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export type ValidatedShareConfig = {
  shareOrigin: string;
  shareHost: string;
  shareToken: string;
  davRootPath: string;
  davRootUrl: string;
  cacheTtlSeconds: number;
  requestTimeoutMs: number;
};

export type AppConfig = {
  nodeEnv: string;
  host: string;
  port: number;
  publicSiteOrigin: string | null;
  configured: boolean;
  configError: string | null;
  share: ValidatedShareConfig | null;
};

export type LoadConfigOptions = {
  env?: Record<string, string | undefined>;
  cwd?: string;
  ignoreDotEnv?: boolean;
  allowInsecureTestHttp?: boolean;
};

export function parseDotEnvContent(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function readMergedEnv(options: LoadConfigOptions): Record<string, string | undefined> {
  const baseEnv = options.env ?? process.env;
  const disableDotEnv =
    options.ignoreDotEnv || baseEnv.IUTBOX_DISABLE_DOTENV === "1";
  const merged: Record<string, string | undefined> = {};

  if (!disableDotEnv) {
    const envPath = resolve(options.cwd ?? process.cwd(), ".env");
    if (existsSync(envPath)) {
      try {
        const parsed = parseDotEnvContent(readFileSync(envPath, "utf8"));
        for (const [k, v] of Object.entries(parsed)) {
          merged[k] = v;
        }
      } catch {
        // Ignore unreadable .env and rely on process.env
      }
    }
  }

  for (const [k, v] of Object.entries(baseEnv)) {
    if (v !== undefined) {
      merged[k] = v;
    }
  }
  return merged;
}

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (!raw || !raw.trim()) return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

export function validateShareUrl(
  rawShareUrl: string,
  options: {
    cacheTtlSeconds: number;
    requestTimeoutMs: number;
    allowInsecureTestHttp?: boolean;
  },
): { ok: true; value: ValidatedShareConfig } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawShareUrl.trim());
  } catch {
    return {
      ok: false,
      error: "قالب آدرس اشتراک IUTBox نامعتبر است.",
    };
  }

  const allowedProtocols = options.allowInsecureTestHttp
    ? ["https:", "http:"]
    : ["https:"];
  if (!allowedProtocols.includes(parsed.protocol)) {
    return {
      ok: false,
      error: "آدرس اشتراک IUTBox باید از پروتکل امن HTTPS استفاده کند.",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: "آدرس اشتراک نباید شامل اطلاعات کاربری یا رمز عبور در URL باشد.",
    };
  }

  if (parsed.search || parsed.hash) {
    return {
      ok: false,
      error: "آدرس اشتراک نباید شامل پارامترهای اضافی یا قطعه آدرس باشد.",
    };
  }

  if (
    parsed.pathname.includes("..") ||
    parsed.pathname.includes("\\") ||
    decodeURIComponent(parsed.pathname).includes("..")
  ) {
    return {
      ok: false,
      error: "مسیر آدرس اشتراک نامعتبر است.",
    };
  }

  const match = parsed.pathname.match(
    /^\/(?:index\.php\/)?s\/([A-Za-z0-9]{8,64})\/?$/,
  );
  if (!match) {
    return {
      ok: false,
      error: "مسیر اشتراک باید در قالب استاندارد لینک اشتراک عمومی Nextcloud باشد.",
    };
  }

  const shareToken = match[1];
  const shareOrigin = parsed.origin;
  const shareHost = parsed.host;
  const davRootPath = `/public.php/dav/files/${shareToken}/`;
  const davRootUrl = `${shareOrigin}${davRootPath}`;

  return {
    ok: true,
    value: {
      shareOrigin,
      shareHost,
      shareToken,
      davRootPath,
      davRootUrl,
      cacheTtlSeconds: options.cacheTtlSeconds,
      requestTimeoutMs: options.requestTimeoutMs,
    },
  };
}

export function loadConfig(options: LoadConfigOptions = {}): AppConfig {
  const env = readMergedEnv(options);
  const nodeEnv = (env.NODE_ENV ?? "production").trim() || "production";
  const host = (env.HOST ?? "127.0.0.1").trim() || "127.0.0.1";
  const port = parsePositiveInt(env.PORT, 3001, 0, 65535);
  const cacheTtlSeconds = parsePositiveInt(
    env.IUTBOX_CACHE_TTL_SECONDS,
    600,
    5,
    86400,
  );
  const requestTimeoutMs = parsePositiveInt(
    env.IUTBOX_REQUEST_TIMEOUT_MS,
    8000,
    500,
    60000,
  );

  let publicSiteOrigin: string | null = null;
  const rawPublicSite = (env.PUBLIC_SITE_URL ?? "").trim();
  if (rawPublicSite) {
    try {
      const siteUrl = new URL(rawPublicSite);
      if (
        (siteUrl.protocol === "https:" || siteUrl.protocol === "http:") &&
        !siteUrl.username &&
        !siteUrl.password
      ) {
        publicSiteOrigin = siteUrl.origin;
      }
    } catch {
      publicSiteOrigin = null;
    }
  }

  const rawShareUrl = (env.IUTBOX_SHARE_URL ?? "").trim();
  if (!rawShareUrl) {
    return {
      nodeEnv,
      host,
      port,
      publicSiteOrigin,
      configured: false,
      configError: null,
      share: null,
    };
  }

  const validation = validateShareUrl(rawShareUrl, {
    cacheTtlSeconds,
    requestTimeoutMs,
    allowInsecureTestHttp:
      options.allowInsecureTestHttp ||
      env.IUTBOX_ALLOW_INSECURE_TEST_HTTP === "1",
  });

  if (!validation.ok) {
    return {
      nodeEnv,
      host,
      port,
      publicSiteOrigin,
      configured: false,
      configError: validation.error,
      share: null,
    };
  }

  return {
    nodeEnv,
    host,
    port,
    publicSiteOrigin,
    configured: true,
    configError: null,
    share: validation.value,
  };
}
