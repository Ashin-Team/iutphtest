/**
 * Reusable Course Detail Page Engine
 *
 * Provides a unified course presentation, category filtering,
 * course-scoped search, and asynchronous download handling
 * for all 11 curated courses in the IUT Physics Library.
 *
 * All 11 curated courses feature lazy-loaded 3D visualization modules
 * with static SVG fallbacks; unrecognized slugs fall back to a text-only layout.
 * Visual scene selection and lifecycle are driven by the course presentation registry.
 */

import {
  resources,
  CATEGORY_LABELS,
  normalize,
  type CuratedResource,
  type ResourceCategory,
} from "./catalog.js";
import { type Course } from "./collections.js";
import {
  getCoursePresentation,
} from "./coursePresentation.js";
import type { CourseVisualScene } from "./courseVisuals/types.js";
import {
  fetchAllAvailability,
  getCachedAvailability,
  checkSingleDownload,
  triggerHiddenDownload,
  setupDownloadErrorListener,
  renderDownloadButtonHtml,
  getActiveCheckingId,
  setActiveCheckingId,
  clearActiveCheckingId,
} from "./downloadManager.js";
import { cancelReveals } from "./motion.js";
import {
  escapeHtml,
  formatBadge,
  formatBytes,
  icon,
  toPersianNumber,
} from "./uiUtils.js";

export class CoursePageView {
  private readonly course: Course;
  private readonly container: HTMLElement;
  private activeVisual: CourseVisualScene | null = null;
  private selectedCategory: string = "all";
  private localQuery: string = "";
  private checkingResourceId: string | null = null;
  private disposed = false;
  private downloadErrorUnbind: (() => void) | null = null;
  private popstateHandler: (() => void) | null = null;
  private anchorTimers: number[] = [];

  constructor(course: Course, container: HTMLElement) {
    this.course = course;
    this.container = container;
  }

  public async mount(): Promise<void> {
    document.title = `${this.course.title} | کتابخانه فیزیک`;

    // Read initial category parameter from URL
    const params = new URLSearchParams(window.location.search);
    this.selectedCategory = params.get("category") || "all";

    // Build static HTML skeleton immediately
    this.container.innerHTML = this.buildPageHtml();

    // Attach event listeners for local search, categories, and downloads
    this.attachEvents();

    // RENDER CORE RESOURCE CATALOG IMMEDIATELY (Non-blocking)
    this.renderCatalog();

    // Trigger async availability check in the background
    void this.loadAvailability();

    // Handle deep-link anchor scroll/highlight if fragment is present
    this.handleInitialAnchor();

    // Initialize optional 3D visual independently in the background
    void this.initHeroVisual();
  }

  private buildPageHtml(): string {
    const pres = getCoursePresentation(this.course.slug);
    const courseItems = resources.filter(
      (r) => r.courseId === this.course.id && r.published,
    );
    const typeLabel =
      this.course.type === "laboratory" ? "مجموعه آزمایشگاه" : "درس نظری";

    // Optional scientific visualization (configured per course presentation without hardcoding slugs)
    const hasVisual = Boolean(pres.visualLoader);
    const heroClass = hasVisual ? `course-hero course-hero-${this.course.slug}` : "course-hero course-hero-text";

    const stageHtml = hasVisual
      ? `
        <div class="course-hero-stage" aria-hidden="true" data-motion="loading" data-ready="false">
          ${pres.fallbackSvg || ""}
        </div>
      `
      : "";

    return `
      <main id="main" class="course-page">
        <div class="container">
          <nav class="breadcrumb" aria-label="مسیر صفحه">
            <a href="./index.html">خانه</a>
            <span aria-hidden="true">‹</span>
            <span aria-current="page">${escapeHtml(this.course.title)}</span>
          </nav>
        </div>

        <!-- Course Hero Section -->
        <section class="${heroClass}" aria-label="معرفی ${escapeHtml(this.course.title)}">
          <div class="container course-hero-inner">
            <div class="course-hero-copy">
              <span class="badge">${escapeHtml(typeLabel)} — ${toPersianNumber(courseItems.length)} منبع آموزشی</span>
              <h1>${escapeHtml(this.course.title)}</h1>
              <p class="course-lead">${escapeHtml(pres.lead)}</p>
              ${pres.secondary ? `<p class="course-secondary">${escapeHtml(pres.secondary)}</p>` : ""}
              <div class="course-hero-actions">
                <a class="button primary" href="#catalog-section">
                  مشاهده فایل‌ها (${toPersianNumber(courseItems.length)}) ${icon("arrowDown")}
                </a>
              </div>
            </div>
            ${stageHtml}
            ${hasVisual && pres.visualDescription ? `<p class="sr-only course-visual-description">${escapeHtml(pres.visualDescription)}</p>` : ""}
          </div>
        </section>

        <!-- Course Resources Catalog -->
        <section class="course-catalog-section" id="catalog-section">
          <div class="container">
            <div class="course-section-header">
              <div class="section-title-wrap">
                <h2>منابع ${escapeHtml(this.course.shortTitle)}</h2>
              </div>
              <span class="course-file-count">${toPersianNumber(courseItems.length)} منبع آموزشی</span>
            </div>

            <!-- Scoped Course Controls -->
            <div class="course-controls" aria-label="فیلتر و جست‌وجوی منابع دوره">
              <div class="course-categories" role="group" aria-label="دسته‌بندی منابع" id="course-categories">
                <!-- Dynamically generated categories -->
              </div>
              <div class="course-search-wrap">
                ${icon("search")}
                <label class="sr-only" for="course-local-search">جست‌وجو در منابع ${escapeHtml(this.course.title)}</label>
                <input type="search" id="course-local-search" placeholder="جست‌وجو در عناوین و فایل‌های این دوره..." autocomplete="off">
              </div>
            </div>

            <!-- Feedback Alert / Toast -->
            <div id="course-download-feedback" class="download-feedback" role="status" aria-live="polite" hidden></div>

            <!-- Catalog Items -->
            <div id="course-catalog-items"></div>
            <p class="sr-only" id="course-results-status" role="status"></p>
          </div>
        </section>
      </main>
    `;
  }

  private async initHeroVisual(): Promise<void> {
    const stage = this.container.querySelector<HTMLElement>(".course-hero-stage");
    if (!stage) return;

    const pres = getCoursePresentation(this.course.slug);
    if (pres.visualLoader) {
      try {
        const mod = await pres.visualLoader();
        if (this.disposed) return;
        const visual = (await (mod as { initCourseVisual: (c: HTMLElement) => Promise<CourseVisualScene> }).initCourseVisual(stage));
        if (this.disposed) {
          visual.dispose();
          return;
        }
        this.activeVisual = visual;
      } catch (err) {
        if (this.disposed) return;
        stage.setAttribute("data-motion", "static");
        stage.setAttribute("data-ready", "true");
        stage.setAttribute(
          "data-visual-error",
          err instanceof Error ? err.message : String(err),
        );
        console.error(
          `[coursePage] Failed to initialize visual for ${this.course.slug}:`,
          err,
        );
        const fallback = stage.querySelector<HTMLElement>(".course-static-fallback");
        if (fallback) fallback.removeAttribute("hidden");
      }
    }
  }

  private attachEvents(): void {
    const searchInput = this.container.querySelector<HTMLInputElement>(
      "#course-local-search",
    );
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        this.localQuery = searchInput.value;
        cancelReveals();
        this.renderCatalog();
      });
    }

    const categoriesEl = this.container.querySelector<HTMLElement>(
      "#course-categories",
    );
    if (categoriesEl) {
      categoriesEl.addEventListener("click", (e) => {
        const target = e.target as HTMLElement | null;
        const btn = target?.closest<HTMLButtonElement>("button[data-category]");
        if (!btn || !btn.dataset.category) return;
        this.selectedCategory = btn.dataset.category;
        this.syncUrl();
        cancelReveals();
        this.renderCatalog();
      });
    }

    // Catalog click for downloads and reset
    const catalogEl = this.container.querySelector<HTMLElement>(
      "#course-catalog-items",
    );
    if (catalogEl) {
      catalogEl.addEventListener("click", (e) => {
        const target = e.target as HTMLElement | null;
        const resetBtn = target?.closest<HTMLButtonElement>("#course-reset");
        if (resetBtn) {
          this.localQuery = "";
          this.selectedCategory = "all";
          const input = this.container.querySelector<HTMLInputElement>(
            "#course-local-search",
          );
          if (input) input.value = "";
          this.syncUrl();
          cancelReveals();
          this.renderCatalog();
          return;
        }

        const btn = target?.closest<HTMLButtonElement>(
          "button.download[data-id], button.download[data-download-id]",
        );
        if (!btn || btn.disabled) return;
        const id = btn.dataset.id || btn.dataset.downloadId;
        if (id) {
          void this.handleDownload(id);
        }
      });
    }

    // Global download error listener
    this.downloadErrorUnbind = setupDownloadErrorListener((msg) => {
      this.showFeedback(msg, "error");
    });

    // Popstate support
    this.popstateHandler = () => {
      if (this.disposed) return;
      const p = new URLSearchParams(window.location.search);
      this.selectedCategory = p.get("category") || "all";
      this.renderCatalog();
    };
    window.addEventListener("popstate", this.popstateHandler);
  }

  private syncUrl(): void {
    const url = new URL(window.location.href);
    url.searchParams.set("course", this.course.slug);
    if (this.selectedCategory && this.selectedCategory !== "all") {
      url.searchParams.set("category", this.selectedCategory);
    } else {
      url.searchParams.delete("category");
    }
    window.history.replaceState(null, "", url.toString());
  }

  private renderCategories(): void {
    const categoriesEl = this.container.querySelector<HTMLElement>(
      "#course-categories",
    );
    if (!categoriesEl) return;

    const courseResources = resources.filter(
      (r) => r.courseId === this.course.id && r.published,
    );
    const existingCats = new Set<ResourceCategory>();
    for (const r of courseResources) {
      existingCats.add(r.category);
    }

    if (!existingCats.has(this.selectedCategory as ResourceCategory)) {
      this.selectedCategory = "all";
    }

    let html = `<button data-category="all" aria-pressed="${String(this.selectedCategory === "all")}">همه <span>${toPersianNumber(courseResources.length)}</span></button>`;

    const order: ResourceCategory[] = [
      "manual",
      "report",
      "lecture",
      "assignment",
      "exam",
      "textbook",
      "solution",
      "supplementary",
    ];

    for (const cat of order) {
      if (!existingCats.has(cat)) continue;
      const count = courseResources.filter((r) => r.category === cat).length;
      const label = CATEGORY_LABELS[cat] || cat;
      const isPressed = this.selectedCategory === cat;
      html += `<button data-category="${cat}" aria-pressed="${String(isPressed)}">${escapeHtml(label)} <span>${toPersianNumber(count)}</span></button>`;
    }

    categoriesEl.innerHTML = html;
  }

  private renderCatalog(): void {
    this.renderCategories();

    const catalogEl = this.container.querySelector<HTMLElement>(
      "#course-catalog-items",
    );
    if (!catalogEl) return;

    const normQuery = normalize(this.localQuery);
    const matches = resources.filter((r) => {
      if (!r.published || r.courseId !== this.course.id) return false;
      if (this.selectedCategory !== "all" && r.category !== this.selectedCategory)
        return false;
      if (!normQuery) return true;
      const target = normalize(
        `${r.title} ${r.filename} ${r.subgroup ?? ""} ${CATEGORY_LABELS[r.category] ?? ""}`,
      );
      return target.includes(normQuery);
    });

    const manuals = matches.filter((r) => r.category === "manual");
    const others = matches.filter((r) => r.category !== "manual");

    let catalogHtml = "";

    if (manuals.length > 0) {
      catalogHtml += `
        <section class="resource-section manuals">
          <div class="list-heading">
            <h2>دستورکار آزمایشگاه</h2>
            <span>${toPersianNumber(manuals.length)} منبع</span>
          </div>
          <div class="manual-list">
            ${manuals
              .map((r) => {
                const catLabel = CATEGORY_LABELS[r.category] || "دستورکار";
                const subgroupHtml =
                  r.subgroup && r.subgroup !== catLabel
                    ? `<span class="resource-subgroup">${escapeHtml(r.subgroup)}</span>`
                    : "";
                return `
                <article class="manual resource" id="resource-${r.id}" data-id="${r.id}">
                  <div class="manual-title">
                    <span class="icon-tile">${icon("book")}</span>
                    <div>
                      <div class="resource-meta-top">
                        <span class="resource-category">${catLabel}</span>
                        ${formatBadge(r.extension)}
                        <span class="resource-size">${formatBytes(r.sizeBytes)}</span>
                        ${subgroupHtml}
                      </div>
                      <h3>${escapeHtml(r.title)}</h3>
                      <div class="filename"><bdi dir="ltr">${escapeHtml(r.filename)}</bdi></div>
                    </div>
                  </div>
                  ${this.getDownloadButton(r)}
                </article>`;
              })
              .join("")}
          </div>
        </section>`;
    }

    if (others.length > 0) {
      let sectionTitle =
        this.course.type === "theory"
          ? "فایل‌ها و منابع آموزشی درس"
          : "فایل‌ها و گزارشکارهای آزمایشگاه";
      if (this.selectedCategory === "report") sectionTitle = "گزارشکارهای آزمایشگاه";
      else if (this.selectedCategory === "lecture")
        sectionTitle = "جزوات و درسنامه‌های آموزشی";
      else if (this.selectedCategory === "textbook") sectionTitle = "کتب مرجع";
      else if (this.selectedCategory === "solution") sectionTitle = "حل‌المسائل‌ها";
      else if (this.selectedCategory === "assignment") sectionTitle = "تکالیف درسی";
      else if (this.selectedCategory === "exam") sectionTitle = "نمونه سؤالات آزمون";

      catalogHtml += `
        <section class="resource-section reports">
          <div class="list-heading">
            <h2>${sectionTitle}</h2>
            <span>${toPersianNumber(others.length)} منبع</span>
          </div>
          <div class="report-list">
            <div class="table-heading">
              <span>ردیف</span>
              <span>عنوان آزمایش / منبع</span>
              <span>نام اصلی فایل</span>
              <span>دانلود</span>
            </div>
            ${others
              .map((r, index) => {
                const rowNum = toPersianNumber(index + 1).padStart(2, "۰");
                const iconName =
                  r.category === "lecture" || r.category === "textbook"
                    ? "book"
                    : "document";
                return `
                  <article class="report-row resource" id="resource-${r.id}" data-id="${r.id}">
                    <span class="row-number">${rowNum}</span>
                    <div class="report-title-cell">
                      <h3>${icon(iconName)}<span>${escapeHtml(r.title)}</span></h3>
                      <div class="report-tags">
                        ${formatBadge(r.extension)}
                        <span class="resource-size">${formatBytes(r.sizeBytes)}</span>
                        ${r.subgroup ? `<span class="resource-subgroup">${escapeHtml(r.subgroup)}</span>` : ""}
                        ${!r.published && r.requiresReview ? `<span class="review-badge" title="نیاز به بازبینی دسترسی پیش از انتشار رسمی">نیازمند بازبینی</span>` : ""}
                      </div>
                    </div>
                    <div class="filename"><bdi dir="ltr">${escapeHtml(r.filename)}</bdi></div>
                    ${this.getDownloadButton(r)}
                  </article>`;
              })
              .join("")}
          </div>
        </section>`;
    }

    if (matches.length === 0) {
      catalogHtml = `
        <section class="empty">
          <span class="icon-tile">${icon("search")}</span>
          <h2>فایلی با این مشخصات یافت نشد</h2>
          <p>کلیدواژه جست‌وجو، دسته‌بندی یا دوره انتخابی را تغییر دهید.</p>
          <button class="button secondary" id="course-reset" type="button">پاک کردن فیلترها و جست‌وجو</button>
        </section>`;
    }

    catalogEl.innerHTML = catalogHtml;

    const statusEl = this.container.querySelector("#course-results-status");
    if (statusEl) {
      statusEl.textContent = `${toPersianNumber(matches.length)} منبع یافت شد`;
    }
  }

  private getDownloadButton(r: CuratedResource): string {
    const isChecking = getActiveCheckingId() === r.id;
    const avail = getCachedAvailability(r.id);
    return renderDownloadButtonHtml(r, isChecking, avail);
  }

  private updateDownloadsInDom(): void {
    const rows = Array.from(this.container.querySelectorAll<HTMLElement>(".resource"));
    for (const row of rows) {
      const id = row.dataset.id;
      if (!id) continue;
      const resource = resources.find((item) => item.id === id);
      const btn = row.querySelector(".download") as HTMLButtonElement | null;
      if (!resource || !btn) continue;
      const isChecking = getActiveCheckingId() === id;
      const avail = getCachedAvailability(id);

      const template = document.createElement("template");
      template.innerHTML = renderDownloadButtonHtml(resource, isChecking, avail);
      const next = template.content.firstElementChild as HTMLButtonElement;
      if (!next || btn.outerHTML === next.outerHTML) continue;

      const btnAttrs = Array.from(btn.attributes) as Attr[];
      for (const attr of btnAttrs) btn.removeAttribute(attr.name);
      const nextAttrs = Array.from(next.attributes) as Attr[];
      for (const attr of nextAttrs) btn.setAttribute(attr.name, attr.value);
      btn.innerHTML = next.innerHTML;
    }
  }

  private async loadAvailability(): Promise<void> {
    try {
      await fetchAllAvailability();
    } catch {
      // Safe fallback: allow subsequent retry without breaking page
    } finally {
      if (!this.disposed) {
        this.updateDownloadsInDom();
      }
    }
  }

  private async handleDownload(id: string): Promise<void> {
    const r = resources.find((item) => item.id === id);
    if (!r || !r.published) return;
    if (getActiveCheckingId() !== null) return;

    setActiveCheckingId(id);
    this.checkingResourceId = id;

    try {
      this.showFeedback(`در حال بررسی و آماده‌سازی دانلود «${r.title}»...`, "info");
      this.updateDownloadsInDom();
      const check = await checkSingleDownload(id);
      if (this.disposed) return;

      if (check.ok && check.available) {
        this.showFeedback(check.message || `دانلود «${r.title}» آغاز شد.`, "info");
        triggerHiddenDownload(id, check.downloadPath);
      } else {
        this.showFeedback(
          check.message || "امکان دانلود این فایل در حال حاضر فراهم نیست. لطفاً دوباره تلاش کنید.",
          "error",
        );
      }
    } catch {
      if (!this.disposed) {
        this.showFeedback(
          "خطا در برقراری ارتباط با سرور کتابخانه. لطفاً دوباره تلاش کنید.",
          "error",
        );
      }
    } finally {
      clearActiveCheckingId(id);
      this.checkingResourceId = null;
      try {
        if (!this.disposed) {
          this.updateDownloadsInDom();
          this.restoreFocus(id);
        }
      } catch {
        // ignore DOM error on unmounted view
      }
    }
  }

  private restoreFocus(id: string): void {
    const btn = this.container.querySelector<HTMLButtonElement>(
      `button.download[data-id="${id}"]:not(:disabled), button.download[data-download-id="${id}"]:not(:disabled)`,
    );
    btn?.focus({ preventScroll: true });
  }

  private showFeedback(message: string, tone: "info" | "error" = "info"): void {
    const el = this.container.querySelector<HTMLElement>("#course-download-feedback");
    if (!el) return;
    el.textContent = message;
    el.dataset.tone = tone;
    el.setAttribute("role", tone === "error" ? "alert" : "status");
    el.removeAttribute("hidden");
    el.hidden = false;
  }

  private handleInitialAnchor(): void {
    const hash = window.location.hash;
    if (!hash || !/^#resource-[A-Za-z0-9_-]+$/.test(hash)) return;
    const targetId = hash.slice(1);

    const timer1 = window.setTimeout(() => {
      if (this.disposed) return;
      const el = document.getElementById(targetId);
      if (el) {
        const prefersReduced =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "center" });
        el.classList.add("resource-anchor-highlight");
        const timer2 = window.setTimeout(() => {
          if (this.disposed) return;
          el.classList.remove("resource-anchor-highlight");
        }, 3000);
        this.anchorTimers.push(timer2);
      }
    }, 200);
    this.anchorTimers.push(timer1);
  }

  public dispose(): void {
    this.disposed = true;
    for (const t of this.anchorTimers) {
      clearTimeout(t);
    }
    this.anchorTimers = [];
    if (this.popstateHandler) {
      window.removeEventListener("popstate", this.popstateHandler);
      this.popstateHandler = null;
    }
    if (this.checkingResourceId !== null) {
      clearActiveCheckingId(this.checkingResourceId);
      this.checkingResourceId = null;
    }
    if (this.activeVisual) {
      this.activeVisual.dispose();
      this.activeVisual = null;
    }
    if (this.downloadErrorUnbind) {
      this.downloadErrorUnbind();
      this.downloadErrorUnbind = null;
    }
  }
}

export function renderInvalidCourseError(container: HTMLElement, slug: string): void {
  document.title = "دوره یافت نشد | کتابخانه فیزیک";
  container.innerHTML = `
    <main id="main" class="course-page error-page">
      <div class="container">
        <section class="empty">
          <span class="icon-tile">${icon("book")}</span>
          <h2>دوره آموزشی مورد نظر یافت نشد</h2>
          <p>شناسه دوره <code>${escapeHtml(slug)}</code> در کاتالوگ دوره‌های دانشکده فیزیک موجود نیست.</p>
          <div class="empty-action">
            <a href="./index.html#courses" class="button primary">
              مشاهده فهرست تمام دوره‌ها
            </a>
          </div>
        </section>
      </div>
    </main>
  `;
}
