/**
 * Shared Download Manager and Availability Controller
 *
 * Centralizes download verification, availability checks,
 * hidden-iframe dispatch, and user feedback across course
 * detail pages and the compatibility catalog.
 */

import type { CuratedResource } from "./catalog.js";

export type DownloadAvailability = {
  available: boolean;
  latencyMs?: number;
  lastChecked?: string;
  error?: string;
};

export type ResourceRuntimeState = {
  available: boolean;
  status: string;
  message: string;
};

export type ApiResourceItem = {
  id: string;
  available?: boolean;
  availabilityLatencyMs?: number;
  lastChecked?: string;
};

// Global cache for availability to prevent redundant network queries
const availabilityCache = new Map<string, DownloadAvailability>();
let availabilityPromise: Promise<Record<string, DownloadAvailability>> | null = null;

/**
 * Fetch availability for all published resources once
 */
export async function fetchAllAvailability(): Promise<Record<string, DownloadAvailability>> {
  if (availabilityPromise) return availabilityPromise;

  availabilityPromise = (async () => {
    try {
      const res = await fetch("/api/resources", {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { ok?: boolean; resources: ApiResourceItem[] };
      const map: Record<string, DownloadAvailability> = {};
      if (Array.isArray(data.resources)) {
        for (const item of data.resources) {
          const avail: DownloadAvailability = {
            available: item.available ?? false,
            latencyMs: item.availabilityLatencyMs,
            lastChecked: item.lastChecked,
          };
          map[item.id] = avail;
          availabilityCache.set(item.id, avail);
        }
      }
      return map;
    } catch (err) {
      console.warn("[downloadManager] Failed to fetch /api/resources availability:", err);
      return {};
    }
  })();

  return availabilityPromise;
}

export function getCachedAvailability(resourceId: string): DownloadAvailability | undefined {
  return availabilityCache.get(resourceId);
}

/**
 * Check single resource availability via /api/download/:id/check
 */
export async function checkSingleDownload(resourceId: string): Promise<{
  ok: boolean;
  available: boolean;
  status?: string;
  message?: string;
}> {
  try {
    const res = await fetch(`/api/download/${encodeURIComponent(resourceId)}/check`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      return { ok: false, available: false, status: "http_error", message: `HTTP ${res.status}` };
    }
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      available?: boolean;
      status?: string;
      message?: string;
    } | null;

    const avail: DownloadAvailability = {
      available: data?.available === true,
      error: data?.message,
    };
    availabilityCache.set(resourceId, avail);

    return {
      ok: Boolean(data?.ok),
      available: Boolean(data?.available),
      status: data?.status,
      message: data?.message,
    };
  } catch (err) {
    return { ok: false, available: false, message: (err as Error).message };
  }
}

/**
 * Trigger browser download via hidden iframe
 */
export function triggerHiddenDownload(resourceId: string): void {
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
  frame.src = `/api/download/${encodeURIComponent(resourceId)}`;
}

/**
 * Attach global postMessage error listener for download errors
 */
export function setupDownloadErrorListener(
  onError: (message: string, resourceId?: string) => void,
): () => void {
  const handler = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.type === "physics-library:download-error") {
      onError(event.data.message || "خطا در دریافت فایل از سامانه ابری دانشکده.", event.data.resourceId);
    }
  };

  window.addEventListener("message", handler);
  return () => window.removeEventListener("message", handler);
}

/**
 * Generate standardized HTML for download action button
 */
export function renderDownloadButtonHtml(
  resource: { id: string; title: string },
  isChecking: boolean,
  state?: ResourceRuntimeState,
): string {
  if (isChecking) {
    return `<button class="button download checking" type="button" data-id="${resource.id}" data-download-id="${resource.id}" disabled aria-busy="true" title="در حال بررسی فایل..." aria-label="در حال آماده‌سازی دانلود ${resource.title}"><span class="download-spinner"></span><span>بررسی...</span></button>`;
  }

  if (state?.available) {
    return `<button class="button download primary" type="button" data-id="${resource.id}" data-download-id="${resource.id}" title="دانلود ${resource.title}" aria-label="دانلود ${resource.title}"><span>دانلود</span></button>`;
  }

  if (
    state &&
    (state.status === "missing" ||
      state.status === "ambiguous" ||
      state.status === "invalid_mime")
  ) {
    const reason = state.message || "این فایل در حال حاضر در دسترس نیست";
    return `<button class="button download" type="button" data-id="${resource.id}" data-download-id="${resource.id}" disabled title="${reason}" aria-label="دانلود ${resource.title}؛ ناموجود"><span>ناموجود</span></button>`;
  }

  return `<button class="button download" type="button" data-id="${resource.id}" data-download-id="${resource.id}" disabled title="دانلود به‌زودی" aria-label="دانلود ${resource.title}؛ به‌زودی"><span>به‌زودی</span></button>`;
}
