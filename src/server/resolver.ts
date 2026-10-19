import { resources, type ResourceCategory } from "../catalog.js";
import type { AppConfig } from "./config.js";
import {
  discoverShareResources,
  verifyDirectFileHead,
  type ResolvedCatalogResource,
  type ResourceAvailabilityStatus,
} from "./webdav.js";

export type PublicResourceItem = {
  id: string;
  courseId: string;
  category: ResourceCategory;
  available: boolean;
  status: ResourceAvailabilityStatus;
  sizeBytes: number | null;
  mimeType: string | null;
  message: string;
};

export type PublicResourcesResponse = {
  ok: boolean;
  configured: boolean;
  upstreamAvailable: boolean;
  message: string | null;
  resources: PublicResourceItem[];
};

export type CheckDownloadResult = {
  httpStatus: number;
  body: {
    ok: boolean;
    id: string;
    available: boolean;
    status: ResourceAvailabilityStatus | "unknown_id";
    downloadPath: string | null;
    sizeBytes: number | null;
    mimeType: string | null;
    message: string;
  };
};

export type ResolveRedirectResult =
  | {
      ok: true;
      httpStatus: 302;
      id: string;
      location: string;
    }
  | {
      ok: false;
      httpStatus: number;
      id: string;
      status: ResourceAvailabilityStatus | "unknown_id";
      message: string;
    };

type CacheState = {
  fetchedAtMs: number;
  resourcesById: Map<string, ResolvedCatalogResource>;
};

export class ResourceResolver {
  private readonly config: AppConfig;
  private readonly fetchImpl: typeof fetch;
  private cache: CacheState | null = null;
  private inflight: Promise<CacheState> | null = null;
  private readonly headVerifiedAt = new Map<string, number>();
  private lastError: string | null = null;

  constructor(config: AppConfig, fetchImpl: typeof fetch = fetch) {
    this.config = config;
    this.fetchImpl = fetchImpl;
  }

  public clearCache(): void {
    this.cache = null;
    this.headVerifiedAt.clear();
  }

  private buildFallbackList(
    status: "unconfigured" | "upstream_error",
    message: string,
  ): PublicResourceItem[] {
    return resources
      .filter((r) => r.published)
      .map((r) => ({
        id: r.id,
        courseId: r.courseId,
        category: r.category,
        available: false,
        status,
        sizeBytes: null,
        mimeType: null,
        message,
      }));
  }

  private async ensureCatalog(forceRefresh = false): Promise<CacheState> {
    if (!this.config.configured || !this.config.share) {
      throw new Error(
        this.config.configError ??
          "سرویس مخزن فایل پیکربندی نشده است.",
      );
    }

    const now = Date.now();
    const ttlMs = this.config.share.cacheTtlSeconds * 1000;
    if (!forceRefresh && this.cache && now - this.cache.fetchedAtMs < ttlMs) {
      return this.cache;
    }

    if (this.inflight) {
      return this.inflight;
    }

    const share = this.config.share;
    this.inflight = (async () => {
      try {
        const discovered = await discoverShareResources(share, this.fetchImpl);
        const map = new Map<string, ResolvedCatalogResource>();
        for (const item of discovered.resources) {
          map.set(item.id, item);
        }
        const nextState: CacheState = {
          fetchedAtMs: Date.now(),
          resourcesById: map,
        };
        this.cache = nextState;
        this.lastError = null;
        return nextState;
      } catch (err) {
        this.lastError =
          err instanceof Error
            ? err.message
            : "خطا در دریافت اطلاعات از مخزن فایل.";
        throw err;
      } finally {
        this.inflight = null;
      }
    })();

    return this.inflight;
  }

  public async getHealth(): Promise<{
    ok: boolean;
    configured: boolean;
    upstreamReachable: boolean;
    cacheAgeSeconds: number | null;
    availableCount: number;
    totalCurated: number;
    message: string;
  }> {
    const publishedCount = resources.filter((r) => r.published).length;
    if (!this.config.configured || !this.config.share) {
      return {
        ok: true,
        configured: false,
        upstreamReachable: false,
        cacheAgeSeconds: null,
        availableCount: 0,
        totalCurated: publishedCount,
        message:
          this.config.configError ??
          "آدرس اشتراک مخزن فایل هنوز تنظیم نشده است.",
      };
    }

    try {
      const state = await this.ensureCatalog(false);
      const availableCount = [...state.resourcesById.values()].filter(
        (r) => r.available,
      ).length;
      const cacheAgeSeconds = Math.max(
        0,
        Math.floor((Date.now() - state.fetchedAtMs) / 1000),
      );
      return {
        ok: true,
        configured: true,
        upstreamReachable: true,
        cacheAgeSeconds,
        availableCount,
        totalCurated: publishedCount,
        message: "سرویس آماده است.",
      };
    } catch {
      return {
        ok: true,
        configured: true,
        upstreamReachable: false,
        cacheAgeSeconds: null,
        availableCount: 0,
        totalCurated: publishedCount,
        message:
          "ارتباط با مخزن فایل در حال حاضر برقرار نیست؛ صفحه کتابخانه فعال است.",
      };
    }
  }

  public async getResourcesStatus(): Promise<PublicResourcesResponse> {
    if (!this.config.configured || !this.config.share) {
      const msg =
        this.config.configError ?? "دانلود به‌زودی فعال می‌شود.";
      return {
        ok: true,
        configured: false,
        upstreamAvailable: false,
        message: this.config.configError,
        resources: this.buildFallbackList("unconfigured", msg),
      };
    }

    try {
      const state = await this.ensureCatalog(false);
      const publicItems: PublicResourceItem[] = resources
        .filter((r) => r.published)
        .map((r) => {
          const resolved = state.resourcesById.get(r.id);
          if (!resolved) {
            return {
              id: r.id,
              courseId: r.courseId,
              category: r.category,
              available: false,
              status: "missing",
              sizeBytes: null,
              mimeType: null,
              message: "این فایل در مخزن یافت نشد.",
            };
          }
          return {
            id: resolved.id,
            courseId: resolved.courseId,
            category: resolved.category,
            available: resolved.available,
            status: resolved.status,
            sizeBytes: resolved.sizeBytes,
            mimeType: resolved.mimeType,
            message: resolved.message,
          };
        });

      return {
        ok: true,
        configured: true,
        upstreamAvailable: true,
        message: null,
        resources: publicItems,
      };
    } catch {
      const msg =
        "ارتباط با سرور مخزن فایل برقرار نشد. لطفاً چند لحظه دیگر دوباره تلاش کنید.";
      return {
        ok: true,
        configured: true,
        upstreamAvailable: false,
        message: msg,
        resources: this.buildFallbackList("upstream_error", msg),
      };
    }
  }

  private async verifyAndResolveResource(id: string): Promise<
    | {
        ok: true;
        resource: ResolvedCatalogResource;
      }
    | {
        ok: false;
        httpStatus: number;
        status: ResourceAvailabilityStatus | "unknown_id";
        message: string;
      }
  > {
    const known = resources.find((r) => r.id === id && r.published);
    if (!known) {
      return {
        ok: false,
        httpStatus: 404,
        status: "unknown_id",
        message: "منبع درخواستی در فهرست کتابخانه وجود ندارد.",
      };
    }

    if (!this.config.configured || !this.config.share) {
      return {
        ok: false,
        httpStatus: 503,
        status: "unconfigured",
        message:
          this.config.configError ??
          "سرویس دانلود در حال حاضر پیکربندی نشده است.",
      };
    }

    let state: CacheState;
    try {
      state = await this.ensureCatalog(false);
    } catch {
      return {
        ok: false,
        httpStatus: 503,
        status: "upstream_error",
        message:
          "ارتباط با سرور مخزن فایل برقرار نشد. لطفاً چند لحظه دیگر دوباره تلاش کنید.",
      };
    }

    const resolved = state.resourcesById.get(id);
    if (!resolved || !resolved.available || !resolved.directUrl) {
      const status = resolved?.status ?? "missing";
      const httpStatus =
        status === "ambiguous" ? 409 : status === "invalid_mime" ? 422 : 404;
      return {
        ok: false,
        httpStatus,
        status,
        message:
          resolved?.message ??
          "این فایل در حال حاضر برای دانلود در دسترس نیست.",
      };
    }

    // Verify file HEAD (cached briefly for 15 seconds so /check + /download don't double-HEAD)
    const now = Date.now();
    const lastHead = this.headVerifiedAt.get(id) ?? 0;
    if (now - lastHead > 15_000) {
      const headCheck = await verifyDirectFileHead(
        resolved.directUrl,
        this.config.share,
        this.fetchImpl,
        known.extension,
      );
      if (!headCheck.ok) {
        this.clearCache();
        const isNotFound = headCheck.status === 404;
        return {
          ok: false,
          httpStatus: isNotFound ? 404 : 503,
          status: isNotFound ? "missing" : "upstream_error",
          message: headCheck.message,
        };
      }
      this.headVerifiedAt.set(id, now);
    }

    return {
      ok: true,
      resource: resolved,
    };
  }

  public async checkResourceDownload(id: string): Promise<CheckDownloadResult> {
    const check = await this.verifyAndResolveResource(id);
    if (!check.ok) {
      return {
        httpStatus: check.httpStatus,
        body: {
          ok: false,
          id,
          available: false,
          status: check.status,
          downloadPath: null,
          sizeBytes: null,
          mimeType: null,
          message: check.message,
        },
      };
    }

    return {
      httpStatus: 200,
      body: {
        ok: true,
        id: check.resource.id,
        available: true,
        status: "available",
        downloadPath: `/api/download/${encodeURIComponent(check.resource.id)}`,
        sizeBytes: check.resource.sizeBytes,
        mimeType: check.resource.mimeType,
        message: `دانلود «${check.resource.title}» آغاز شد.`,
      },
    };
  }

  public async resolveResourceRedirect(
    id: string,
  ): Promise<ResolveRedirectResult> {
    const check = await this.verifyAndResolveResource(id);
    if (!check.ok || !check.resource.directUrl) {
      return {
        ok: false,
        httpStatus: check.ok ? 503 : check.httpStatus,
        id,
        status: check.ok ? "upstream_error" : check.status,
        message: check.ok
          ? "آدرس دانلود فایل در دسترس نیست."
          : check.message,
      };
    }

    return {
      ok: true,
      httpStatus: 302,
      id: check.resource.id,
      location: check.resource.directUrl,
    };
  }
}
