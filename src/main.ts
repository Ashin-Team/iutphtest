import "@fontsource/vazirmatn/arabic-400.css";
import "@fontsource/vazirmatn/arabic-500.css";
import "@fontsource/vazirmatn/arabic-600.css";
import "@fontsource/estedad/arabic-600.css";
import "@fontsource/estedad/arabic-700.css";
import "./style.css";
import {
  resources,
  CATEGORY_LABELS,
  filterResources,
  type CuratedResource,
  type ResourceCategory,
} from "./catalog.js";
import { collections, getCourseById } from "./collections.js";
import { CoursePageView, renderInvalidCourseError } from "./coursePage.js";
import {
  fetchAllAvailability,
  getCachedAvailability,
  checkSingleDownload,
  setupDownloadErrorListener,
  renderDownloadButtonHtml,
  type ResourceRuntimeState,
} from "./downloadManager.js";
import { searchGlobal, renderGlobalSearchResultsHtml } from "./globalSearch.js";
import { reveal, cancelReveals, revealCollection } from "./motion.js";

const isLibraryPage =
  window.location.pathname.endsWith("/library.html") ||
  window.location.pathname.endsWith("/library");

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

const icons: Record<string, string> = {
  arrow: "M5 12h14M12 5l7 7-7 7",
  search: "M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z",
  download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z",
  document: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6",
  menu: "M3 12h18M3 6h18M3 18h18",
  close: "M18 6L6 18M6 6l12 12",
  flask: "M10 2v7.31L4.14 18.2A2 2 0 0 0 5.8 21h12.4a2 2 0 0 0 1.66-2.8L14 9.31V2M8.5 2h7M7 14h10",
  atom: "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z",
};

const icon = (name: string): string =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.document}"/></svg>`;

function formatBadge(ext: string): string {
  const clean = ext.replace(/^\./, "").toUpperCase();
  return `<span class="format-badge format-${clean.toLowerCase()}">${clean}</span>`;
}

const publishedTotal = resources.filter((r) => r.published).length;

// Header Navigation
const header = `
  <a class="skip" href="#main">رفتن به محتوا</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="./index.html">
        <span class="dot"></span>کتابخانه فیزیک
      </a>
      <nav class="desktop-nav" aria-label="ناوبری اصلی">
        <a href="./index.html" ${!isLibraryPage ? 'aria-current="page"' : ""}>خانه</a>
        <a href="./index.html#courses">مجموعه‌های آموزشی</a>
      </nav>
      <button type="button" class="header-search-btn" id="header-search-trigger" aria-label="جست‌وجو در منابع فیزیک">
        ${icon("search")}
        <span>جست‌وجو در منابع...</span>
      </button>
      <button type="button" class="mobile-nav-toggle" aria-expanded="false" aria-controls="mobile-nav" aria-label="باز کردن منو">
        <span class="icon-menu">${icon("menu")}</span>
        <span class="icon-close">${icon("close")}</span>
      </button>
    </div>
    <div id="mobile-nav" class="mobile-nav-panel" hidden>
      <nav aria-label="ناوبری موبایل">
        <a href="./index.html" ${!isLibraryPage ? 'aria-current="page"' : ""}>خانه</a>
        <a href="./index.html#courses">مجموعه‌های آموزشی</a>
        <button type="button" class="mobile-search-btn" id="mobile-search-trigger">
          ${icon("search")}
          <span>جست‌وجو در تمام فایل‌ها و دوره‌ها</span>
        </button>
      </nav>
    </div>
  </header>
`;

// Footer Navigation
const footer = `
  <footer>
    <div class="container footer-inner">
      <div>
        <a class="brand" href="./index.html"><span class="dot"></span>کتابخانه فیزیک</a>
        <p>آرشیو جامع منابع، دستورکارها و گزارشکارهای دانشکده فیزیک دانشگاه صنعتی اصفهان</p>
      </div>
      <nav aria-label="ناوبری پایین صفحه">
        <a href="./index.html">خانه</a>
        <a href="./index.html#courses">مجموعه‌های آموزشی</a>
      </nav>
    </div>
  </footer>
`;

// Global Search Modal Backdrop
const searchModalHtml = `
  <div id="search-modal" class="search-modal-backdrop" hidden role="dialog" aria-modal="true" aria-label="جست‌وجوی سراسری در منابع فیزیک">
    <div class="search-modal">
      <div class="search-modal-header">
        ${icon("search")}
        <input type="search" id="modal-search-input" placeholder="جست‌وجو در دوره‌ها، اسناد و فایل‌ها... (Ctrl+K)" autocomplete="off">
        <button type="button" class="search-modal-close" id="modal-search-close" aria-label="بستن جست‌وجو">
          ${icon("close")}
        </button>
      </div>
      <div class="search-modal-body" id="modal-search-body">
        <div class="global-search-empty">
          <p>عنوان درس، شماره آزمایش یا نام فایل مورد نظر خود را وارد کنید.</p>
        </div>
      </div>
    </div>
  </div>
`;

function buildCollectionTiles(): string {
  return collections
    .map((c) => {
      const items = resources.filter(
        (r) => c.resourceIds.includes(r.id) && r.published,
      );
      const manuals = items.filter((r) => r.category === "manual").length;
      const reports = items.filter((r) => r.category === "report").length;
      const lectures = items.filter((r) => r.category === "lecture").length;
      const textbooks = items.filter((r) => r.category === "textbook").length;

      let breakdownText = "";
      if (manuals > 0 && reports > 0) {
        breakdownText = `${number(manuals)} دستورکار <span aria-hidden="true">·</span> ${number(reports)} گزارشکار`;
      } else if (manuals > 0) {
        breakdownText = `${number(manuals)} دستورکار`;
      } else if (reports > 0) {
        breakdownText = `${number(reports)} گزارشکار`;
      } else if (lectures > 0 && textbooks > 0) {
        breakdownText = `${number(lectures)} جزوه <span aria-hidden="true">·</span> ${number(textbooks)} کتاب مرجع`;
      } else if (items.length > 1) {
        breakdownText = `${number(items.length)} منبع آموزشی`;
      } else if (lectures > 0) {
        breakdownText = `${number(lectures)} جزوه و درسنامه`;
      } else {
        breakdownText = `${number(items.length)} فایل آموزشی`;
      }

      const iconName = c.type === "laboratory" ? "flask" : "atom";

      return `<a class="collection-tile" href="${c.href}">
        <div class="collection-tile-top">
          <span class="collection-icon">${icon(iconName)}</span>
          <span class="collection-total">${number(items.length)} منبع</span>
        </div>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.description)}</p>
        <div class="collection-tile-bottom">
          <span class="collection-breakdown">${breakdownText}</span>
          <span class="collection-link">مشاهده دوره ${icon("arrow")}</span>
        </div>
      </a>`;
    })
    .join("");
}

// Homepage Template
const homeHtml = `
  <main id="main">
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="badge"><span class="dot"></span>کتابخانه فیزیک · ۱۱ مجموعه · ${number(publishedTotal)} منبع</span>
          <h1>دنیای فیزیک،<br> <span>منظم‌تر از همیشه</span></h1>
          <p>دستورکارها، گزارشکارها، جزوات و کتب مرجع فیزیک،<br class="desktop-break"> در یک مجموعه، کنار هم.</p>
          <div class="hero-actions">
            <a class="button primary" href="#courses">
              مشاهده دوره‌های آموزشی ${icon("arrow")}
            </a>
            <a class="button secondary" href="#global-search-anchor">
              جست‌وجو در منابع ${icon("search")}
            </a>
          </div>
        </div>
      </div>
      <div class="hero-stage" aria-hidden="true" data-motion="loading" data-ready="false"></div>
    </section>

    <section class="collection" id="courses">
      <div class="container">
        <div class="section-heading">
          <div>
            <span class="eyebrow">${icon("flask")} فهرست کتابخانه</span>
            <h2>مجموعه‌های آموزشی</h2>
            <p>دسترسی مستقیم به منابع تخصصی آزمایشگاه‌ها و دروس نظری دانشکده فیزیک</p>
          </div>
          <span class="total"><span class="dot"></span>${number(collections.length)} مجموعه</span>
        </div>

        <!-- Global Search Section -->
        <div class="home-search-section" id="global-search-anchor">
          <div class="home-search-bar">
            ${icon("search")}
            <label class="sr-only" for="home-search-input">جست‌وجوی سراسری در دوره‌ها و فایل‌ها</label>
            <input type="search" id="home-search-input" placeholder="جست‌وجو در تمام ۱۱ دوره و ۸۶ فایل آموزشی..." autocomplete="off">
            <button type="button" class="home-search-clear" id="home-search-clear" hidden aria-label="پاک کردن جست‌وجو">${icon("close")}</button>
          </div>
          <div id="home-search-results"></div>
        </div>

        <!-- Collections Grid -->
        <div class="collection-grid" id="collection-grid">
          ${buildCollectionTiles()}
        </div>
      </div>
    </section>
  </main>
`;

const appRoot = document.querySelector<HTMLDivElement>("#app")!;
appRoot.innerHTML = header + '<div id="app-content"></div>' + footer + searchModalHtml;

initMobileNav();
initSearchModal();

// -----------------------------------------------------------------------------
// Route Resolution
// -----------------------------------------------------------------------------

if (!isLibraryPage) {
  // Homepage
  document.title = "کتابخانه فیزیک | دانشگاه صنعتی اصفهان";
  document.querySelector("#app-content")!.innerHTML = homeHtml;

  // Initialize Homepage Hero (Three.js magnetic-dipole sculpture)
  import("./hero/index.js")
    .then(({ initKineticHero }) => initKineticHero(".hero-stage"))
    .catch(() => {
      const scene = document.querySelector<HTMLElement>(".hero-stage");
      if (scene) scene.dataset.motion = "static";
    });

  revealCollection();
  initHomeSearch();
} else {
  const params = new URLSearchParams(location.search);
  const courseSlug = params.get("course");

  if (courseSlug && courseSlug !== "all") {
    // Dedicated Course Detail View
    const course = getCourseById(courseSlug);
    const contentContainer = document.querySelector<HTMLElement>("#app-content")!;
    if (course) {
      const courseView = new CoursePageView(course, contentContainer);
      void courseView.mount();
    } else {
      renderInvalidCourseError(contentContainer, courseSlug);
    }
  } else {
    // Compatibility Adapter for bare /library.html (renders all 86 resources)
    mountCompatibilityLibrary(params);
  }
}

// -----------------------------------------------------------------------------
// Compatibility Library Adapter for /library.html (All Resources)
// -----------------------------------------------------------------------------

function mountCompatibilityLibrary(params: URLSearchParams): void {
  document.title = "منابع آموزشی | کتابخانه فیزیک";
  const contentContainer = document.querySelector<HTMLElement>("#app-content")!;

  contentContainer.innerHTML = `
    <main id="main" class="container library">
      <nav class="breadcrumb" aria-label="مسیر صفحه" id="breadcrumb">
        <a href="./index.html">خانه</a>
        <span aria-hidden="true">‹</span>
        <span aria-current="page">تمام منابع (${number(publishedTotal)})</span>
      </nav>
      <section class="library-intro" id="library-intro">
        <span class="badge"><span class="dot"></span>کتابخانه جامع · ۱۱ مجموعه آموزشی · ${number(publishedTotal)} منبع</span>
        <h1>فهرست کامل منابع و فایل‌ها</h1>
        <p>دستورکارها، گزارشکارها، جزوات، تکالیف و کتب مرجع دانشکده فیزیک</p>
      </section>
      <section class="controls" aria-label="جست‌وجو و دسته‌بندی">
        <div class="categories" role="group" aria-label="دسته منابع" id="categories-group"></div>
        <div class="search">
          ${icon("search")}
          <label class="sr-only" for="search">جست‌وجو در فایل‌ها</label>
          <input type="search" id="search" placeholder="جست‌وجو در فایل‌ها و عناوین..." autocomplete="off">
        </div>
      </section>
      <div id="download-feedback" class="download-feedback" role="status" aria-live="polite" hidden></div>
      <div id="catalog"></div>
      <p class="sr-only" id="results-status" role="status"></p>
    </main>
  `;

  let selectedCategory = params.get("category") || "all";
  const searchInput = document.querySelector<HTMLInputElement>("#search")!;
  const feedbackEl = document.querySelector<HTMLDivElement>("#download-feedback")!;
  const catalogEl = document.querySelector<HTMLElement>("#catalog")!;
  const categoriesGroupEl = document.querySelector<HTMLElement>("#categories-group")!;

  const resourceStates = new Map<string, ResourceRuntimeState>();
  let checkingResourceId: string | null = null;

  const downloadButtonHtml = (r: CuratedResource): string => {
    const isChecking = checkingResourceId === r.id;
    const state = resourceStates.get(r.id);
    return renderDownloadButtonHtml(r, isChecking, state);
  };

  const updateDownloadsInDom = () => {
    catalogEl.querySelectorAll<HTMLElement>(".resource").forEach((row) => {
      const resource = resources.find((r) => r.id === row.dataset.id);
      const button = row.querySelector<HTMLButtonElement>(".download");
      if (!resource || !button) return;
      const isChecking = checkingResourceId === resource.id;
      const state = resourceStates.get(resource.id);
      const template = document.createElement("template");
      template.innerHTML = renderDownloadButtonHtml(resource, isChecking, state);
      const next = template.content.firstElementChild as HTMLButtonElement;
      if (button.outerHTML === next.outerHTML) return;
      for (const attr of Array.from(button.attributes))
        button.removeAttribute(attr.name);
      for (const attr of Array.from(next.attributes))
        button.setAttribute(attr.name, attr.value);
      btnContentUpdate(button, next);
    });
  };

  function btnContentUpdate(btn: HTMLButtonElement, next: HTMLButtonElement): void {
    btn.innerHTML = next.innerHTML;
  }

  const showFeedback = (message: string, tone: "info" | "error") => {
    feedbackEl.textContent = message;
    feedbackEl.dataset.tone = tone;
    feedbackEl.setAttribute("role", tone === "error" ? "alert" : "status");
    feedbackEl.removeAttribute("hidden");
    feedbackEl.hidden = false;
  };

  setupDownloadErrorListener((msg) => {
    showFeedback(msg, "error");
  });

  function getOrCreateHiddenDownloadFrame(): HTMLIFrameElement {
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

  const handleDownloadClick = async (id: string) => {
    if (checkingResourceId) return;
    const resource = resources.find((r) => r.id === id);
    if (!resource) return;

    const restoreFocus =
      document.activeElement instanceof HTMLButtonElement &&
      document.activeElement.dataset.downloadId === id;
    checkingResourceId = id;
    showFeedback(
      `در حال بررسی و آماده‌سازی دانلود «${resource.title}»...`,
      "info",
    );
    updateDownloadsInDom();

    try {
      const check = await checkSingleDownload(id);
      if (!check.ok || !check.available) {
        const status = check.status || "upstream_error";
        const errMsg =
          check.message ??
          "امکان دانلود این فایل در حال حاضر فراهم نیست. لطفاً دوباره تلاش کنید.";
        if (
          status === "missing" ||
          status === "ambiguous" ||
          status === "invalid_mime"
        ) {
          resourceStates.set(id, {
            available: false,
            status,
            message: errMsg,
          });
        }
        showFeedback(errMsg, "error");
        return;
      }

      const frame = getOrCreateHiddenDownloadFrame();
      frame.src = `/api/download/${encodeURIComponent(id)}`;

      showFeedback(
        check.message || `دانلود «${resource.title}» آغاز شد.`,
        "info",
      );
    } catch {
      showFeedback(
        "خطا در برقراری ارتباط با سرور کتابخانه. لطفاً دوباره تلاش کنید.",
        "error",
      );
    } finally {
      checkingResourceId = null;
      updateDownloadsInDom();
      if (restoreFocus && document.activeElement === document.body) {
        catalogEl
          .querySelector<HTMLButtonElement>(
            `[data-download-id="${id}"]:not(:disabled)`,
          )
          ?.focus({ preventScroll: true });
      }
    }
  };

  catalogEl.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const downloadButton = target?.closest<HTMLButtonElement>(
      "button.download[data-download-id]",
    );
    if (!downloadButton || downloadButton.disabled) return;
    const resourceId = downloadButton.dataset.downloadId;
    if (resourceId) {
      void handleDownloadClick(resourceId);
    }
  });

  const renderCategoryFilters = () => {
    const relevantResources = resources.filter((r) => r.published);

    let html = `<button data-category="all" aria-pressed="${String(selectedCategory === "all")}">همه <span>${number(relevantResources.length)}</span></button>`;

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
      const count = relevantResources.filter((r) => r.category === cat).length;
      if (count === 0) continue;
      const label = CATEGORY_LABELS[cat] || cat;
      const isPressed = selectedCategory === cat;
      html += `<button data-category="${cat}" aria-pressed="${String(isPressed)}">${escapeHtml(label)} <span>${number(count)}</span></button>`;
    }

    categoriesGroupEl.innerHTML = html;
  };

  const render = () => {
    renderCategoryFilters();

    const matches = filterResources(
      selectedCategory,
      searchInput.value,
      undefined,
    );

    const manuals = matches.filter((r) => r.category === "manual");
    const others = matches.filter((r) => r.category !== "manual");

    let catalogHtml = "";

    if (manuals.length > 0) {
      catalogHtml += `<section class="resource-section manuals"><div class="list-heading"><h2>دستورکار آزمایشگاه</h2><span>${number(manuals.length)} منبع</span></div><div class="manual-list">${manuals
        .map(
          (r) =>
            `<article class="manual resource" data-id="${r.id}"><div class="manual-title"><span class="icon-tile">${icon("book")}</span><div><div class="resource-meta-top"><span class="resource-category">${CATEGORY_LABELS[r.category] || "دستورکار"}</span>${formatBadge(r.extension)}<span class="resource-size">${formatBytes(r.sizeBytes)}</span>${r.subgroup ? `<span class="resource-subgroup">${escapeHtml(r.subgroup)}</span>` : ""}</div><h3>${escapeHtml(r.title)}</h3><div class="filename"><bdi dir="ltr">${escapeHtml(r.filename)}</bdi></div></div></div>${downloadButtonHtml(r)}</article>`,
        )
        .join("")}</div></section>`;
    }

    if (others.length > 0) {
      let sectionTitle = "فایل‌ها و گزارشکارهای آزمایشگاه";
      if (selectedCategory === "report") sectionTitle = "گزارشکارهای آزمایشگاه";
      else if (selectedCategory === "lecture") sectionTitle = "جزوات و درسنامه‌های آموزشی";
      else if (selectedCategory === "textbook") sectionTitle = "کتب مرجع";
      else if (selectedCategory === "solution") sectionTitle = "حل‌المسائل‌ها";
      else if (selectedCategory === "assignment") sectionTitle = "تکالیف درسی";
      else if (selectedCategory === "exam") sectionTitle = "نمونه سؤالات آزمون";

      catalogHtml += `<section class="resource-section reports"><div class="list-heading"><h2>${sectionTitle}</h2><span>${number(others.length)} منبع</span></div><div class="report-list"><div class="table-heading"><span>ردیف</span><span>عنوان آزمایش / منبع</span><span>نام اصلی فایل</span><span>دانلود</span></div>${others
        .map((r, index) => {
          const rowNum = number(index + 1).padStart(2, "۰");
          const iconName =
            r.category === "lecture" || r.category === "textbook"
              ? "book"
              : "document";
          return `<article class="report-row resource" data-id="${r.id}"><span class="row-number">${rowNum}</span><div class="report-title-cell"><h3>${icon(iconName)}<span>${escapeHtml(r.title)}</span></h3><div class="report-tags">${formatBadge(r.extension)}<span class="resource-size">${formatBytes(r.sizeBytes)}</span>${r.subgroup ? `<span class="resource-subgroup">${escapeHtml(r.subgroup)}</span>` : ""}${!r.published && r.requiresReview ? `<span class="review-badge" title="نیاز به بازبینی دسترسی پیش از انتشار رسمی">نیازمند بازبینی</span>` : ""}</div></div><div class="filename"><bdi dir="ltr">${escapeHtml(r.filename)}</bdi></div>${downloadButtonHtml(r)}</article>`;
        })
        .join("")}</div></section>`;
    }

    if (matches.length === 0) {
      catalogHtml = `<section class="empty"><span class="icon-tile">${icon("search")}</span><h2>فایلی با این مشخصات یافت نشد</h2><p>کلیدواژه جست‌وجو، دسته‌بندی یا دوره انتخابی را تغییر دهید.</p><button class="button secondary" id="reset" type="button">پاک کردن فیلترها و جست‌وجو</button></section>`;
    }

    catalogEl.innerHTML = catalogHtml;

    document.querySelector("#results-status")!.textContent =
      `${number(matches.length)} منبع یافت شد`;

    document.querySelector("#reset")?.addEventListener("click", () => {
      selectedCategory = "all";
      searchInput.value = "";
      cancelReveals();
      render();
      searchInput.focus();
    });
  };

  categoriesGroupEl.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const btn = target?.closest<HTMLButtonElement>("button[data-category]");
    if (!btn || !btn.dataset.category) return;
    selectedCategory = btn.dataset.category;
    cancelReveals();
    render();
  });

  searchInput.addEventListener("input", () => {
    cancelReveals();
    render();
  });

  const loadAvailability = async () => {
    try {
      const availMap = await fetchAllAvailability();
      for (const [id, avail] of Object.entries(availMap)) {
        resourceStates.set(id, {
          available: avail.available,
          status: avail.available ? "ready" : "unconfigured",
          message: avail.error || "",
        });
      }
      updateDownloadsInDom();
    } catch {
      // Safe fallback
    }
  };

  render();
  catalogEl
    .querySelectorAll(".resource-section")
    .forEach((section, i) => reveal(section as HTMLElement, 160 + i * 90, 20));
  void loadAvailability();
}

// -----------------------------------------------------------------------------
// Interactive Behaviors: Navigation & Search
// -----------------------------------------------------------------------------

function initMobileNav(): void {
  const toggle = document.querySelector<HTMLButtonElement>(".mobile-nav-toggle");
  const panel = document.querySelector<HTMLElement>("#mobile-nav");
  if (!toggle || !panel) return;

  const closeMenu = (returnFocus = false): void => {
    if (toggle.getAttribute("aria-expanded") !== "true") return;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "باز کردن منو");
    panel.hidden = true;
    if (returnFocus) toggle.focus();
  };

  const openMenu = (): void => {
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "بستن منو");
    panel.hidden = false;
  };

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    if (isOpen) closeMenu();
    else openMenu();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      closeMenu(true);
    }
  });

  document.addEventListener("pointerdown", (e) => {
    if (toggle.getAttribute("aria-expanded") !== "true") return;
    const target = e.target as Node;
    if (!toggle.contains(target) && !panel.contains(target)) {
      closeMenu();
    }
  });

  panel.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu());
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 700) closeMenu();
  });

  const mobileSearchTrigger = document.querySelector<HTMLButtonElement>("#mobile-search-trigger");
  if (mobileSearchTrigger) {
    mobileSearchTrigger.addEventListener("click", () => {
      closeMenu();
      openSearchModal();
    });
  }
}

function initSearchModal(): void {
  const modal = document.querySelector<HTMLElement>("#search-modal");
  const trigger = document.querySelector<HTMLButtonElement>("#header-search-trigger");
  const closeBtn = document.querySelector<HTMLButtonElement>("#modal-search-close");
  const input = document.querySelector<HTMLInputElement>("#modal-search-input");
  const body = document.querySelector<HTMLElement>("#modal-search-body");

  if (!modal || !trigger || !closeBtn || !input || !body) return;

  const closeModal = (): void => {
    modal.hidden = true;
    trigger.focus();
  };

  trigger.addEventListener("click", () => {
    if (!isLibraryPage) {
      const homeSearchInput = document.querySelector<HTMLInputElement>("#home-search-input");
      if (homeSearchInput) {
        homeSearchInput.scrollIntoView({ behavior: "smooth", block: "center" });
        homeSearchInput.focus();
        return;
      }
    }
    openSearchModal();
  });

  closeBtn.addEventListener("click", () => closeModal());

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  // Modal focus trapping
  modal.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      const focusables = modal.querySelectorAll<HTMLElement>(
        'input, button, [href], [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Global keyboard shortcuts (Ctrl+K, Cmd+K, /)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) {
      closeModal();
      return;
    }

    const isCtrlK = (e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K");
    const isSlash =
      e.key === "/" &&
      modal.hidden &&
      !(document.activeElement instanceof HTMLInputElement) &&
      !(document.activeElement instanceof HTMLTextAreaElement) &&
      !(document.activeElement as HTMLElement)?.isContentEditable;

    if (isCtrlK || isSlash) {
      e.preventDefault();
      if (modal.hidden) {
        openSearchModal();
      } else {
        closeModal();
      }
    }
  });

  input.addEventListener("input", () => {
    const q = input.value;
    const results = searchGlobal(q);
    body.innerHTML = renderGlobalSearchResultsHtml(results, q);
  });
}

function openSearchModal(): void {
  const modal = document.querySelector<HTMLElement>("#search-modal");
  const input = document.querySelector<HTMLInputElement>("#modal-search-input");
  if (modal && input) {
    modal.hidden = false;
    input.value = "";
    input.focus();
    const body = document.querySelector<HTMLElement>("#modal-search-body");
    if (body) {
      body.innerHTML = `<div class="global-search-empty"><p>عنوان درس، شماره آزمایش یا نام فایل مورد نظر خود را وارد کنید.</p></div>`;
    }
  }
}

function initHomeSearch(): void {
  const input = document.querySelector<HTMLInputElement>("#home-search-input");
  const clearBtn = document.querySelector<HTMLButtonElement>("#home-search-clear");
  const resultsContainer = document.querySelector<HTMLElement>("#home-search-results");
  const collectionGrid = document.querySelector<HTMLElement>("#collection-grid");

  if (!input || !clearBtn || !resultsContainer || !collectionGrid) return;

  const updateSearch = (): void => {
    const q = input.value.trim();
    if (q) {
      clearBtn.hidden = false;
      const results = searchGlobal(q);
      resultsContainer.innerHTML = renderGlobalSearchResultsHtml(results, q);
      collectionGrid.hidden = true;
    } else {
      clearBtn.hidden = true;
      resultsContainer.innerHTML = "";
      collectionGrid.hidden = false;
    }
  };

  input.addEventListener("input", updateSearch);
  clearBtn.addEventListener("click", () => {
    input.value = "";
    updateSearch();
    input.focus();
  });

  const params = new URLSearchParams(location.search);
  const qParam = params.get("q") || params.get("search");
  if (qParam) {
    input.value = qParam;
    updateSearch();
  }
}
