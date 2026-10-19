# IUTBox Resource Migration & Public Physics Library Handoff Report

- **Project**: Physics Library (دانشکده فیزیک دانشگاه صنعتی اصفهان)
- **Feature Branch**: `feat/iutbox-resource-migration`
- **Base Commit**: `43544a7e127533f761a263a26adfc839feefc721` (`main`)
- **Audit Reference Branch**: `audit/iutbox-inventory-reaudit-2026-10-20` (Commit `e5b79a1`)
- **Execution Date**: 2026-10-20
- **Verification Status**: 30/30 Invariants Passed · 37/37 Automated Tests Passed · 0 Regressions

---

## Executive Summary

This handoff documents the end-to-end migration of the public Physics Library from its obsolete 10-item demo inventory to the complete, verified 86-resource, 11-collection real-world Nextcloud WebDAV repository (`IUTBox`). 

The migration completely eliminates the hardcoded legacy reports (`report-1` through `report-9`), introduces an explicit curated catalog architecture with stable deterministic identifiers, implements a multi-format (PDF, DOCX, XLSX, JPG) safe WebDAV download resolver with recursive `Depth: 1` fallback, upgrades the responsive Persian RTL dark visual interface, and validates full accessibility and layout compliance across six responsive breakpoints (320px to 1920px).

---

## Section A: Target Inventory Summary

The verified snapshot was established through direct WebDAV `PROPFIND` auditing against the live IUTBox public share (`token: 4sEf8iFHzTbo23e`) and confirmed against raw server archive headers.

| Metric | Verified Value | Validation Invariant |
| :--- | :--- | :--- |
| **Total Curated Files** | **86 files** | Invariant #01, #12, #13, #15 |
| **Total Directories** | **41 directories** (1 share root + 40 subfolders) | Invariant #02, #03, #08, #09 |
| **Total Leaf Size** | **486,978,155 bytes** (~464.42 MiB) | Invariant #11, #15, #17, #28 |
| **Server Archive Size** | **486,978,155 bytes** (Delta: 0 bytes) | Invariant #28 |
| **Distinct Courses / Collections** | **11 collections** (9 laboratory, 2 theory) | Invariant #14, #15 |
| **Empty Directories** | **2 directories** | Invariant #20 |

### Format & MIME Distribution

```
┌──────────────────┬────────┬───────────────┬───────────────────────────────┐
│ Extension        │ Count  │ Leaf Bytes    │ MIME Type                     │
├──────────────────┼────────┼───────────────┼───────────────────────────────┤
│ .pdf             │ 83     │ 486,819,657   │ application/pdf               │
│ .docx            │ 1      │ 83,864        │ application/vnd.openxmlfor... │
│ .xlsx            │ 1      │ 15,845        │ application/vnd.openxmlfor... │
│ .jpg             │ 1      │ 58,789        │ image/jpeg                    │
├──────────────────┼────────┼───────────────┼───────────────────────────────┤
│ Total            │ 86     │ 486,978,155   │                               │
└──────────────────┴────────┴───────────────┴───────────────────────────────┘
```

### Course Breakdown

1. **آزمایشگاه اپتیک** (`lab-optics`): 17 resources · 1 manual, 15 reports, 1 supplementary (.xlsx) · 13,831,437 bytes
2. **آزمایشگاه فیزیک پایه ۱** (`lab-physics-1`): 11 resources · 11 reports · 10,757,698 bytes
3. **آزمایشگاه فیزیک پایه ۲** (`lab-physics-2`): 10 resources · 10 reports · 11,273,838 bytes
4. **آزمایشگاه فیزیک پایه ۳** (`lab-physics-3`): 2 resources · 2 manuals (حرارت و صوت) · 3,098,879 bytes
5. **آزمایشگاه فیزیک تکمیلی** (`lab-advanced-physics`): 7 resources · 1 manual, 6 reports · 73,115,160 bytes
6. **آزمایشگاه حالت جامد** (`lab-solid-state`): 15 resources · 1 manual, 14 reports (including .docx) · 41,208,024 bytes
7. **آزمایشگاه فیزیک جدید** (`lab-modern-physics`): 1 resource · 1 manual · 3,554,954 bytes
8. **آزمایشگاه شیمی** (`lab-chemistry`): 14 resources · 1 manual, 13 reports · 62,423,735 bytes
9. **آزمایشگاه فیزیک هسته‌ای** (`lab-nuclear`): 1 resource · 1 manual · 15,082,107 bytes
10. **فیزیک جدید** (`modern-physics`): 7 resources · 1 lecture, 1 assignment, 1 exam, 2 textbooks, 2 solutions · 198,397,489 bytes
11. **فیزیک پایه ۳** (`physics-3`): 1 resource · 1 lecture (دکتر شیرزاد) · 54,234,834 bytes

---

## Section B: Discrepancy & Legacy Cleanup Analysis

### 1. Complete Elimination of Legacy Demo Items
The previous repository contained 10 hardcoded mock resources (`report-1` through `report-9` plus a mock modern physics manual). 
- Legacy IDs `report-1` .. `report-9` were purged from catalog and client views.
- Requesting `/api/download/report-1` safely fails with `404 Not Found` and does not attempt any remote request or redirection.
- Automated tests verify that no legacy IDs or old filenames exist anywhere in the active catalog.

### 2. Resolution of Prior Audit Inconsistencies
Previous informal notes contained significant counting and classification errors:
- **آز هسته‌ای**: Previously misquoted as 8 files / 51.02 MB. Actual verified content is exactly **1 file / 15,082,107 bytes** (`دستورکار-آزمایشگاه-فیزیک-هسته_ای.pdf`).
- **آز شیمی**: Previously misquoted as 18 files / 18.36 MB. Actual verified content is exactly **14 files / 62,423,735 bytes** (1 general chemistry manual + 13 experiment reports).
- **آز پایه ۳**: Previously misquoted as 1 file / 2.75 MB. Actual verified content is **2 manuals / 3,098,879 bytes** (حرارت و صوت).

### 3. Deep Folder Hierarchy & Encoding Nuances
Files reside up to 4 directory levels deep on Nextcloud (e.g., `آزمایشگاه‌ها/آز اپتیک/گزارشکار/گزارشکار تایپ شده دوران مجازی/تداخل امواج.pdf`).
- File paths contain Persian Zero-Width Non-Joiner characters (ZWNJ `\u200C`), adjacent spaces (`حلقه _پسماند.pdf`), and mixed Arabic/Persian letterforms (e.g. `ي` vs `ی`, `ك` vs `ک`).
- Exact relative paths on the server are strictly preserved without normalization when communicating with WebDAV, while display search applies normalized Unicode NFKC matching.

---

## Section C: Information Architecture & URL Model

### 1. Route Contract
- **Home (`/` or `/index.html`)**: Features the kinetic physics hero, total dynamic catalog counters, and an 11-collection directory grid with category breakdown badges.
- **Library (`/library.html`)**: Serves the complete resource catalog with:
  - Query parameters: `?course=<courseSlug>&category=<categoryType>`
  - Back/forward navigation and reload safely preserve active filter state.
  - Selecting "همه دوره‌ها" removes the `course` parameter from the URL cleanly.

### 2. Catalog Schema (`CuratedResource`)
```typescript
interface CuratedResource {
  id: string;               // Stable 16-hex deterministic hash (e.g., 'file_82934b4f2d9f60e3')
  courseId: string;         // Slug of parent course (e.g., 'lab-optics')
  category: ResourceCategory; // 'manual' | 'report' | 'lecture' | 'assignment' | 'exam' | 'textbook' | 'solution' | 'supplementary'
  title: string;            // Curated Persian title (e.g., 'گزارشکار آزمایش تداخل‌سنج')
  filename: string;         // Exact source filename on IUTBox
  relativePath: string;     // Exact WebDAV path relative to share root
  extension: '.pdf' | '.docx' | '.xlsx' | '.jpg';
  mimeType: string;         // Canonical MIME
  sizeBytes: number;        // Audited exact integer byte length
  published: boolean;       // Visibility switch
  subgroup?: string;        // Context tag (e.g., 'دستنویس (نیمسال ۴۰۳۲)', 'کتاب و حل‌المسائل کرین')
  requiresReview?: boolean; // Copyright / publication review flag for textbooks
}
```

---

## Section D: Back-End Resolver & WebDAV Strategy

### 1. Two-Tier Discovery (`Depth: infinity` with `Depth: 1` Fallback)
1. Nextcloud instances frequently restrict or rate-limit `PROPFIND` requests with `Depth: infinity` (returning `403 Forbidden` or `400 Bad Request`).
2. Our resolver implements a robust fallback: if `Depth: infinity` fails, it initiates an asynchronous, deduplicated breadth-first traversal issuing `Depth: 1` `PROPFIND` requests across subfolders.
3. If an infinity response succeeds but returns only top-level nodes (shallow response), the resolver detects the lack of nested resources and triggers recursive discovery automatically.

### 2. Path Matching & Validation
- Direct matching checks exact decoded relative paths against the curated catalog allowlist.
- Paths attempting directory traversal (`..`), absolute URIs, or cross-token roots are rejected immediately.
- Traversal breadth and depth are strictly bounded (maximum 50 folders, maximum depth 6) to prevent recursion exhaustion.

### 3. Safe 302 Redirection & Caching
- File downloads never proxy large byte payloads (hundreds of megabytes) through the Node application process.
- Upon client download request (`GET /api/download/:id`), the backend validates the resource ID against the curated allowlist, performs an upstream `HEAD` request to verify existence and MIME type, and returns an HTTP `302 Found` with `Location` pointing directly to the validated Nextcloud DAV URL.
- HEAD verification results are cached for 60 seconds with an LRU cache (capped at 500 items).

---

## Section E: Client Application Architecture

### 1. Reactive UI & State
- Course selection is rendered through a horizontally scrollable pill carousel (`.course-pills`) with active selection indicators and live item counters.
- Resource category filters wrap responsively with Persian labels and count badges.
- Bidirectional search supports Arabic/Persian letter variants (ك/ک, ي/ی, diacritics, ZWNJ).

### 2. Hidden IFrame Download Mechanism
- When a user clicks a validated download button, the application dynamically creates a sandboxed hidden iframe (`#download-frame`) pointing to `/api/download/:id`.
- The user remains uninterrupted on the library browse page; no blank browser tabs or external Nextcloud interfaces are opened.
- In-flight check states provide visual spinner feedback and accessible `aria-busy` indicators.

---

## Section F: Security & Safety Posture

1. **Origin Confinement**: All downloads are restricted to the configured `IUTBOX_BASE_URL` origin and share token.
2. **Allowlist Integrity**: Files not explicitly present in `src/catalog.ts` cannot be discovered, enumerated, or downloaded. If an unauthorized file is added to the remote Nextcloud share, it remains completely inaccessible through the API.
3. **MIME Verification**: Strict MIME allowlist (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `image/jpeg`). Unexpected MIME types are rejected.
4. **HTML Injection Defense**: All user queries, titles, filenames, and WebDAV metadata are sanitized using `escapeHtml()` prior to DOM insertion.
5. **No Memory Pressure**: By enforcing HTTP 302 redirects for binary payloads, server RAM usage remains flat regardless of concurrent downloads of 50MB+ textbooks.

---

## Section G: Testing Strategy & Results

```
Test Suite Execution Summary:
══════════════════════════════════════════════════════════════════
  tests/backend.spec.js          5 passed (5 tests)
  tests/download.spec.js         1 passed, 1 skipped (live optional)
  tests/motion.spec.js          12 passed (12 tests)
  tests/ui.spec.js              19 passed (19 tests)
  docs/audits/iutbox/validate-invariants.mjs  30 passed (30 invariants)
══════════════════════════════════════════════════════════════════
  Total Test Count:             37 Automated Playwright Tests Passed
  Invariant Checks:             30 Audited Inventory Checks Passed
  Failures:                     0
```

### Coverage Highlights
- **Curated Catalog Invariants**: Byte sum equality, unique IDs, unique paths, absence of legacy reports.
- **Backend Edge Cases**: Malformed XML, 4-level deep paths, invalid tokens, traversal attacks, upstream network timeouts.
- **Download Flows**: Iframe target isolation, disabled button click prevention, 404 for obsolete IDs.
- **UI & Motion**: Entrance animations, prefers-reduced-motion fallback, wave lifecycle intersection observer pause/resume, responsive column scaling.

---

## Section H: Visual & Responsive QA

Chromium visual regression tests were executed and visually inspected at all required viewport breakpoints:

1. **320px (Narrow Mobile)**:
   - Single-column collection directory.
   - Course pills scroll smoothly horizontally without overflowing the page.
   - Category filter buttons wrap cleanly onto 3 rows with 44px+ tap targets.
   - No horizontal page scroll (`document.documentElement.scrollWidth <= innerWidth`).
2. **360px & 375px (Standard Mobile)**:
   - Two-column collection directory on home page.
   - Persian filenames wrap gracefully within `<bdi dir="ltr">` badges.
3. **768px (Tablet)**:
   - Three-column collection directory.
   - Library search bar expands beside category group.
4. **1024px & 1440px (Desktop)**:
   - Four-column collection directory.
   - Full 4-column data table for library reports (Row number, Title + tags, Filename, Download button).
5. **1920px (Large Desktop)**:
   - Centered container (`max-width: 1280px`), balanced margins, high-contrast dark theme aesthetics.

---

## Section I: Performance & Resource Footprint

- **Client Bundle**: `main.js` (69.64 kB / 14.73 kB gzip), `main.css` (25.56 kB / 5.65 kB gzip).
- **Fonts**: Self-hosted WOFF2 subsets for Vazirmatn and Estedad (no external Google Fonts requests).
- **Resolver Memory**: Zero file buffering; HEAD cache LRU bounded at 500 entries (< 100 KB memory overhead).
- **Network Overhead**: Catalog is embedded statically in client bundle for instant instant-search with zero round-trip latency.

---

## Section J: Production Deployment Considerations

1. **Environment Variables**:
   - `IUTBOX_BASE_URL`: Defaults to `https://iutbox.iut.ac.ir`
   - `IUTBOX_SHARE_URL`: Full public share URL (e.g. `https://iutbox.iut.ac.ir/index.php/s/4sEf8iFHzTbo23e`)
   - `IUTBOX_SHARE_TOKEN`: Extracted share token (`4sEf8iFHzTbo23e`)
2. **Upstream Rate Limiting**: Nextcloud rate limits are mitigated by caching HEAD checks for 60 seconds and avoiding periodic poll loops.
3. **Offline Share Graceful Degradation**: If IUTBox is offline, `/api/resources` marks items as `missing` with a Persian localized reason; buttons display "ناموجود" and provide user feedback without throwing unhandled exceptions.

---

## Section K: File-by-File Change Log

| File Path | Action | Description |
| :--- | :--- | :--- |
| `src/catalog.ts` | Overwritten | Curated inventory of 86 files with stable IDs, exact paths, sizes, categories, and review flags. |
| `src/collections.ts` | Overwritten | Formal definitions for 11 educational courses (9 labs, 2 theory) with slugs, titles, and icons. |
| `src/main.ts` | Modified | Added course pills, multi-category filters, breadcrumbs, download feedback, and iframe triggers. |
| `src/style.css` | Modified | Responsive styling for course pills, category wrapping, format badges, and overflow protection. |
| `src/server/webdav.ts` | Modified | Multi-format MIME support, Depth: 1 recursive traversal, and safe XML response parsing. |
| `src/server/resolver.ts`| Modified | Curated path matching, safe 302 redirection, HEAD cache, and legacy ID denial. |
| `src/scripts/verify-iutbox.ts` | Modified | Updated verification script checking 86 curated resources against live share. |
| `scripts/build-catalog.mjs` | Created | Generator script mapping verified audit data into TypeScript catalog definitions. |
| `tests/backend.spec.js`| Modified | Updated tests for 86-file model, 11 courses, non-PDF types, and traversal security. |
| `tests/download.spec.js`| Modified | Refactored download assertions for new catalog items (Fraunhofer PDF, XLSX, DOCX). |
| `tests/motion.spec.js` | Modified | Corrected Michelson search category counts and wave lifecycle pause assertions. |
| `tests/ui.spec.js` | Modified | Added assertions for 86 resources, 12 course pills, 11 collections, and mobile tap targets. |
| `docs/audits/iutbox/*` | Created | Full audit evidence files, raw XML, raw JSON, report, and 30 invariant validator. |
| `docs/implementation/*`| Created | Comprehensive handoff documentation. |

---

## Section L: Verification Runbook

To reproduce and verify the implementation from scratch on the feature branch:

```bash
# 1. Ensure active branch is feat/iutbox-resource-migration
git status

# 2. Verify all 30 audit invariants
node docs/audits/iutbox/validate-invariants.mjs

# 3. Clean build (TypeScript compile + Vite build)
npm.cmd run build

# 4. Run automated test suite
npx.cmd playwright test

# 5. Optional live IUTBox smoke test (requires live internet)
$env:IUTBOX_SHARE_URL="https://iutbox.iut.ac.ir/index.php/s/4sEf8iFHzTbo23e"
npx.cmd playwright test tests/download.spec.js -g "LIVE IUTBox"
```

---

## Section M: Outstanding Items & Human Review Recommendations

1. **Textbook Copyright Review**:
   - `file_8c26bb7a4eb1da72`: کتاب فیزیک جدید تیپلر (ویرایش ششم) (`RequiresReview: true`)
   - `file_d2ec0ea777f1164d`: کتاب فیزیک جدید کرین (ترجمه فارسی) (`RequiresReview: true`)
   - These two files are flagged in the catalog. While present in the shared repository, university policy or publisher copyright must be cleared before public indexing on high-traffic domains.
2. **Future Enhancements**:
   - Add server-side search indexing if catalog expands past 500 files in future semesters.
   - Support optional batch zip downloads per course if requested by faculty.

---
*Report certified by Antigravity Autonomous Coding Agent.*
