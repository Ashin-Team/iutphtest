import "@fontsource/vazirmatn/arabic-400.css";
import "@fontsource/vazirmatn/arabic-500.css";
import "@fontsource/vazirmatn/arabic-600.css";
import "@fontsource/estedad/arabic-600.css";
import "@fontsource/estedad/arabic-700.css";
import "./style.css";
import { filterResources, resources, type Resource } from "./catalog";
import { collections } from "./collections";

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
const library = location.pathname.endsWith("library.html");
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
const home = `<main id="main"><section class="hero"><div class="container hero-grid"><div class="hero-copy">${badge("کتابخانه آزمایشگاه فیزیک")}<h1>دنیای فیزیک،<br> <span>منظم‌تر از همیشه</span></h1><p>دستورکار و گزارشکارهای آزمایشگاه فیزیک،<br class="desktop-break"> در یک مجموعه، کنار هم.</p><div class="hero-actions"><a class="button primary" href="./library.html">مشاهده منابع و فایل‌ها ${icon("arrow")}</a><a class="button secondary" href="./library.html?category=report">گزارشکارها <span class="count">۹</span></a></div></div><div class="wave-panel"><img src="./wave.svg" alt="طرح نمادین تداخل موج‌های فیروزه‌ای و بنفش"><span class="wave-caption" dir="ltr">ψ · λ</span></div></div></section><section class="collection"><div class="container"><div class="section-heading"><div><span class="eyebrow">${icon("flask")} فهرست کتابخانه</span><h2>مجموعه‌های آموزشی</h2><p>دسترسی به مجموعه‌های منابع آزمایشگاه فیزیک</p></div><span class="total"><span class="dot"></span>${number(collections.length)} مجموعه</span></div><div class="collection-grid">${collectionTiles}</div></div></section></main>`;
const libraryPage = `<main id="main" class="container library"><nav class="breadcrumb" aria-label="مسیر صفحه"><a href="./index.html">خانه</a><span aria-hidden="true">‹</span><span>منابع</span><span aria-hidden="true">‹</span><span aria-current="page">آز جدید</span></nav><section class="library-intro">${badge("مجموعه آزمایشگاه · ۱۰ منبع")}<h1>آز جدید</h1><p>مجموعه دستورکارها و گزارشکارهای آزمایشگاه فیزیک</p></section><section class="controls" aria-label="جست‌وجو و دسته‌بندی"><div class="categories" role="group" aria-label="دسته منابع"><button data-category="all">همه <span>۱۰</span></button><button data-category="manual">دستورکار <span>۱</span></button><button data-category="report">گزارشکار <span>۹</span></button></div><div class="search">${icon("search")}<label class="sr-only" for="search">جست‌وجو در فایل‌ها</label><input type="search" id="search" placeholder="جست‌وجو در فایل‌ها..." autocomplete="off"></div></section><div id="catalog"></div><p class="sr-only" id="results-status" role="status"></p></main>`;
document.querySelector<HTMLDivElement>("#app")!.innerHTML =
  header + (library ? libraryPage : home) + footer;
document.title = library ? "آز جدید | کتابخانه فیزیک" : "کتابخانه فیزیک";
const download = (r: Resource) =>
  `<button class="button download" type="button" disabled title="دانلود به‌زودی" aria-label="دانلود ${r.title}؛ به‌زودی">${icon("download")}<span>به‌زودی</span></button>`;
if (library) {
  const params = new URLSearchParams(location.search);
  let category = ["manual", "report"].includes(params.get("category") ?? "")
    ? params.get("category")!
    : "all";
  const search = document.querySelector<HTMLInputElement>("#search")!;
  const render = () => {
    const matches = filterResources(category, search.value);
    const manuals = matches.filter((r) => r.category === "manual");
    const reports = matches.filter((r) => r.category === "report");
    document
      .querySelectorAll<HTMLButtonElement>("[data-category]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.category === category)),
      );
    document.querySelector("#catalog")!.innerHTML =
      (manuals.length
        ? `<section class="resource-section"><div class="list-heading"><h2>دستورکار آزمایشگاه</h2><span>۱ منبع</span></div>${manuals.map((r) => `<article class="manual resource" data-id="${r.id}"><div class="manual-title"><span class="icon-tile">${icon("book")}</span><div><span class="resource-category">دستورکار</span><h3>${r.title}</h3></div></div>${download(r)}</article>`).join("")}</section>`
        : "") +
      (reports.length
        ? `<section class="resource-section reports"><div class="list-heading"><h2>گزارشکارهای آزمایشگاه</h2><span>${number(reports.length)} گزارشکار</span></div><div class="report-list"><div class="table-heading"><span>ردیف</span><span>عنوان آزمایش</span><span>نام اصلی فایل</span><span>دانلود</span></div>${reports.map((r) => `<article class="report-row resource" data-id="${r.id}"><span class="row-number">${number(resources.indexOf(r)).padStart(2, "۰")}</span><h3>${icon("document")}${r.title}</h3><div class="filename"><bdi dir="ltr">${r.filename}</bdi></div>${download(r)}</article>`).join("")}</div></section>`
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
  const updateCategory = () => {
    const url = new URL(location.href);
    category === "all"
      ? url.searchParams.delete("category")
      : url.searchParams.set("category", category);
    history.replaceState(null, "", url);
    render();
  };
  document.querySelectorAll<HTMLButtonElement>("[data-category]").forEach((b) =>
    b.addEventListener("click", () => {
      category = b.dataset.category!;
      updateCategory();
    }),
  );
  search.addEventListener("input", render);
  render();
}
