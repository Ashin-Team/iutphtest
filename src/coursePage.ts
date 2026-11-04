/**
 * Reusable Course Page Component
 *
 * Renders any of the 11 course detail pages with consistent typography,
 * borderless course hero, lazy-loaded scientific visualization (Optics pilot)
 * or static fallback, and course-scoped resource catalog discovery.
 */

import {
  resources,
  CATEGORY_LABELS,
  type CuratedResource,
  type ResourceCategory,
  normalize,
} from "./catalog.js";
import { getCourseById, type Course } from "./collections.js";
import { getCoursePresentation } from "./coursePresentation.js";
import type { CourseVisualScene } from "./courseVisuals/types.js";
import { reveal, cancelReveals } from "./motion.js";

type ResourceRuntimeState = {
  available: boolean;
  status: string;
  message: string;
};

const number = (n: number): string => n.toLocaleString("fa-IR");

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${number(bytes)} بایت`;
  if (bytes < 1024 * 1024) {
    const kb = (bytes / 1024).toFixed(1).replace(".", "٫");
    return `${kb} ک.ب`;
  }
  const mb = (bytes / (1024 * 1024)).toFixed(1).replace(".", "٫");
  return `${mb} م.ب`;
}

function formatBadge(ext: string): string {
  const clean = ext.replace(".", "").toUpperCase();
  return `<span class="format-badge format-${clean.toLowerCase()}">${clean}</span>`;
}

const icons: Record<string, string> = {
  arrow: "M19 12H5m6 6-6-6 6-6",
  download: "M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4",
  book: "M12 6c-3-3-7-3-10-2v15c3-1 7-1 10 2m0-15c3-3 7-3 10-2v15c-3-1-7-1-10 2V6",
  document: "M14 2H5v20h14V7l-5-5Zm0 0v5h5M8 12h8M8 16h8",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  flask: "M9 2h6m-5 0v7L4 19q-1 3 2 3h12q3 0 2-3L14 9V2M7 15h10",
  atom: "M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M12 21a9 9 0 0 0 9 -9a9 9 0 0 0 -9 -9a9 9 0 0 0 -9 9a9 9 0 0 0 9 9z",
  check: "M20 6L9 17l-5-5",
};

const icon = (name: string): string =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.document}"/></svg>`;

export class CoursePageView {
  private course: Course;
  private container: HTMLElement;
  private activeVisual: CourseVisualScene | null = null;
  private selectedCategory: string = "all";
  private localQuery: string = "";
  private resourceStates = new Map<string, ResourceRuntimeState>();
  private checkingResourceId: string | null = null;

  constructor(course: Course, container: HTMLElement) {
    this.course = course;
    this.container = container;
  }

  public async mount(): Promise<void> {
    document.title = `${this.course.title} | کتابخانه فیزیک`;

    // Read initial URL category parameter
    const params = new URLSearchParams(window.location.search);
    this.selectedCategory = params.get("category") || "all";

    this.container.innerHTML = this.buildPageHtml();

    // Initialize local search & category interactions
    this.attachEvents();

    // Lazy load scientific 3D visual or render static fallback
    await this.initHeroVisual();

    // Render initial resource catalog
    this.renderCatalog();

    // Fetch availability asynchronously
    void this.loadAvailability();

    // Handle deep-link anchor scroll/highlight
    this.handleInitialAnchor();
  }

  private buildPageHtml(): string {
    const pres = getCoursePresentation(this.course.slug);
    const courseItems = resources.filter(
      (r) => r.courseId === this.course.id && r.published
    );
    const typeLabel =
      this.course.type === "laboratory" ? "مجموعه آزمایشگاه" : "درس نظری";
    const typeIcon = this.course.type === "laboratory" ? "flask" : "atom";

    // Topics chips
    const topicsHtml =
      pres.topics && pres.topics.length > 0
        ? `<div class="course-topics" aria-label="مباحث کلیدی دوره">
            ${pres.topics
              .map((t) => `<span class="topic-pill">${escapeHtml(t)}</span>`)
              .join("")}
          </div>`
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

        <!-- Borderless Course Hero -->
        <section class="course-hero" aria-label="معرفی ${escapeHtml(this.course.title)}">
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
                  مشاهده فایل‌ها و منابع ${icon("arrow")}
                </a>
              </div>
            </div>

            <!-- Stage for 3D visual or scientific fallback -->
            <div class="course-hero-stage" aria-hidden="true" data-motion="loading" data-ready="false">
              ${this.buildStaticFallbackSvg()}
            </div>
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

  private buildStaticFallbackSvg(): string {
    // Elegant SVG fallback depicting optical wave interference fringes
    return `
      <div class="course-static-fallback">
        <svg viewBox="0 0 600 400" fill="none" xmlns="http://www.w3.org/2000/svg" class="fallback-diagram" aria-hidden="true">
          <!-- Background glow -->
          <circle cx="300" cy="200" r="160" fill="url(#optics-glow)" opacity="0.16"/>
          <!-- Wavefront rings from two coherent sources -->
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
          <!-- Coherent source slits -->
          <line x1="240" y1="110" x2="240" y2="152" stroke="#c8bea8" stroke-width="3" stroke-linecap="round"/>
          <line x1="240" y1="168" x2="240" y2="232" stroke="#c8bea8" stroke-width="3" stroke-linecap="round"/>
          <line x1="240" y1="248" x2="240" y2="290" stroke="#c8bea8" stroke-width="3" stroke-linecap="round"/>
          <!-- Detector screen with fringes -->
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
        const visual = (await mod.initCourseVisual(stage)) as CourseVisualScene;
        this.activeVisual = visual;
        // Hide static fallback svg once 3D canvas is mounted
        const fallback = stage.querySelector<HTMLElement>(".course-static-fallback");
        if (fallback) fallback.style.display = "none";
      } catch {
        // Keep static fallback
        stage.setAttribute("data-motion", "static");
        stage.setAttribute("data-ready", "true");
        const fallback = stage.querySelector<HTMLElement>(".course-static-fallback");
        if (fallback) fallback.style.display = "flex";
      }
    } else {
      stage.setAttribute("data-motion", "static");
      stage.setAttribute("data-ready", "true");
      const fallback = stage.querySelector<HTMLElement>(".course-static-fallback");
      if (fallback) fallback.style.display = "flex";
    }
  }

  private attachEvents(): void {
    const searchInput = this.container.querySelector<HTMLInputElement>(
      "#course-local-search"
    );
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        this.localQuery = searchInput.value;
        cancelReveals();
        this.renderCatalog();
      });
    }

    const categoriesEl = this.container.querySelector<HTMLElement>(
      "#course-categories"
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

    // Catalog click for downloads
    const catalogEl = this.container.querySelector<HTMLElement>(
      "#course-catalog-items"
    );
    if (catalogEl) {
      catalogEl.addEventListener("click", (e) => {
        const target = e.target as HTMLElement | null;
        const btn = target?.closest<HTMLButtonElement>(
          "button.download[data-download-id]"
        );
        if (!btn || btn.disabled) return;
        const id = btn.dataset.downloadId;
        if (id) {
          void this.handleDownload(id);
        }
      });
    }

    // Message listener for hidden-iframe download errors
    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin) return;
      const payload = event.data as {
        type?: string;
        id?: string;
        message?: string;
      } | null;
      if (payload?.type === "physics-library:download-error") {
        this.showFeedback(payload.message || "خطا در دریافت فایل از مخزن.", "error");
      }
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
      "#course-categories"
    );
    if (!categoriesEl) return;

    const courseResources = resources.filter(
      (r) => r.courseId === this.course.id && r.published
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
      "#course-catalog-items"
    );
    if (!catalogEl) return;

    const normQuery = normalize(this.localQuery);
    const matches = resources.filter((r) => {
      if (!r.published || r.courseId !== this.course.id) return false;
      if (this.selectedCategory !== "all" && r.category !== this.selectedCategory)
        return false;
      if (!normQuery) return true;
      const target = normalize(
        `${r.title} ${r.filename} ${r.subgroup ?? ""} ${CATEGORY_LABELS[r.category] ?? ""}`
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
                  ${this.downloadButtonHtml(r)}
                </article>`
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
                    ${this.downloadButtonHtml(r)}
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
          <p>کلیدواژه جست‌وجو یا دسته‌بندی انتخابی را تغییر دهید.</p>
          <button class="button secondary" id="course-reset-filters" type="button">
            پاک کردن فیلترها و جست‌وجو
          </button>
        </section>`;
    }

    catalogEl.innerHTML = catalogHtml;

    const statusEl = this.container.querySelector("#course-results-status");
    if (statusEl) {
      statusEl.textContent = `${number(matches.length)} منبع در این دوره یافت شد`;
    }

    // Reset button handler
    const resetBtn = this.container.querySelector("#course-reset-filters");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        this.selectedCategory = "all";
        this.localQuery = "";
        const searchInput = this.container.querySelector<HTMLInputElement>(
          "#course-local-search"
        );
        if (searchInput) searchInput.value = "";
        this.syncUrl();
        cancelReveals();
        this.renderCatalog();
        if (searchInput) searchInput.focus();
      });
    }

    // Trigger reveal transitions
    catalogEl
      .querySelectorAll(".resource-section")
      .forEach((section, i) => reveal(section as HTMLElement, 120 + i * 80, 20));
  }

  private downloadButtonHtml(r: CuratedResource): string {
    if (this.checkingResourceId === r.id) {
      return `<button class="button download checking" type="button" data-download-id="${r.id}" disabled aria-busy="true" title="در حال بررسی فایل..." aria-label="در حال آماده‌سازی دانلود ${escapeHtml(r.title)}"><span class="download-spinner">${icon("download")}</span><span>بررسی...</span></button>`;
    }
    const state = this.resourceStates.get(r.id);
    if (state?.available) {
      return `<button class="button download" type="button" data-download-id="${r.id}" title="دانلود ${escapeHtml(r.title)}" aria-label="دانلود ${escapeHtml(r.title)}">${icon("download")}<span>دانلود</span></button>`;
    }
    if (
      state &&
      (state.status === "missing" ||
        state.status === "ambiguous" ||
        state.status === "invalid_mime")
    ) {
      const reason = state.message || "این فایل در حال حاضر در دسترس نیست";
      return `<button class="button download" type="button" disabled title="${escapeHtml(reason)}" aria-label="دانلود ${escapeHtml(r.title)}؛ ناموجود">${icon("download")}<span>ناموجود</span></button>`;
    }
    return `<button class="button download" type="button" disabled title="دانلود به‌زودی" aria-label="دانلود ${escapeHtml(r.title)}؛ به‌زودی">${icon("download")}<span>به‌زودی</span></button>`;
  }

  private updateDownloadsInDom(): void {
    const catalogEl = this.container.querySelector<HTMLElement>(
      "#course-catalog-items"
    );
    if (!catalogEl) return;

    catalogEl.querySelectorAll<HTMLElement>(".resource").forEach((row) => {
      const resource = resources.find((r) => r.id === row.dataset.id);
      const button = row.querySelector<HTMLButtonElement>(".download");
      if (!resource || !button) return;
      const template = document.createElement("template");
      template.innerHTML = this.downloadButtonHtml(resource);
      const next = template.content.firstElementChild as HTMLButtonElement;
      if (button.outerHTML === next.outerHTML) return;
      for (const attr of Array.from(button.attributes))
        button.removeAttribute(attr.name);
      for (const attr of Array.from(next.attributes))
        button.setAttribute(attr.name, attr.value);
      button.innerHTML = next.innerHTML;
    });
  }

  private showFeedback(message: string, tone: "info" | "error"): void {
    const feedbackEl = this.container.querySelector<HTMLElement>(
      "#course-download-feedback"
    );
    if (!feedbackEl) return;
    feedbackEl.textContent = message;
    feedbackEl.dataset.tone = tone;
    feedbackEl.setAttribute("role", tone === "error" ? "alert" : "status");
    feedbackEl.removeAttribute("hidden");
    feedbackEl.hidden = false;
  }

  private getOrCreateHiddenDownloadFrame(): HTMLIFrameElement {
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

  private async handleDownload(id: string): Promise<void> {
    if (this.checkingResourceId) return;
    const resource = resources.find((r) => r.id === id);
    if (!resource) return;

    const restoreFocus =
      document.activeElement instanceof HTMLButtonElement &&
      document.activeElement.dataset.downloadId === id;
    this.checkingResourceId = id;
    this.showFeedback(
      `در حال بررسی و آماده‌سازی دانلود «${resource.title}»...`,
      "info"
    );
    this.updateDownloadsInDom();

    try {
      const response = await fetch(
        `/api/download/${encodeURIComponent(id)}/check`,
        {
          method: "GET",
          headers: { Accept: "application/json" },
        }
      );
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        available?: boolean;
        status?: string;
        downloadPath?: string;
        message?: string;
      } | null;

      if (!response.ok || !data?.ok || !data.available) {
        const status = data?.status ?? "upstream_error";
        const errMsg =
          data?.message ??
          "امکان دانلود این فایل در حال حاضر فراهم نیست. لطفاً دوباره تلاش کنید.";
        if (
          status === "missing" ||
          status === "ambiguous" ||
          status === "invalid_mime"
        ) {
          this.resourceStates.set(id, {
            available: false,
            status,
            message: errMsg,
          });
        }
        this.showFeedback(errMsg, "error");
        return;
      }

      const downloadPath =
        data.downloadPath || `/api/download/${encodeURIComponent(id)}`;
      const separator = downloadPath.includes("?") ? "&" : "?";
      const frame = this.getOrCreateHiddenDownloadFrame();
      frame.src = `${downloadPath}${separator}iframe=1&ts=${Date.now()}`;

      this.showFeedback(
        data.message || `دانلود «${resource.title}» آغاز شد.`,
        "info"
      );
    } catch {
      this.showFeedback(
        "خطا در برقراری ارتباط با سرور کتابخانه. لطفاً دوباره تلاش کنید.",
        "error"
      );
    } finally {
      this.checkingResourceId = null;
      this.updateDownloadsInDom();
      if (restoreFocus && document.activeElement === document.body) {
        this.container
          .querySelector<HTMLButtonElement>(
            `[data-download-id="${id}"]:not(:disabled)`
          )
          ?.focus({ preventScroll: true });
      }
    }
  }

  private async loadAvailability(): Promise<void> {
    try {
      const response = await fetch("/api/resources", {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;
      const data = (await response.json()) as {
        ok?: boolean;
        resources?: Array<{
          id: string;
          available: boolean;
          status: string;
          message: string;
        }>;
      };
      if (!data?.ok || !Array.isArray(data.resources)) return;
      for (const item of data.resources) {
        if (typeof item.id === "string") {
          this.resourceStates.set(item.id, {
            available: Boolean(item.available),
            status: item.status || "unconfigured",
            message: item.message || "",
          });
        }
      }
      this.updateDownloadsInDom();
    } catch {
      // Safe fallback: keep buttons disabled
    }
  }

  private handleInitialAnchor(): void {
    if (window.location.hash) {
      const hash = window.location.hash;
      const target = this.container.querySelector<HTMLElement>(hash);
      if (target) {
        setTimeout(() => {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.classList.add("resource-highlight");
          setTimeout(() => target.classList.remove("resource-highlight"), 3000);
        }, 300);
      }
    }
  }

  public dispose(): void {
    if (this.activeVisual) {
      this.activeVisual.dispose();
      this.activeVisual = null;
    }
  }
}

export function renderInvalidCourseError(container: HTMLElement, invalidSlug: string): void {
  document.title = "دوره یافت نشد | کتابخانه فیزیک";
  container.innerHTML = `
    <main id="main" class="container course-page">
      <nav class="breadcrumb" aria-label="مسیر صفحه">
        <a href="./index.html">خانه</a>
        <span aria-hidden="true">‹</span>
        <span aria-current="page">خطای یافتن دوره</span>
      </nav>
      <section class="empty" style="margin-top: 40px;">
        <span class="icon-tile">${icon("search")}</span>
        <h2>مجموعه آموزشی با شناسه «${escapeHtml(invalidSlug)}» یافت نشد</h2>
        <p>ممکن است نشانی دوره تغییر کرده یا حذف شده باشد.</p>
        <a class="button primary" href="./index.html#courses" style="margin-top: 24px;">
          مشاهده تمام مجموعه‌های آموزشی ${icon("arrow")}
        </a>
      </section>
    </main>
  `;
}
