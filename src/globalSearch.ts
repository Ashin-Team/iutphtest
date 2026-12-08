/**
 * Global Search Module for IUT Physics Library
 *
 * Implements unified global search across collections and curated resources
 * with Persian/Arabic character normalization, grouped results, keyboard
 * accessibility, and deep-linking to exact course resources.
 */

import { resources, normalize, CATEGORY_LABELS, type CuratedResource } from "./catalog.js";
import { collections, type Course } from "./collections.js";

export interface GlobalSearchResult {
  courses: Course[];
  resources: Array<{
    resource: CuratedResource;
    course: Course | undefined;
  }>;
  totalMatches: number;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const number = (n: number): string => n.toLocaleString("fa-IR");

export function searchGlobal(rawQuery: string): GlobalSearchResult {
  const normQuery = normalize(rawQuery);
  if (!normQuery) {
    return { courses: [], resources: [], totalMatches: 0 };
  }

  // 1. Search Collections
  const matchingCourses = collections.filter((c) => {
    const target = normalize(
      `${c.title} ${c.shortTitle} ${c.description} ${(c.subgroups || []).join(" ")} ${c.type === "laboratory" ? "آزمایشگاه" : "درس نظری"}`
    );
    return target.includes(normQuery);
  });

  // 2. Search Published Resources
  const matchingResources: Array<{ resource: CuratedResource; course: Course | undefined }> = [];
  for (const r of resources) {
    if (!r.published) continue;
    const catLabel = CATEGORY_LABELS[r.category] || "";
    const target = normalize(`${r.title} ${r.filename} ${r.subgroup || ""} ${catLabel}`);
    if (target.includes(normQuery)) {
      const course = collections.find((c) => c.id === r.courseId);
      matchingResources.push({ resource: r, course });
    }
  }

  return {
    courses: matchingCourses,
    resources: matchingResources,
    totalMatches: matchingCourses.length + matchingResources.length,
  };
}

export function renderGlobalSearchResultsHtml(results: GlobalSearchResult, query: string): string {
  if (!query.trim()) return "";

  if (results.totalMatches === 0) {
    return `<div class="global-search-empty">
      <p>هیچ دوره یا فایلی با عبارت «<strong>${escapeHtml(query)}</strong>» یافت نشد.</p>
      <span>می‌توانید نام درس، شماره آزمایش یا نام فارسی/انگلیسی فایل را جست‌وجو کنید.</span>
    </div>`;
  }

  let html = `<div class="global-search-results" role="region" aria-label="نتایج جست‌وجوی سراسری">`;

  // Courses group
  if (results.courses.length > 0) {
    html += `<div class="search-result-group">
      <div class="result-group-header">
        <span class="group-title">مجموعه‌های آموزشی</span>
        <span class="group-count">${number(results.courses.length)} دوره</span>
      </div>
      <div class="search-result-items courses-list">
        ${results.courses
          .map(
            (c) => `<a class="search-course-card" href="./library.html?course=${encodeURIComponent(c.slug)}">
              <div class="search-course-info">
                <span class="search-course-badge">${c.type === "laboratory" ? "آزمایشگاه" : "درس نظری"}</span>
                <h4>${escapeHtml(c.title)}</h4>
                <p>${escapeHtml(c.description)}</p>
              </div>
              <span class="search-card-link">ورود به دوره ←</span>
            </a>`
          )
          .join("")}
      </div>
    </div>`;
  }

  // Resources group
  if (results.resources.length > 0) {
    html += `<div class="search-result-group">
      <div class="result-group-header">
        <span class="group-title">فایل‌ها و اسناد آموزشی</span>
        <span class="group-count">${number(results.resources.length)} فایل</span>
      </div>
      <div class="search-result-items resources-list">
        ${results.resources
          .slice(0, 40) // capped for performance
          .map(({ resource: r, course }) => {
            const courseSlug = course ? course.slug : r.courseId;
            const courseTitle = course ? course.shortTitle : r.courseId;
            const catLabel = CATEGORY_LABELS[r.category] || "فایل";
            return `<a class="search-resource-card" href="./library.html?course=${encodeURIComponent(courseSlug)}#resource-${encodeURIComponent(r.id)}">
              <div class="search-resource-meta">
                <span class="search-resource-course">${escapeHtml(courseTitle)}</span>
                <span class="search-resource-cat">${escapeHtml(catLabel)}</span>
                <span class="search-resource-ext">${escapeHtml(r.extension.replace(".", "").toUpperCase())}</span>
              </div>
              <h4>${escapeHtml(r.title)}</h4>
              <div class="search-resource-filename"><bdi dir="ltr">${escapeHtml(r.filename)}</bdi></div>
            </a>`;
          })
          .join("")}
      </div>
    </div>`;
  }

  html += `</div>`;
  return html;
}
