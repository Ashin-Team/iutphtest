/**
 * Shared Download Manager and Availability Controller
 *
 * Centralizes download verification, availability checks,
 * hidden-iframe dispatch, and user feedback across course
 * detail pages and the compatibility catalog.
 */

export type ResourceAvailabilityStatus =
  | "ready"
  | "missing"
  | "ambiguous"
  | "invalid_mime"
  | "unconfigured"
  | "upstream_error"
  | "unknown_id"
  | "network_error"
  | "http_error";

export type DownloadAvailability = {
  available: boolean;
  status: ResourceAvailabilityStatus | string;
  message: string;
  sizeBytes?: number | null;
  mimeType?: string | null;
  downloadPath?: string | null;
  verifiedAt: number;
};

export type ResourceRuntimeState = {
  available: boolean;
  status: string;
  message: string;
};

export type ApiResourceItem = {
  id: string;
  courseId?: string;
  category?: string;
  available?: boolean;
  status?: ResourceAvailabilityStatus | string;
  sizeBytes?: number | null;
  mimeType?: string | null;
  message?: string;
};

export type ApiResourcesResponse = {
  ok?: boolean;
  configured?: boolean;
  upstreamAvailable?: boolean;
  message?: string | null;
  resources?: ApiResourceItem[];
};

export type CheckDownloadResponse = {
  ok: boolean;
  available: boolean;
  status: string;
  message: string;
  downloadPath?: string | null;
  sizeBytes?: number | null;
  mimeType?: string | null;
};

// Global cache for availability to prevent redundant network queries
const availabilityCache = new Map<string, DownloadAvailability>();
let availabilityPromise: Promise<Record<string, DownloadAvailability>> | null = null;
const inFlightChecks = new Map<string, Promise<CheckDownloadResponse>>();
let activeCheckingId: string | null = null;

export function getActiveCheckingId(): string | null {
  return activeCheckingId;
}

export function setActiveCheckingId(id: string | null): void {
  activeCheckingId = id;
}

export function clearActiveCheckingId(id?: string | null): void {
  if (!id || activeCheckingId === id) {
    activeCheckingId = null;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Fetch availability for all published resources once, with safe retry semantics.
 */
export async function fetchAllAvailability(
  forceRefresh = false,
): Promise<Record<string, DownloadAvailability>> {
  if (availabilityPromise && !forceRefresh) return availabilityPromise;

  availabilityPromise = (async () => {
    try {
      const res = await fetch("/api/resources", {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        let errMessage = `HTTP ${res.status}`;
        try {
          const errData = await res.json();
          if (errData && typeof errData.message === "string") {
            errMessage = errData.message;
          }
        } catch {
          // ignore json parse failure
        }
        throw new Error(errMessage);
      }

      const data = (await res.json()) as ApiResourcesResponse;
      if (!data || !Array.isArray(data.resources)) {
        throw new Error("پاسخ سرور در قالب کاتالوگ معتبر نیست.");
      }

      const map: Record<string, DownloadAvailability> = {};
      const now = Date.now();

      for (const item of data.resources) {
        if (!item || !item.id) continue;
        const existing = availabilityCache.get(item.id);
        // If an explicit per-file check was performed recently (within 15s),
        // preserve the newer authoritative status
        if (existing && existing.verifiedAt && now - existing.verifiedAt < 15_000) {
          map[item.id] = existing;
          continue;
        }

        const isAvail = Boolean(item.available);
        const status =
          item.status || (isAvail ? "ready" : (data.configured === false ? "unconfigured" : "missing"));
        const message =
          item.message ||
          (isAvail
            ? "فایل آماده دانلود است."
            : status === "missing"
              ? "این فایل در مخزن یافت نشد."
              : "این فایل در حال حاضر در دسترس نیست.");

        const avail: DownloadAvailability = {
          available: isAvail,
          status,
          message,
          sizeBytes: item.sizeBytes ?? null,
          mimeType: item.mimeType ?? null,
          verifiedAt: now,
        };
        map[item.id] = avail;
        availabilityCache.set(item.id, avail);
      }
      return map;
    } catch (err) {
      // Clear availabilityPromise on failure so future attempts can retry!
      availabilityPromise = null;
      console.warn("[downloadManager] Failed to fetch /api/resources availability:", err);
      throw err;
    }
  })();

  return availabilityPromise;
}

export function getCachedAvailability(resourceId: string): DownloadAvailability | undefined {
  return availabilityCache.get(resourceId);
}

export function setCachedAvailability(
  resourceId: string,
  avail: DownloadAvailability,
): void {
  availabilityCache.set(resourceId, avail);
}

export function clearAvailabilityCache(): void {
  availabilityCache.clear();
  availabilityPromise = null;
  clearActiveCheckingId();
}

/**
 * Check single resource availability via /api/download/:id/check
 * Accurately parses non-2xx responses and preserves authoritative Persian messages.
 */
export async function checkSingleDownload(resourceId: string): Promise<CheckDownloadResponse> {
  // Prevent duplicate concurrent in-flight check requests for the same resource
  const existingInFlight = inFlightChecks.get(resourceId);
  if (existingInFlight) return existingInFlight;

  const checkPromise = (async (): Promise<CheckDownloadResponse> => {
    try {
      const res = await fetch(`/api/download/${encodeURIComponent(resourceId)}/check`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      let data: Record<string, unknown> | null = null;
      try {
        data = (await res.json()) as Record<string, unknown>;
      } catch {
        data = null;
      }

      const now = Date.now();

      if (!res.ok) {
        // Non-2xx response: 404 missing, 409 ambiguous, 422 invalid_mime, 503 upstream_error
        const serverStatus =
          data && typeof data.status === "string"
            ? data.status
            : res.status === 404
              ? "missing"
              : res.status === 409
                ? "ambiguous"
                : res.status === 422
                  ? "invalid_mime"
                  : res.status === 503
                    ? "upstream_error"
                    : "http_error";

        const serverMessage =
          data && typeof data.message === "string" && data.message.trim()
            ? data.message
            : res.status === 503
              ? "ارتباط با سرور مخزن فایل برقرار نشد. لطفاً چند لحظه دیگر دوباره تلاش کنید."
              : res.status === 404
                ? "منبع درخواستی در فهرست کتابخانه وجود ندارد."
                : res.status === 409
                  ? "چندین فایل با نام مشابه در مخزن یافت شد."
                  : res.status === 422
                    ? "قالب فایل درخواستی معتبر نیست."
                    : `خطای سرور (${res.status})`;

        // Update cache for permanent failure statuses only
        if (
          serverStatus === "missing" ||
          serverStatus === "ambiguous" ||
          serverStatus === "invalid_mime"
        ) {
          availabilityCache.set(resourceId, {
            available: false,
            status: serverStatus,
            message: serverMessage,
            verifiedAt: now,
          });
        }

        return {
          ok: false,
          available: false,
          status: serverStatus,
          message: serverMessage,
          downloadPath: null,
        };
      }

      // 2xx response: both ok and available must be true
      const isOk = Boolean(data?.ok);
      const isAvail = Boolean(data?.available);
      const isSuccess = isOk && isAvail;
      const status =
        typeof data?.status === "string" ? data.status : isSuccess ? "ready" : "unconfigured";
      const message =
        typeof data?.message === "string" && data.message.trim()
          ? data.message
          : isSuccess
            ? "فایل برای دانلود آماده است."
            : status === "unconfigured"
              ? "این منبع هنوز در مخزن فایل پیکربندی نشده است."
              : "این فایل در دسترس نیست.";
      const downloadPath =
        isSuccess && typeof data?.downloadPath === "string" && data.downloadPath.startsWith("/api/download")
          ? data.downloadPath
          : isSuccess
            ? `/api/download/${encodeURIComponent(resourceId)}`
            : null;

      if (isSuccess) {
        availabilityCache.set(resourceId, {
          available: true,
          status,
          message,
          downloadPath,
          sizeBytes: typeof data?.sizeBytes === "number" ? data.sizeBytes : null,
          mimeType: typeof data?.mimeType === "string" ? data.mimeType : null,
          verifiedAt: now,
        });
      } else {
        if (
          status === "missing" ||
          status === "ambiguous" ||
          status === "invalid_mime" ||
          status === "unconfigured"
        ) {
          availabilityCache.set(resourceId, {
            available: false,
            status,
            message,
            downloadPath: null,
            sizeBytes: null,
            mimeType: null,
            verifiedAt: now,
          });
        }
      }

      return {
        ok: isSuccess,
        available: isSuccess,
        status,
        message,
        downloadPath,
        sizeBytes: typeof data?.sizeBytes === "number" ? data.sizeBytes : null,
        mimeType: typeof data?.mimeType === "string" ? data.mimeType : null,
      };
    } catch {
      return {
        ok: false,
        available: false,
        status: "network_error",
        message: "خطا در برقراری ارتباط با سرور کتابخانه. لطفاً اتصال شبکه خود را بررسی کرده و دوباره تلاش کنید.",
        downloadPath: null,
      };
    } finally {
      inFlightChecks.delete(resourceId);
    }
  })();

  inFlightChecks.set(resourceId, checkPromise);
  return checkPromise;
}

/**
 * Reuse or create exactly one #download-frame hidden iframe per document.
 */
export function getOrCreateHiddenDownloadFrame(): HTMLIFrameElement {
  let frame = document.querySelector<HTMLIFrameElement>("#download-frame");
  if (!frame) {
    frame = document.createElement("iframe");
    frame.id = "download-frame";
    frame.name = "download-frame";
    frame.hidden = true;
    frame.style.display = "none";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    document.body.appendChild(frame);
  }
  return frame;
}

/**
 * Trigger browser download via hidden iframe
 * Restores explicit iframe=1 marker and cache-busting timestamp
 */
export function triggerHiddenDownload(
  resourceId: string,
  downloadPath?: string | null,
): void {
  const frame = getOrCreateHiddenDownloadFrame();
  const basePath =
    downloadPath &&
    downloadPath.startsWith("/api/download") &&
    !downloadPath.startsWith("/api/download/..") &&
    !downloadPath.startsWith("//")
      ? downloadPath
      : `/api/download/${encodeURIComponent(resourceId)}`;
  const separator = basePath.includes("?") ? "&" : "?";
  frame.src = `${basePath}${separator}iframe=1&ts=${Date.now()}`;
}

/**
 * Attach global postMessage error listener for download errors
 */
export function setupDownloadErrorListener(
  onError: (message: string, resourceId?: string) => void,
): () => void {
  const handler = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    if (
      event.data &&
      typeof event.data === "object" &&
      event.data.type === "physics-library:download-error"
    ) {
      const msg =
        typeof event.data.message === "string" && event.data.message.trim()
          ? event.data.message
          : "خطا در دریافت فایل از سامانه ابری دانشکده.";
      onError(msg, typeof event.data.resourceId === "string" ? event.data.resourceId : undefined);
    }
  };

  window.addEventListener("message", handler);
  return () => window.removeEventListener("message", handler);
}

const downloadIconSvg = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4"/></svg>`;

/**
 * Generate standardized, secure HTML for download action button.
 * Strict HTML escaping for title, id, and reasons.
 * Restores canonical SVG download icon, .download-spinner animation,
 * and quiet .button.download styling (no generic .primary override).
 */
export function renderDownloadButtonHtml(
  resource: { id: string; title: string },
  isChecking: boolean,
  state?: ResourceRuntimeState | DownloadAvailability,
): string {
  const escapedId = escapeHtml(resource.id);
  const escapedTitle = escapeHtml(resource.title);

  if (isChecking) {
    return `<button class="button download checking" type="button" data-id="${escapedId}" data-download-id="${escapedId}" disabled aria-busy="true" title="در حال بررسی فایل..." aria-label="در حال آماده‌سازی دانلود ${escapedTitle}"><span class="download-spinner">${downloadIconSvg}</span><span>بررسی...</span></button>`;
  }

  if (state?.available) {
    return `<button class="button download" type="button" data-id="${escapedId}" data-download-id="${escapedId}" title="دانلود ${escapedTitle}" aria-label="دانلود ${escapedTitle}">${downloadIconSvg}<span>دانلود</span></button>`;
  }

  if (
    state &&
    (state.status === "missing" ||
      state.status === "ambiguous" ||
      state.status === "invalid_mime" ||
      state.status === "unknown_id")
  ) {
    const reason = state.message || "این فایل در حال حاضر در دسترس نیست";
    const escapedReason = escapeHtml(reason);
    return `<button class="button download" type="button" data-id="${escapedId}" data-download-id="${escapedId}" disabled title="${escapedReason}" aria-label="دانلود ${escapedTitle}؛ ناموجود">${downloadIconSvg}<span>ناموجود</span></button>`;
  }

  if (state && (state.status === "upstream_error" || state.status === "network_error")) {
    // Transient error: Keep button enabled as "دانلود" so user can retry immediately
    const reason = state.message || `دانلود ${escapedTitle}`;
    const escapedReason = escapeHtml(reason);
    return `<button class="button download" type="button" data-id="${escapedId}" data-download-id="${escapedId}" title="${escapedReason}" aria-label="دانلود ${escapedTitle}">${downloadIconSvg}<span>دانلود</span></button>`;
  }

  if (state && state.status === "unconfigured") {
    const reason = state.message || "دانلود به‌زودی";
    const escapedReason = escapeHtml(reason);
    return `<button class="button download" type="button" data-id="${escapedId}" data-download-id="${escapedId}" disabled title="${escapedReason}" aria-label="دانلود ${escapedTitle}؛ به‌زودی">${downloadIconSvg}<span>به‌زودی</span></button>`;
  }

  return `<button class="button download" type="button" data-id="${escapedId}" data-download-id="${escapedId}" disabled title="دانلود به‌زودی" aria-label="دانلود ${escapedTitle}؛ به‌زودی">${downloadIconSvg}<span>به‌زودی</span></button>`;
}
