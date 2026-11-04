/**
 * Reusable Course Detail Page Engine
 *
 * Provides a unified course presentation, category filtering,
 * course-scoped search, and asynchronous download handling
 * for all 11 curated courses in the IUT Physics Library.
 *
 * Only Optics Laboratory (lab-optics) mounts the 3D scientific scene.
 * All other courses use a clean, focused, text-only academic layout.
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
  type CoursePresentation,
} from "./coursePresentation.js";
import type { CourseVisualScene } from "./courseVisuals/types.js";
import {
  fetchAllAvailability,
  getCachedAvailability,
  checkSingleDownload,
  triggerHiddenDownload,
  setupDownloadErrorListener,
  renderDownloadButtonHtml,
  type ResourceRuntimeState,
} from "./downloadManager.js";
import { cancelReveals } from "./motion.js";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}


function number(n: number): string {
  const digits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(n).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let val = bytes;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i++;
  }
  return `${number(Math.round(val))} ${units[i]}`;
}

function formatBadge(ext: string): string {
  const clean = ext.replace(/^\./, "").toUpperCase();
  return `<span class="format-badge format-${clean.toLowerCase()}">${clean}</span>`;
}

const icons: Record<string, string> = {
  arrow: "M5 12h14M12 5l7 7-7 7",
  search: "M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z",
  document: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6",
  flask: "M10 2v7.31L4.14 18.2A2 2 0 0 0 5.8 21h12.4a2 2 0 0 0 1.66-2.8L14 9.31V2M8.5 2h7M7 14h10",
  atom: "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z",
};

const icon = (name: string): string =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.document}"/></svg>`;

export class CoursePageView {
  private readonly course: Course;
  private readonly container: HTMLElement;
  private activeVisual: CourseVisualScene | null = null;
  private selectedCategory: string = "all";
  private localQuery: string = "";
  private checkingResourceId: string | null = null;
  private disposed = false;
  private downloadErrorUnbind: (() => void) | null = null;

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
    const typeIcon = this.course.type === "laboratory" ? "flask" : "atom";

    // Topic chips (if any)
    const topicsHtml =
      pres.topics && pres.topics.length > 0
        ? `<div class="course-topics" aria-label="مباحث کلیدی دوره">
            ${pres.topics
              .map((t) => `<span class="topic-pill">${escapeHtml(t)}</span>`)
              .join("")}
          </div>`
        : "";

    // Differentiate Optics (bespoke 3D hero) from other courses (clean text-only header)
    const isOptics = this.course.slug === "lab-optics";
    const heroClass = isOptics ? "course-hero course-hero-optics" : "course-hero course-hero-text";

    const stageHtml = isOptics
      ? `
        <div class="course-hero-stage" aria-hidden="true" data-motion="loading" data-ready="false">
          ${this.buildOpticsFallbackSvg()}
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
              <span class="badge">
                <span class="dot"></span>
                ${escapeHtml(typeLabel)} · ${number(courseItems.length)} منبع آموزشی
              </span>
              <h1>${escapeHtml(this.course.title)}</h1>
              <p class="course-lead">${escapeHtml(pres.lead)}</p>
              ${pres.secondary ? `<p class="course-secondary">${escapeHtml(pres.secondary)}</p>` : ""}
              ${topicsHtml}
              <div class="course-hero-actions">
                <a class="button primary" href="#catalog-section">
                  مشاهده فایل‌ها (${number(courseItems.length)}) ${icon("arrow")}
                </a>
              </div>
            </div>
            ${stageHtml}
          </div>
        </section>

        <!-- Course Resources Catalog -->
        <section class="course-catalog-section" id="catalog-section">
          <div class="container">
            <div class="course-section-header">
              <div class="section-title-wrap">
                <span class="eyebrow">${icon(typeIcon)} مخزن منابع</span>
                <h2>منابع ${escapeHtml(this.course.shortTitle)}</h2>
              </div>
              <span class="course-file-count">
                <span class="dot"></span>${number(courseItems.length)} فایل در دسترس
              </span>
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

  private buildOpticsFallbackSvg(): string {
    return `
      <div class="course-static-fallback" hidden>
        <svg viewBox="0 0 600 400" fill="none" xmlns="http://www.w3.org/2000/svg" class="fallback-diagram" aria-hidden="true">
          <circle cx="300" cy="200" r="160" fill="url(#optics-glow)" opacity="0.16"/>
          <g stroke="#56d8f5" stroke-width="1.2" opacity="0.25">
            <circle cx="240" cy="160" r="40" stroke-dasharray="4 4"/>
            <circle cx="240" cy="160" r="80"/>
            <circle cx="240" cy="160" r="120" stroke-dasharray="6 6"/>
            <circle cx="240" cy="160" r="160"/>
            <circle cx="240" cy="240" r="40" stroke-dasharray="4 4"/>
            <circle cx="240" cy="240" r="80"/>
            <circle cx="240" cy="240" r="120" stroke-dasharray="6 6"/>
            <circle cx="240" cy="240" r="160"/>
          </g>
          <line x1="240" y1="110" x2="240" y2="152" stroke="#c8bea8" stroke-width="3" stroke-linecap="round"/>
          <line x1="240" y1="168" x2="240" y2="232" stroke="#c8bea8" stroke-width="3" stroke-linecap="round"/>
          <line x1="240" y1="248" x2="240" y2="290" stroke="#c8bea8" stroke-width="3" stroke-linecap="round"/>
          <line x1="480" y1="90" x2="480" y2="310" stroke="#1f2736" stroke-width="6"/>
          <line x1="480" y1="185" x2="480" y2="215" stroke="#56d8f5" stroke-width="5" opacity="0.9"/>
          <line x1="480" y1="155" x2="480" y2="175" stroke="#56d8f5" stroke-width="4" opacity="0.6"/>
          <line x1="480" y1="225" x2="480" y2="245" stroke="#56d8f5" stroke-width="4" opacity="0.6"/>
          <line x1="480" y1="130" x2="480" y2="145" stroke="#56d8f5" stroke-width="3" opacity="0.3"/>
          <line x1="480" y1="255" x2="480" y2="270" stroke="#56d8f5" stroke-width="3" opacity="0.3"/>
          <defs>
            <radialGradient id="optics-glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(300 200) rotate(90) scale(160)">
              <stop stop-color="#56d8f5" stop-opacity="0.8"/>
              <stop offset="1" stop-color="#0e131e" stop-opacity="0"/>
            </radialGradient>
          </defs>
        </svg>
      </div>
    `;
  }

  private async initHeroVisual(): Promise<void> {
    const stage = this.container.querySelector<HTMLElement>(".course-hero-stage");
    if (!stage) return;

    const pres = getCoursePresentation(this.course.slug);
    if (pres.visualKind === "optics-3d" && pres.visualLoader) {
      try {
        const mod = await pres.visualLoader();
        if (this.disposed) return;
        const visual = (await mod.initCourseVisual(stage)) as CourseVisualScene;
        if (this.disposed) {
          visual.dispose();
          return;
        }
        this.activeVisual = visual;
      } catch {
        if (this.disposed) return;
        stage.setAttribute("data-motion", "static");
        stage.setAttribute("data-ready", "true");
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

        const btn = target?.closest<HTMLButtonElement>("button.download[data-id]");
        if (!btn || btn.disabled) return;
        const id = btn.dataset.id;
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
    window.addEventListener("popstate", () => {
      const p = new URLSearchParams(window.location.search);
      this.selectedCategory = p.get("category") || "all";
      this.renderCatalog();
    });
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

    let html = `<button data-category="all" aria-pressed="${String(this.selectedCategory === "all")}">همه <span>${number(courseResources.length)}</span></button>`;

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
      html += `<button data-category="${cat}" aria-pressed="${String(isPressed)}">${escapeHtml(label)} <span>${number(count)}</span></button>`;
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
            <span>${number(manuals.length)} منبع</span>
          </div>
          <div class="manual-list">
            ${manuals
              .map(
                (r) => `
                <article class="manual resource" id="resource-${r.id}" data-id="${r.id}">
                  <div class="manual-title">
                    <span class="icon-tile">${icon("book")}</span>
                    <div>
                      <div class="resource-meta-top">
                        <span class="resource-category">${CATEGORY_LABELS[r.category] || "دستورکار"}</span>
                        ${formatBadge(r.extension)}
                        <span class="resource-size">${formatBytes(r.sizeBytes)}</span>
                        ${r.subgroup ? `<span class="resource-subgroup">${escapeHtml(r.subgroup)}</span>` : ""}
                      </div>
                      <h3>${escapeHtml(r.title)}</h3>
                      <div class="filename"><bdi dir="ltr">${escapeHtml(r.filename)}</bdi></div>
                    </div>
                  </div>
                  ${this.getDownloadButton(r)}
                </article>`,
              )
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
            <span>${number(others.length)} منبع</span>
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
                const rowNum = number(index + 1).padStart(2, "۰");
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
  }

  private getDownloadButton(r: CuratedResource): string {
    const isChecking = this.checkingResourceId === r.id;
    const avail = getCachedAvailability(r.id);
    const state: ResourceRuntimeState | undefined = avail
      ? {
          available: avail.available,
          status: avail.status,
          message: avail.message || "",
        }
      : undefined;
    return renderDownloadButtonHtml(r, isChecking, state);
  }

  private updateDownloadsInDom(): void {
    const rows = Array.from(this.container.querySelectorAll<HTMLElement>(".resource"));
    for (const row of rows) {
      const id = row.dataset.id;
      if (!id) continue;
      const resource = resources.find((item) => item.id === id);
      const btn = row.querySelector(".download") as HTMLButtonElement | null;
      if (!resource || !btn) continue;
      const isChecking = this.checkingResourceId === id;
      const avail = getCachedAvailability(id);
      const state: ResourceRuntimeState | undefined = avail
        ? {
            available: avail.available,
            status: avail.status,
            message: avail.message || "",
          }
        : undefined;

      const template = document.createElement("template");
      template.innerHTML = renderDownloadButtonHtml(resource, isChecking, state);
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
    if (this.checkingResourceId === id) return;

    this.checkingResourceId = id;
    this.showFeedback(`در حال بررسی و آماده‌سازی دانلود «${r.title}»...`, "info");
    this.updateDownloadsInDom();

    try {
      const check = await checkSingleDownload(id);
      if (this.disposed) return;

      if (check.ok && check.available) {
        this.showFeedback(check.message || `دانلود «${r.title}» آغاز شد.`, "info");
        triggerHiddenDownload(id);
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
      if (!this.disposed) {
        this.checkingResourceId = null;
        this.updateDownloadsInDom();
        // Restore focus if button is still enabled
        const btn = this.container.querySelector<HTMLButtonElement>(
          `button.download[data-id="${id}"]:not(:disabled)`,
        );
        btn?.focus({ preventScroll: true });
      }
    }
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

    setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        const prefersReduced =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "center" });
        el.classList.add("resource-anchor-highlight");
        setTimeout(() => el.classList.remove("resource-anchor-highlight"), 3000);
      }
    }, 200);
  }

  public dispose(): void {
    this.disposed = true;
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
          <div style="margin-top: 20px;">
            <a href="./index.html#courses" class="button primary">
              مشاهده فهرست تمام دوره‌ها
            </a>
          </div>
        </section>
      </div>
    </main>
  `;
}
