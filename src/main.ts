import "@fontsource/vazirmatn/arabic-400.css";
import "@fontsource/vazirmatn/arabic-500.css";
import "@fontsource/vazirmatn/arabic-600.css";
import "@fontsource/estedad/arabic-600.css";
import "@fontsource/estedad/arabic-700.css";
import "./style.css";
import { filterResources, resources, type Resource } from "./catalog";
import { collections } from "./collections";
import { waveMarkup, startWave } from "./wave";
import { reveal, cancelReveals, revealCollection } from "./motion";

type ResourceRuntimeState = {
  available: boolean;
  status: string;
  message: string;
};

const paths: Record<string, string> = {
  arrow: "M19 12H5m6 6-6-6 6-6",
  download: "M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4",
  book: "M12 6c-3-3-7-3-10-2v15c3-1 7-1 10 2m0-15c3-3 7-3 10-2v15c-3-1-7-1-10 2V6",
  document: "M14 2H5v20h14V7l-5-5Zm0 0v5h5M8 12h8M8 16h8",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  flask: "M9 2h6m-5 0v7L4 19q-1 3 2 3h12q3 0 2-3L14 9V2M7 15h10",
};
const icon = (name: string) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const library = location.pathname.endsWith("library.html") || location.pathname === "/library";
const number = (n: number) => n.toLocaleString("fa-IR");
const header = `<a class="skip" href="#main">رفتن به محتوا</a><header class="site-header"><div class="container header-inner"><a class="brand" href="./index.html"><span class="dot"></span>کتابخانه فیزیک</a><nav aria-label="ناوبری اصلی"><a href="./index.html" ${!library ? 'aria-current="page"' : ""}>خانه</a><a href="./library.html" ${library ? 'aria-current="page"' : ""}>منابع</a></nav><a class="archive-link" href="./library.html">نمایش فایل‌ها ${icon("arrow")}</a></div></header>`;
const footer = `<footer><div class="container footer-inner"><div><a class="brand" href="./index.html"><span class="dot"></span>کتابخانه فیزیک</a><p>دستورکار و گزارشکارهای آزمایشگاه فیزیک</p></div><nav aria-label="ناوبری پایین صفحه"><a href="./index.html">خانه</a><a href="./library.html">منابع</a></nav></div></footer>`;
const badge = (text: string) =>
  `<span class="badge"><span class="dot"></span>${text}</span>`;
const collectionTiles = collections
  .map((collection) => {
    const items = resources.filter((resource) =>
      collection.resourceIds.includes(resource.id),
    );
    const manuals = items.filter(
      (resource) => resource.category === "manual",
    ).length;
    const reports = items.filter(
      (resource) => resource.category === "report",
    ).length;

    return `<a class="collection-tile" href="${collection.href}">
    <div class="collection-tile-top">
      <span class="collection-icon">${icon("flask")}</span>
      <span class="collection-total">${number(items.length)} منبع</span>
    </div>
    <h3>${collection.title}</h3>
    <p>${collection.description}</p>
    <div class="collection-tile-bottom">
      <span class="collection-breakdown">${number(manuals)} دستورکار <span aria-hidden="true">·</span> ${number(reports)} گزارشکار</span>
      <span class="collection-link">مشاهده مجموعه ${icon("arrow")}</span>
    </div>
  </a>`;
  })
  .join("");
const experimentSymbols = `<svg class="experiment-symbols" width="0" height="0" focusable="false" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <symbol id="exp-report-1" viewBox="0 0 64 64"><path d="M12 15H52M12 49H52M18 12v6m28-6v6M18 46v6m28-6v6" /><circle cx="30" cy="26" r="3" /><circle cx="40" cy="35" r="2" /><circle cx="26" cy="39" r="1.5" /><path d="M31 21v-5m-3 3 3-3 3 3M31 44v5m-3-3 3 3 3-3" /></symbol>
  <symbol id="exp-report-2" viewBox="0 0 64 64"><path d="M10 12l13 13m-7-14 1 8 8 1M27 13l12 12M31 13l1 8 8 1M20 29h8v19h-8zM43 29h7v19h-7zM28 34c6-8 7 4 14-4M28 42c7-8 8 4 14-4" /><circle cx="36" cy="31" r="2" /></symbol>
  <symbol id="exp-report-3" viewBox="0 0 64 64"><rect x="8" y="19" width="48" height="27" rx="12"/><path d="M20 22v21M27 22v21M42 22v21M13 33h7m7 0h15m0 0h9" /><circle cx="31" cy="29" r="1.6"/><circle cx="37" cy="37" r="1.6"/></symbol>
  <symbol id="exp-report-4" viewBox="0 0 64 64"><rect x="8" y="19" width="48" height="27" rx="12"/><path d="M20 22v21M27 22v21M42 22v21M13 33h7m7 0h15m0 0h9"/><circle cx="31" cy="29" r="1.6"/><circle cx="37" cy="37" r="1.6"/></symbol>
  <symbol id="exp-report-5" viewBox="0 0 64 64"><path d="M9 17h46M9 47h46M13 13v8m38-8v8M13 43v8m38-8v8M20 32h24M26 27v10M32 24v16M38 27v10M22 20l-4-4m24 4 4-4M22 44l-4 4m24-4 4 4"/></symbol>
  <symbol id="exp-report-6" viewBox="0 0 64 64"><path d="M9 23 36 12v40L9 41zM36 12l19 11v18L36 52M9 23l19 7v4L9 41M28 30l27-7M28 34l27 7"/><path d="M43 23q-7 9 0 18m7-21q-7 12 0 24"/></symbol>
  <symbol id="exp-report-7" viewBox="0 0 64 64"><path d="M10 20h12l28-8v40l-28-8H10zM10 28h8m-8 8h8M21 32c10 0 17-11 27-8M21 32c10 0 17 11 27 8M44 16v32"/><circle cx="25" cy="32" r="2"/></symbol>
  <symbol id="exp-report-8" viewBox="0 0 64 64"><ellipse cx="22" cy="32" rx="10" ry="23"/><ellipse cx="42" cy="32" rx="10" ry="23"/><circle cx="32" cy="32" r="14" stroke-dasharray="3 3"/><path d="M29 20c-7 4-8 12-4 18 4 7 13 8 18 1m-4 0h4v-4"/></symbol>
  <symbol id="exp-report-9" viewBox="0 0 64 64"><path d="M10 16v32m44-32v32M16 16v32M22 16v32M31 16v32M39 16v32M46 16v32" stroke-opacity=".42"/><path d="M19 13v38M27 13v38M34 13v38M43 13v38" stroke-width="2.4"/></symbol>
</svg>`;
// A scientific vignette exists for the current curated reports. Future catalog
// entries fall back to a neutral document glyph until verified art is supplied.
const resourceThumbnail = (resource: Resource): string => {
  const hasIllustration = /^report-[1-9]$/.test(resource.id);
  return `<span class="report-thumb" aria-hidden="true">${hasIllustration
    ? `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><use href="#exp-${resource.id}"></use></svg>`
    : icon("document")}</span>`;
};
const home = `<main id="main"><section class="hero"><div class="container hero-grid"><div class="hero-copy">
  ${badge("آرشیو دانشجویی · آزمایشگاه فیزیک")}
  <h1>کتابخانهٔ منابع <span>فیزیک</span></h1>
  <p>دستورکارها و گزارشکارهای آزمایشگاه، مرتب و آمادهٔ دریافت. سریع‌تر به آنچه برای مطالعه نیاز دارید برسید.</p>
  <div class="hero-actions"><a class="button primary" href="./library.html">مرور منابع ${icon("arrow")}</a><a class="button secondary" href="./library.html?category=report">گزارشکارها <span class="count">${number(resources.filter((r) => r.category === "report").length)}</span></a></div>
  <div class="hero-subline"><span class="hero-subline-dot"></span> یک آرشیو کوچک که همراه درس‌های شما رشد می‌کند</div>
</div><div class="wave-panel">${waveMarkup}<span class="wave-caption" dir="ltr">ψ · λ</span><span class="wave-note" dir="ltr">PHYSICS / INTERFERENCE</span></div></div></section>
<section class="collection"><div class="container"><div class="section-heading"><div><span class="eyebrow">${icon("flask")} فهرست مجموعه‌ها</span><h2>درس‌ها و آزمایشگاه‌ها</h2><p>مجموعهٔ موردنظر را انتخاب کنید و مستقیم به فایل‌ها برسید.</p></div><span class="total"><span class="dot"></span>${number(collections.length)} مجموعه</span></div>
<div class="collection-grid">${collectionTiles}</div></div></section></main>`;
const libraryPage = `<main id="main" class="container library"><nav class="breadcrumb" aria-label="مسیر صفحه"><a href="./index.html">خانه</a><span aria-hidden="true">‹</span><span>منابع</span><span aria-hidden="true">‹</span><span aria-current="page">آز جدید</span></nav>
<section class="library-intro">${badge("مجموعهٔ آزمایشگاهی")}<h1>آزمایشگاه فیزیک جدید</h1><p>دستورکار و گزارشکارهای آزمایش‌ها، یک‌جا و در دسترس.</p><span class="library-count">${number(resources.length)} فایل گردآوری‌شده</span></section>
<section class="controls" aria-label="جست‌وجو و دسته‌بندی"><div class="categories" role="group" aria-label="دسته منابع"><button data-category="all">همه <span>${number(resources.length)}</span></button><button data-category="manual">دستورکار <span>${number(resources.filter((r) => r.category === "manual").length)}</span></button><button data-category="report">گزارشکار <span>${number(resources.filter((r) => r.category === "report").length)}</span></button></div><div class="search">${icon("search")}<label class="sr-only" for="search">جست‌وجو در فایل‌ها</label><input type="search" id="search" placeholder="نام آزمایش یا فایل..." autocomplete="off"></div></section>
<div id="download-feedback" class="download-feedback" role="status" aria-live="polite" hidden></div><div id="catalog"></div><p class="sr-only" id="results-status" role="status"></p></main>`;
document.querySelector<HTMLDivElement>("#app")!.innerHTML =
  header + (library ? libraryPage + experimentSymbols : home) + footer;
document.title = library ? "آز جدید | کتابخانه فیزیک" : "کتابخانه فیزیک";

if (!library) {
  const scene = document.querySelector<SVGSVGElement>(".wave-scene");
  if (scene) startWave(scene);
  revealCollection();
}

const resourceStates = new Map<string, ResourceRuntimeState>();
let checkingResourceId: string | null = null;

const download = (r: Resource) => {
  if (checkingResourceId === r.id) {
    return `<button class="button download checking" type="button" data-download-id="${r.id}" disabled aria-busy="true" title="در حال بررسی فایل..." aria-label="در حال آماده‌سازی دانلود ${r.title}"><span class="download-spinner">${icon("download")}</span><span>بررسی...</span></button>`;
  }
  const state = resourceStates.get(r.id);
  if (state?.available) {
    return `<button class="button download" type="button" data-download-id="${r.id}" title="دانلود ${r.title}" aria-label="دانلود ${r.title}">${icon("download")}<span>دانلود</span></button>`;
  }
  if (
    state &&
    (state.status === "missing" ||
      state.status === "ambiguous" ||
      state.status === "invalid_mime")
  ) {
    const reason = state.message || "این فایل در حال حاضر در دسترس نیست";
    return `<button class="button download" type="button" disabled title="${reason}" aria-label="دانلود ${r.title}؛ ناموجود">${icon("download")}<span>ناموجود</span></button>`;
  }
  return `<button class="button download" type="button" disabled title="دانلود به‌زودی" aria-label="دانلود ${r.title}؛ به‌زودی">${icon("download")}<span>به‌زودی</span></button>`;
};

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

if (library) {
  const params = new URLSearchParams(location.search);
  let category = ["manual", "report"].includes(params.get("category") ?? "")
    ? params.get("category")!
    : "all";
  const search = document.querySelector<HTMLInputElement>("#search")!;
  const feedbackEl =
    document.querySelector<HTMLDivElement>("#download-feedback")!;
  const catalogEl = document.querySelector<HTMLElement>("#catalog")!;

  // Availability and checking only patch buttons: mount animations and focus survive.
  const updateDownloads = () => {
    catalogEl.querySelectorAll<HTMLElement>(".resource").forEach(row => {
      const resource = resources.find(r => r.id === row.dataset.id);
      const button = row.querySelector<HTMLButtonElement>(".download");
      if (!resource || !button) return;
      const template = document.createElement("template");
      template.innerHTML = download(resource);
      const next = template.content.firstElementChild as HTMLButtonElement;
      if (button.outerHTML === next.outerHTML) return;
      // Retain the actual control; replacing it would discard keyboard focus.
      for (const attr of Array.from(button.attributes)) button.removeAttribute(attr.name);
      for (const attr of Array.from(next.attributes)) button.setAttribute(attr.name, attr.value);
      button.innerHTML = next.innerHTML;
    });
  };

  const showFeedback = (message: string, tone: "info" | "error") => {
    feedbackEl.textContent = message;
    feedbackEl.dataset.tone = tone;
    feedbackEl.setAttribute("role", tone === "error" ? "alert" : "status");
    feedbackEl.hidden = false;
  };

  const render = () => {
    const matches = filterResources(category, search.value);
    const manuals = matches.filter((r) => r.category === "manual");
    const reports = matches.filter((r) => r.category === "report");
    document
      .querySelectorAll<HTMLButtonElement>("[data-category]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.category === category)),
      );
    catalogEl.innerHTML =
      (manuals.length
        ? `<section class="resource-section"><div class="list-heading"><h2>دستورکار آزمایشگاه</h2><span>${number(manuals.length)} منبع</span></div>${manuals.map((r) => `<article class="manual resource" data-id="${r.id}"><div class="manual-title"><span class="icon-tile">${icon("book")}</span><div><span class="resource-category">دستورکار</span><h3>${r.title}</h3></div></div>${download(r)}</article>`).join("")}</section>`
        : "") +
      (reports.length
        ? `<section class="resource-section reports"><div class="list-heading"><h2>گزارشکارهای آزمایشگاه</h2><span>${number(reports.length)} گزارشکار</span></div><div class="report-list"><div class="table-heading"><span>ردیف</span><span aria-hidden="true"></span><span>عنوان آزمایش</span><span>نام اصلی فایل</span><span>دانلود</span></div>${reports.map((r) => `<article class="report-row resource" data-id="${r.id}"><span class="row-number">${number(resources.indexOf(r)).padStart(2, "۰")}</span>${resourceThumbnail(r)}<h3>${r.title}</h3><div class="filename"><bdi dir="ltr">${r.filename}</bdi></div>${download(r)}</article>`).join("")}</div></section>`
        : "") +
      (!matches.length
        ? `<section class="empty"><span class="icon-tile">${icon("search")}</span><h2>فایلی با این نام یافت نشد</h2><p>کلیدواژه یا دسته‌بندی را تغییر دهید.</p><button class="button secondary" id="reset">پاک کردن جست‌وجو</button></section>`
        : "");
    document.querySelector("#results-status")!.textContent =
      `${number(matches.length)} منبع یافت شد`;
    document.querySelector("#reset")?.addEventListener("click", () => {
      category = "all";
      search.value = "";
      updateCategory();
      search.focus();
    });
  };

  const handleDownloadClick = async (id: string) => {
    if (checkingResourceId) return;
    const resource = resources.find((r) => r.id === id);
    if (!resource) return;

    const restoreFocus = document.activeElement instanceof HTMLButtonElement
      && document.activeElement.dataset.downloadId === id;
    checkingResourceId = id;
    showFeedback(
      `در حال بررسی و آماده‌سازی دانلود «${resource.title}»...`,
      "info",
    );
    updateDownloads();

    try {
      const response = await fetch(
        `/api/download/${encodeURIComponent(id)}/check`,
        {
          method: "GET",
          headers: { Accept: "application/json" },
        },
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
          resourceStates.set(id, {
            available: false,
            status,
            message: errMsg,
          });
        }
        showFeedback(errMsg, "error");
        return;
      }

      const downloadPath =
        data.downloadPath || `/api/download/${encodeURIComponent(id)}`;
      const separator = downloadPath.includes("?") ? "&" : "?";
      const frame = getOrCreateHiddenDownloadFrame();
      frame.src = `${downloadPath}${separator}iframe=1&ts=${Date.now()}`;

      showFeedback(
        data.message || `دانلود «${resource.title}» آغاز شد.`,
        "info",
      );
    } catch {
      showFeedback(
        "خطا در برقراری ارتباط با سرور کتابخانه. لطفاً دوباره تلاش کنید.",
        "error",
      );
    } finally {
      checkingResourceId = null;
      updateDownloads();
      if (restoreFocus && document.activeElement === document.body) {
        catalogEl.querySelector<HTMLButtonElement>(`[data-download-id="${id}"]:not(:disabled)`)
          ?.focus({ preventScroll: true });
      }
    }
  };

  document.querySelector("#catalog")!.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>(
      "button.download[data-download-id]",
    );
    if (!button || button.disabled) return;
    const id = button.dataset.downloadId;
    if (id) {
      void handleDownloadClick(id);
    }
  });

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const payload = event.data as {
      type?: string;
      id?: string;
      message?: string;
    } | null;
    if (payload?.type === "physics-library:download-error") {
      showFeedback(
        payload.message || "خطا در دریافت فایل از مخزن.",
        "error",
      );
    }
  });

  const loadAvailability = async () => {
    try {
      const response = await fetch("/api/resources", {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;
      const data = (await response.json()) as {
        ok?: boolean;
        configured?: boolean;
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
          resourceStates.set(item.id, {
            available: Boolean(item.available),
            status: item.status || "unconfigured",
            message: item.message || "",
          });
        }
      }
      updateDownloads();
    } catch {
      // Keep default safe disabled state when backend is unreachable
    }
  };

  const updateCategory = () => {
    const url = new URL(location.href);
    category === "all"
      ? url.searchParams.delete("category")
      : url.searchParams.set("category", category);
    history.replaceState(null, "", url);
    cancelReveals();
    render();
  };
  document.querySelectorAll<HTMLButtonElement>("[data-category]").forEach((b) =>
    b.addEventListener("click", () => {
      category = b.dataset.category!;
      updateCategory();
    }),
  );
  search.addEventListener("input", () => { cancelReveals(); render(); });
  render();
  catalogEl.querySelectorAll(".resource-section").forEach((section, i) => reveal(section, 160 + i * 90, 20));
  void loadAvailability();
}
