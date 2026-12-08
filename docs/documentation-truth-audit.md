# Repository Documentation Truth Audit & Discrepancy Matrix

- **Repository**: `Ashin-Team/iutphtest`
- **Target Branch**: `github/develop`
- **Baseline Commit**: `dbda727640a67134c31b529cf0da800c1744c50f` (Merge pull request #9 from Ashin-Team/feat/course-lab-solid-state-visual)
- **Feature Branch**: `fix/docs-develop-truth-sync`
- **Audit Timestamp**: 2026-11-22 UTC
- **Scope**: Documentation-only truth synchronization. Source code, tests, CI workflows, and assets are strictly read-only.

---

## 1. Executive Summary

This audit synchronizes all first-party living and historical documentation with the actual implementation on `develop` following the integration of all six course-specific 3D visualizations (PRs #3 through #9). 

The repository now features:
- Exactly **11 curated courses** and **86 published resources** across 9 laboratories and 2 theoretical courses.
- Exactly **6 courses with dedicated 3D scientific scenes** (`lab-optics`, `lab-physics-1`, `lab-physics-2`, `lab-physics-3`, `lab-advanced-physics`, `lab-solid-state`).
- Exactly **5 courses with restrained text-first layouts** (`lab-modern-physics`, `lab-chemistry`, `lab-nuclear-physics`, `modern-physics`, `physics-3`).
- A total of **278 Playwright tests across 16 spec files** (discovered via `npx playwright test --list`), including **19 deterministic smoke tests** verified by `scripts/verify-smoke-selection.js` and **74 visual QA screenshot cases** in `tests/visual-qa.spec.js`.
- A tiered CI architecture with a fast remote gate (`.github/workflows/verify.yml`, `<120s` operational target) and an opt-in full verification gate (`.github/workflows/full-verify.yml`) triggered on develop PRs via the `run-full-ci` label.

---

## 2. Discrepancy Matrix

| # | Document & Location | Stale / Contradictory Claim | Ground Truth Implementation | Code / Workflow Evidence | Doc Class | Action Taken | Verification |
| :-: | :--- | :--- | :--- | :--- | :-: | :-: | :--- |
| 1 | `docs/course-pages-architecture.md` (Title & §1 lines 1-11) | Architecture is for "3D Optics Visualization" and "10 non-pilot courses are text-only". | Architecture supports six distinct 3D visual scenes and five text-first courses. | `src/coursePresentation.ts:544-619`, `src/courseVisuals/*.ts` | Living | Edited | Verified against course presentations |
| 2 | `docs/course-pages-architecture.md` (§2.1 line 25) | Route map: "If `lab-optics`, mounts the 3D wave simulation; for the other 10 courses, renders a restrained text-first hero." | Route mounts the selected course's registered `visualLoader` (for all 6 3D courses); the other 5 render text-first. | `src/coursePage.ts:135-146, 215-245` | Living | Edited | Verified in `CoursePageView` |
| 3 | `docs/course-pages-architecture.md` (§3 table lines 59-71) | Table marks `lab-physics-2`, `lab-advanced-physics`, and `lab-solid-state` as `text-only`. Inaccurate Persian course titles. | 6 courses are `3d-scene` and 5 are `text-only`. Canonical Persian titles match `src/collections.ts`. | `src/collections.ts:24-279` | Living | Edited | Aligned with collections registry |
| 4 | `docs/course-pages-architecture.md` (§4.1 lines 92-97) | "Three laboratory courses configure `visualKind: "3d-scene"`... remaining 8 courses explicitly configure `visualKind: "text-only"`" | Six courses configure `3d-scene`; five courses configure `text-only`. | `src/coursePresentation.ts:544-619` | Living | Edited | Verified registry entries |
| 5 | `docs/course-pages-architecture.md` (§5 line 126) | "If `visualKind === "3d-scene"`, dynamically imports `./courseVisuals/optics.js`." | Dynamically imports `pres.visualLoader()`, supporting all configured scenes polymorphically. | `src/coursePage.ts:220-229` | Living | Edited | Verified generic loader implementation |
| 6 | `docs/course-pages-architecture.md` (§6) | Only documents Optics Laboratory physical model. | Six modules exist with exported analytical models and dedicated invariant tests. | `src/courseVisuals/*.ts`, `tests/*.spec.js` | Living | Expanded | Retained Optics; added models for 5 other scenes |
| 7 | `docs/course-pages-architecture.md` (§9 lines 215-225) | Outdated test results table totaling "86 tests, 85 Passed, 1 Skipped across 7 files". | Test suite contains 278 discovered tests across 16 files, with 19 smoke tests and 74 visual captures. | `npx playwright test --list`, `scripts/verify-smoke-selection.js` | Living | Edited | Replaced with dynamic inventory & tiered CI contract |
| 8 | `docs/course-pages-architecture.md` (§10) | Missing step-by-step guidance for adding future course heroes. | Detailed maintainer workflow based on established Gitflow and isolation patterns. | `src/courseVisuals/types.ts`, `docs/branching.md` | Living | Added | Full actionable guide added |
| 9 | `README.md` (Architecture & Highlights) | Under-documents the six 3D course heroes and page routes; missing architecture pointer. | Documents all 6 3D scenes, 5 text-first courses, fallback SVGs, and links to architecture doc. | `src/coursePresentation.ts`, `src/style.css` | Living | Edited | Comprehensive architecture summary added |
| 10 | `README.md` (Gitflow & remotes) | Lacked explicit Gitflow Lite remote roles (`github` vs `origin`). | Documented `github` (authoritative) and `origin` (Gitea mirror) with fast-forward rule. | `docs/branching.md`, `git remote -v` | Living | Added | Clear branching & contribution section added |
| 11 | `README.md` (Testing & CI) | Listed only 4 spec files and basic `npm test`. | Covers 16 spec files, `test:smoke` (<120s gate), `test:visual` (74 screenshot tests), and `run-full-ci`. | `package.json`, `.github/workflows/` | Living | Edited | Full testing & CI guide updated |
| 12 | `AGENTS.md` (§4.1, 4.2, 4.4, 7) | Declared fixed "all 228 tests" and "58-test visual QA screenshot battery". | Playwright discovery dynamically lists 278 tests; visual QA contains 74 tests. Pre-authorized docs merge clarified. | `npx playwright test --list`, `tests/visual-qa.spec.js` | Living | Edited | Replaced fragile static counts with dynamic discovery |
| 13 | `docs/branching.md` (§4, 5, Release) | Fixed "all 228 tests" declared in quality gates and release steps. | Replaced with dynamic discovery wording; documented documentary PR workflow and fast-forward mirror checks. | `package.json`, `.github/workflows/` | Living | Edited | Updated quality gates and test commands |
| 14 | `DESIGN.md` (§1, App A, App B, App C) | Stated homepage as "only 3D viewport", course heroes as "future", `.library-intro` as course template, and general 480px mobile height. | 6 course heroes live in `.course-hero-stage` (compact 290–350px mobile heights); `.library-intro` retained only on bare `/library.html`. | `src/style.css:1950-2560`, `src/coursePage.ts` | Living | Edited | Updated implementation details without changing design policy |
| 15 | `UI_UX_MOBILE_ISSUES_REPORT.md` (Archival) | Historical report on commit `de2e134d7f14393aea541dd7b1e201ee8889d911` at repository root without archive separation. | Historical snapshot; moved to `docs/archive/UI_UX_MOBILE_ISSUES_REPORT.md` with minimal root pointer. | `git log -1 de2e134` | Historical | Archived | Moved to archive with updated relative links & root pointer |
| 16 | `docs/implementation/iutbox-resource-migration-handoff.md` (Header & §A) | Historical stats cite "82 published, 4 held for review" from 2026-10-20 migration. | All 86 resources are now published on `develop`. | `src/catalog.ts:7-148` | Historical | Annotated | Added historical snapshot notice linking to current README |
| 17 | `docs/phase2-download-integration.md` (Header) | Historical report citing initial 10-resource Phase 2 milestone for `lab-modern-physics`. | Historical snapshot; system now supports 11 courses and 86 resources. | `src/catalog.ts` | Historical | Annotated | Added historical snapshot notice linking to current README |
| 18 | `docs/archive-identity.md` (Header) | Describes 2D wave hero and initial instrument fragments from commit `464ae41e2f60`. | 2D wave hero superseded by 3D dipole hero sculpture. | `src/hero/` | Historical | Annotated | Added historical snapshot notice linking to current README |
| 19 | `docs/audits/iutbox/IUTBox_Inventory_Evidence.md` & `Reaudit_Report.md` | Audit captures from 2026-10-19 on branch `audit/iutbox-inventory-reaudit-2026-10-20`. | Foundational audit evidence preserved intact. | `docs/audits/iutbox/raw/` | Historical | Annotated | Added concise audit snapshot notice at top |
| 20 | `src/coursePresentation.ts:7-8` (Doc comment) | Stale comment: "Optics Laboratory... and Physics Laboratory 3... feature dedicated 3D visualizations. The other 8 courses use a restrained... layout." | Six courses configure 3D visualizations; five courses are text-first. | `src/coursePresentation.ts:544-619` | Source Comment | Resolved | Header comment synchronized with registry; zero code touched |
| 21 | `src/coursePage.ts:8-9` (Doc comment) | Stale comment: "Only Optics Laboratory (lab-optics) mounts the 3D scientific scene." | Engine mounts scenes for all 6 3D courses polymorphically. | `src/coursePage.ts:215-245` | Source Comment | Resolved | Header comment synchronized with registry; zero code touched |

---

## 3. Targeted Search Patterns & Validation Log

The following 12 targeted patterns were executed across all repository Markdown files to verify that no stale claims remain unaddressed:

| # | Pattern | Matches in Living Docs | Matches in Historical Docs | Status & Resolution |
| :-: | :--- | :-: | :-: | :--- |
| 1 | `"only optics"` | 0 | 0 | Clean. (Source comment in `src/coursePage.ts` logged for future task). |
| 2 | `"optics only"` | 0 | 0 | Clean. |
| 3 | `"other 10"` | 0 (was 1 in architecture doc) | 0 | Corrected to "the other 5 courses". |
| 4 | `"other 8"` | 0 | 0 | Clean. (Source comment in `src/coursePresentation.ts` logged for future task). |
| 5 | `"three laboratory courses"` | 0 (was 1 in architecture doc) | 0 | Corrected to "Six courses configure `visualKind: "3d-scene"`". |
| 6 | `"remaining 8"` | 0 (was 1 in architecture doc) | 0 | Corrected to "The remaining 5 courses". |
| 7 | `"only 3D viewport"` | 0 (was 1 in DESIGN.md) | 0 | Corrected to reflect that 3D viewports exist in hero containers. |
| 8 | `"future course pages"` | 0 (was 2 in DESIGN.md) | 0 | Updated to reflect the six existing implemented course scenes. |
| 9 | `"228 tests"` | 0 (was 5 across AGENTS & branching) | 0 | Replaced with dynamic discovery wording (`npx playwright test --list`). |
| 10 | `"58-test"` / `"58 visual"` | 0 (was 1 in AGENTS.md) | 0 | Replaced with general visual QA screenshot battery description. |
| 11 | `"86 tests"` / `"85 passed"` | 0 (was 1 in architecture doc) | 0 | Replaced with current 278-test inventory and tiered CI specification. |
| 12 | `"82 published"` / `"4 held"` | 0 | 2 (in migration handoff) | Preserved in historical report; annotated with snapshot notice. |

---

## 4. Current Repository Ground Truth

### 4.1 Canonical Courses & Hero Presentation (11 Courses, 86 Resources)

| # | Slug | Persian Title (`src/collections.ts`) | Type | Files | Visual Kind | Scene Module | Static Fallback |
| :-: | :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| 1 | `lab-optics` | آزمایشگاه اپتیک | laboratory | 17 | `3d-scene` | `src/courseVisuals/optics.ts` | `OPTICS_FALLBACK_SVG` |
| 2 | `lab-physics-1` | آزمایشگاه فیزیک پایه ۱ | laboratory | 11 | `3d-scene` | `src/courseVisuals/physics1Projectile.ts` | `PROJECTILE_FALLBACK_SVG` |
| 3 | `lab-physics-2` | آزمایشگاه فیزیک پایه ۲ | laboratory | 10 | `3d-scene` | `src/courseVisuals/physics2Induction.ts` | `INDUCTION_FALLBACK_SVG` |
| 4 | `lab-physics-3` | آزمایشگاه فیزیک پایه ۳ | laboratory | 2 | `3d-scene` | `src/courseVisuals/physics3Expansion.ts` | `EXPANSION_FALLBACK_SVG` |
| 5 | `lab-advanced-physics` | آزمایشگاه فیزیک تکمیلی | laboratory | 7 | `3d-scene` | `src/courseVisuals/advancedPhysicsFlight.ts` | `FLIGHT_FALLBACK_SVG` |
| 6 | `lab-solid-state` | آزمایشگاه حالت جامد | laboratory | 15 | `3d-scene` | `src/courseVisuals/solidStateXrd.ts` | `SOLID_STATE_XRD_FALLBACK_SVG` |
| 7 | `lab-modern-physics` | آزمایشگاه فیزیک جدید | laboratory | 1 | `text-only` | *none* | *none* |
| 8 | `lab-chemistry` | آزمایشگاه شیمی | laboratory | 14 | `text-only` | *none* | *none* |
| 9 | `lab-nuclear-physics` | آزمایشگاه فیزیک هسته‌ای | laboratory | 1 | `text-only` | *none* | *none* |
| 10 | `modern-physics` | فیزیک جدید | theory | 7 | `text-only` | *none* | *none* |
| 11 | `physics-3` | فیزیک پایه ۳ | theory | 1 | `text-only` | *none* | *none* |

### 4.2 Test Discovery Summary (Playwright v1.56.0)

- **Total Test Discovery:** `278 tests across 16 files` (`npx playwright test --list`)
- **Smoke Suite Selection:** `19 tests` across 7 spec files (`node scripts/verify-smoke-selection.js`, `npx playwright test --grep @smoke --list`)
  - `advanced-physics-flight.spec.js` (1)
  - `backend.spec.js` (4)
  - `download.spec.js` (1)
  - `hero.spec.js` (2)
  - `optics.spec.js` (4)
  - `solid-state-xrd.spec.js` (1)
  - `ui.spec.js` (6)
- **Visual QA Suite:** `74 screenshot tests` (`npx playwright test tests/visual-qa.spec.js --list`)

---

## 5. Scope Validation (`git status` & Diff Inspection)

All modified and newly added files strictly adhere to the docs-only scope:
```
Modified:
- AGENTS.md
- DESIGN.md
- README.md
- UI_UX_MOBILE_ISSUES_REPORT.md
- docs/archive-identity.md
- docs/audits/iutbox/IUTBox_Inventory_Evidence.md
- docs/audits/iutbox/IUTBox_Inventory_Reaudit_Report.md
- docs/branching.md
- docs/course-pages-architecture.md
- docs/implementation/iutbox-resource-migration-handoff.md
- docs/phase2-download-integration.md

Added:
- docs/documentation-truth-audit.md
```

Zero executable files, CSS, JavaScript, TypeScript, configurations, tests, dependencies, images, or JSON data were modified.

---

## 6. Documentation Cleanup & Source Comment Alignment (PR #11)

- **Baseline Commit:** `d57056d19862eee52187de6c72222aaf2398233b` (PR #10 merge)
- **Branch:** `fix/docs-mobile-archive-reduced-motion`

### Key Actions Completed:
1. **Historical Audit Archival:**
   - Full historical UI/UX audit report relocated to `docs/archive/UI_UX_MOBILE_ISSUES_REPORT.md` (`git mv`) preserving git history, all 12 findings, measurements, and Persian body.
   - Introductory relative links updated (`../../README.md`, `../course-pages-architecture.md`) and English/Persian archival context headers added.
   - Minimal root pointer file retained at `UI_UX_MOBILE_ISSUES_REPORT.md` to ensure existing references resolve cleanly to the archive location.
2. **Reduced-Motion & Fallback Separation:**
   - Resolved conflation in `README.md` and `DESIGN.md`: clarified that `prefers-reduced-motion` renders a settled, stationary WebGL frame and halts the animation loop, whereas static SVG fallbacks are displayed when WebGL is unavailable or fails to initialize.
3. **Source Documentation Comment Updates:**
   - Updated top-of-file JSDoc headers in `src/coursePage.ts` and `src/coursePresentation.ts` to document all 6 3D courses and 5 text-first courses.
   - Strictly comment-only: 0 lines of executable TypeScript, imports, exports, or types modified.
