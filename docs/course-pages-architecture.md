# Course Pages & 3D Optics Visualization Architecture

## 1. Overview & System Purpose

This document provides a factual, maintainer-grade reference for the reusable course presentation architecture, the physical 3D Optics Laboratory simulation, and the download management subsystem implemented in the IUT Physics Library (`Ashin-Team/iutphtest`).

### Core Architecture Pillars

1. **Reusable Course Presentation System (`src/coursePage.ts`):** A unified, non-blocking page engine powering dedicated detail views for all 11 curated courses (9 laboratory, 2 theory) defined in `src/collections.ts`.
2. **Flagship 3D Optics Pilot (`src/courseVisuals/optics.ts`):** A physically coherent, borderless Three.js wave interference and Fraunhofer diffraction simulation for the Optics Laboratory (`lab-optics`, 17 published files).
3. **Restrained Text-First Presentation (`src/coursePresentation.ts`):** The remaining 10 courses use an elegant, restrained text-first layout (`visualKind: "text-only"`), completely eliminating speculative prose, synthetic artwork, and unverified mock visual scenes.
4. **Normalized Substring Search (`src/globalSearch.ts`):** Fast, deterministic substring search across courses and all 86 published resources with Arabic/Persian NFKC normalization, diacritic removal, and keyboard navigation (`Ctrl+K`, `Cmd+K`, `/`).
5. **Centralized Download Manager (`src/downloadManager.ts`):** Centralized download verification, availability caching, hidden-iframe dispatch (`#download-frame`), and transient error recovery without full-page reloads.
6. **Backward Compatibility Adapter (`src/main.ts`):** Preserves the bare `/library.html` route for existing bookmarks and automated tests, while steering primary homepage navigation cleanly toward educational collections (`#courses`).

---

## 2. Information Architecture & Routing

### 2.1 Route Map & Behavior

| URL Pattern | Engine | Purpose & Presentation |
| :--- | :--- | :--- |
| `/index.html` or `/` | `src/main.ts` | Homepage with original kinetic dipole hero, 11 educational collection cards, and global search. |
| `/library.html?course=<slug>` | `src/coursePage.ts` | Dedicated course detail page. If `lab-optics`, mounts the 3D wave simulation; for the other 10 courses, renders a restrained text-first hero. |
| `/library.html` (bare) | `src/main.ts` | Backward-compatibility catalog displaying all 86 published resources across 11 courses. |
| `/library.html?course=<invalid>` | `src/coursePage.ts` | Friendly Persian error boundary (`renderInvalidCourseError`) with a direct CTA returning to `#courses`. |
| `/library.html?course=<slug>#resource-<id>` | `src/coursePage.ts` | Course deep link: scrolls directly to the target resource card and applies a temporary pulse highlight. |

### 2.2 Homepage CTA Decisions

The bare `/library.html` route is maintained as an unpromoted backward-compatibility endpoint, not a competing primary browsing destination.
- **Primary CTA (`.hero-actions .primary`):** Targets `href="#courses"` ("مشاهده دوره‌های آموزشی") to guide students directly to the 11 curated course cards.
- **Secondary CTA (`.hero-actions .secondary`):** Targets `href="#global-search-anchor"` ("جست‌وجو در منابع") to provide direct access to the search input.
- **Dual Scroll Avoidance:** The two hero CTAs perform distinct actions rather than duplicating the same jump.

### 2.3 Search Mechanics: Global vs. Course-Scoped

* **Global Search (`src/globalSearch.ts`):**
  * Accessible via `#home-search-input`, persistent header trigger, mobile nav button, or keyboard shortcuts (`Ctrl+K`, `Cmd+K`, `/`).
  * Performs **normalized substring matching** (not approximate edit-distance/fuzzy search).
  * Normalization pipeline:
    - Unicode NFKC decomposition and recomposition.
    - Character unification: Arabic Yeh (`ي`, `ى`) $\to$ Persian Yeh (`ی`); Arabic Kaf (`ك`) $\to$ Persian Kaf (`ک`).
    - Stripping of Persian/Arabic vowels and tashkeel diacritics (`َ ُ ِ ً ٌ ٍ ّ ْ`).
    - Normalization of Zero-Width Non-Joiner (ZWNJ / `\u200C`) and whitespace collapse.
  * Search results generate direct deep links: `/library.html?course=<slug>#resource-<id>`.
* **Course-Scoped Search (`src/coursePage.ts`):**
  * Operates on `#course-local-search` within the active course.
  * Filters the active course resources concurrently with category pill filters (`همه`, `دستورکار`, `گزارشکار`, `جزوه`, `کتاب مرجع`).
  * Renders an accessible empty state with a reset button (`#course-reset` / "پاک کردن فیلترها و جست‌وجو") that restores full course resources.

---

## 3. Curated Courses & Canonical Registry

The system catalogs exactly **11 courses** and **86 published resources** strictly matching `src/collections.ts` and `src/catalog.ts`.

| # | Course Slug | Persian Title | Type | Level | Published Files | Hero Presentation |
| :-: | :--- | :--- | :--- | :--- | :-: | :--- |
| 1 | `lab-optics` | آزمایشگاه اپتیک | laboratory | کارشناسی | 17 | 3D Wave Interference Pilot (`optics-3d`) |
| 2 | `lab-physics-1` | آزمایشگاه فیزیک پایه ۱ | laboratory | کارشناسی | 11 | Restrained text-first (`text-only`) |
| 3 | `lab-physics-2` | آزمایشگاه فیزیک پایه ۲ | laboratory | کارشناسی | 10 | Restrained text-first (`text-only`) |
| 4 | `lab-physics-3` | آزمایشگاه فیزیک ۳ | laboratory | کارشناسی | 2 | Restrained text-first (`text-only`) |
| 5 | `lab-advanced-physics` | آزمایشگاه فیزیک پیشرفته | laboratory | کارشناسی | 7 | Restrained text-first (`text-only`) |
| 6 | `lab-solid-state` | آزمایشگاه حالت جامد | laboratory | کارشناسی | 15 | Restrained text-first (`text-only`) |
| 7 | `lab-modern-physics` | آزمایشگاه فیزیک جدید | laboratory | کارشناسی | 1 | Restrained text-first (`text-only`) |
| 8 | `lab-chemistry` | آزمایشگاه شیمی عمومی | laboratory | کارشناسی | 14 | Restrained text-first (`text-only`) |
| 9 | `lab-nuclear-physics` | آزمایشگاه فیزیک هسته‌ای | laboratory | کارشناسی | 1 | Restrained text-first (`text-only`) |
| 10 | `modern-physics` | فیزیک جدید | theory | کارشناسی | 7 | Restrained text-first (`text-only`) |
| 11 | `physics-3` | فیزیک ۳ | theory | کارشناسی | 1 | Restrained text-first (`text-only`) |

**Total Published Catalog Resources:** Exactly **86**.

---

## 4. Architecture Interfaces

### 4.1 Course Presentation Interface (`src/coursePresentation.ts`)

```typescript
export interface CoursePresentation {
  slug: string;
  titleFa: string;
  level: "کارشناسی";
  type: "laboratory" | "theory";
  tagline: string;
  description: string;
  topics: string[];
  visualKind: "optics-3d" | "text-only";
  loadVisual?: () => Promise<{ default: (container: HTMLElement) => Promise<CourseVisualScene> }>;
}
```

- Only `lab-optics` configures `visualKind: "optics-3d"` and `loadVisual: () => import("./courseVisuals/optics.js")`.
- The remaining 10 courses explicitly configure `visualKind: "text-only"` with no `loadVisual` or SVG schematic.

### 4.2 3D Visual Scene Interface (`src/courseVisuals/types.ts`)

```typescript
export type CourseVisualState =
  | "loading"
  | "running"
  | "paused"
  | "static"
  | "context-lost"
  | "disposed";

export interface CourseVisualScene {
  readonly state: CourseVisualState;
  resize(width: number, height: number, pixelRatio?: number): void;
  pause(): void;
  resume(): void;
  dispose(): void;
  getElement(): HTMLElement;
}
```

---

## 5. Non-Blocking Mount Lifecycle

To ensure optimal performance and prevent WebGL initialization from stalling user interaction, `CoursePageView.mount()` enforces a strict rendering order:

1. **Immediate DOM Insertion:** Hero structure, breadcrumb navigation, and catalog scaffolding are injected into the container.
2. **Synchronous Catalog Render (`renderCatalog()`):** Resource cards and category filters are rendered immediately. Users can search, filter, and inspect files before any WebGL assets are evaluated.
3. **Asynchronous Availability (`loadAvailability()`):** Centralized download availability is fetched in the background from `/api/resources` without blocking UI.
4. **Lazy Visual Loading (`initHeroVisual()`):**
   - If `visualKind === "optics-3d"`, dynamically imports `./courseVisuals/optics.js`.
   - Checks `window.matchMedia("(prefers-reduced-motion: reduce)")`. If reduced motion is active, sets `state = "static"`, renders a single settled frame, and halts the animation loop.
   - If WebGL initialization throws or the context cannot be created, catches error cleanly, unmounts the canvas, and reveals `.course-static-fallback` SVG without throwing or degrading page functionality.

---

## 6. Physical Model & Implementation of the Optics Simulation

The 3D Optics simulation (`src/courseVisuals/optics.ts`) models a physical Young's double-slit interference and diffraction apparatus along an optical rail.

### 6.1 Mathematical Formulation

1. **Fraunhofer Diffraction Factor (Single Slit):**
   For slit width $a$, wavelength $\lambda$, and angular position $\theta$:
   $$\beta = \frac{\pi a \sin\theta}{\lambda}, \quad \operatorname{sinc}(\beta) = \frac{\sin\beta}{\beta}$$
   $$F_{\text{diff}}(\theta) = \operatorname{sinc}^2(\beta)$$
2. **Interference Factor (Double Slit):**
   For slit separation $d$:
   $$\alpha = \frac{\pi d \sin\theta}{\lambda}$$
   $$F_{\text{interf}}(\theta) = \cos^2(\alpha)$$
3. **Combined Intensity Profile:**
   $$I(\theta) = I_0 \cdot F_{\text{diff}}(\theta) \cdot F_{\text{interf}}(\theta) = I_0 \left(\frac{\sin(\frac{\pi a \sin\theta}{\lambda})}{\frac{\pi a \sin\theta}{\lambda}}\right)^2 \cos^2\left(\frac{\pi d \sin\theta}{\lambda}\right)$$
4. **2D Wavefield Superposition:**
   For two coherent secondary sources at $(x_1, y_1)$ and $(x_2, y_2)$ propagating across radial distances $r_1, r_2$:
   $$z(x, y, t) = \frac{A}{\sqrt{r_1}} \cos(k r_1 - \omega t) + \frac{A}{\sqrt{r_2}} \cos(k r_2 - \omega t)$$
   where $k = 2\pi / \lambda$ and amplitude decays as $1/\sqrt{r}$ per cylindrical wave conservation.

### 6.2 Key Scientific & Engineering Fixes

- **Primitive Fix:** Replaced invalid `InstancedMesh` with `LineBasicMaterial` by authentic `THREE.Line` arc geometry with radial $1/\sqrt{r}$ amplitude decay.
- **Screen Visibility:** Replaced solid occlusion box with an open peripheral frame (top, bottom, side bars), leaving the detector screen face 100% visible from all camera angles.
- **Texture Performance:** Pre-computes the far-field intensity distribution once onto a 2D offscreen canvas texture at initialization, eliminating per-frame pixel processing loops in `requestAnimationFrame`.
- **PBR Materials & Lighting:** Four-point balanced studio lighting (Hemisphere ambient, Key warm light, Rim cool light, Laser accent light) across metallic/roughness PBR materials (optical rail, mounts, laser body, detector plate).
- **Responsive Framing:**
  - Desktop: Oblique 3/4 perspective showing the laser source, dual-slit diaphragm, propagating wavefield, and detector screen.
  - Mobile: Elevated centered camera framing keeping the apparatus visible behind typography.
- **State Synchronization:** Canvas container exposes dynamic `data-motion` attribute (`running`, `static`, `paused`, `context-lost`, `disposed`) for accessibility and automated lifecycle testing.

---

## 7. Mobile Hero Integration Invariants

On mobile viewports ($< 700\text{px}$):
1. **Unified Composition:** The 3D canvas is embedded inside `.course-hero-optics` behind a subtle radial scrim (`radial-gradient`), eliminating the awkward detached 300px box beneath the CTA.
2. **Bounded Vertical Footprint:** Hero height is constrained to $380\text{px} - 410\text{px}$.
3. **Fast Resource Reach:** First resource heading offset is maintained at $\sim 940\text{px}$, allowing users to reach educational files within one scroll gesture.
4. **Touch Safety:** Pointer hit-testing ensures all hero text, CTAs, and filter buttons are fully clickable ($\ge 44\text{px} \times 44\text{px}$) with zero event interception by WebGL canvases.

---

## 8. Download Subsystem (`src/downloadManager.ts`)

The download architecture decouples file downloads from catalog rendering:
- **Availability Cache:** Queries `/api/resources` once and caches availability records (`DownloadAvailability`), preventing redundant network queries.
- **Pre-Flight Verification:** On click, queries `/api/download/:id/check`. If available, sets `src` on hidden `#download-frame` to trigger browser native download.
- **Transient vs. Permanent Errors:**
  - `status === "upstream_error"` (503): Displays toast feedback and keeps button enabled and focused for retry.
  - `status === "missing" | "ambiguous" | "invalid_mime"`: Updates button state to disabled ("ناموجود").
- **Message Listener:** Listens for `physics-library:download-error` via `window.addEventListener("message")` to capture iframe errors securely.

---

## 9. Verification & Automated Test Suite

All functionality is verified by Playwright tests running against production-built artifacts:

```bash
# Typecheck and build client and server
npm run build

# Run Playwright test suite
npm test
```

### Test Suite Results (100% Passing)

| Test File | Test Count | Status | Scope |
| :--- | :-: | :-: | :--- |
| `tests/optics.spec.js` | 7 | Passed | Math models (`sinc`, `diffraction`, `interference`), WebGL mount, non-blocking render, reduced motion, fallback SVG, negative control, mobile bounds. |
| `tests/ui.spec.js` | 37 | Passed | RTL layouts (320px to 1920px), multi-column grids, navigation, Persian search, empty state reset, 11 course routes, compatibility adapter, mobile hamburger drawer. |
| `tests/hero.spec.js` | 9 | Passed | Kinetic dipole field mathematics, pointer bounded displacement, WebGL fallback, context loss recovery, responsive camera framing. |
| `tests/motion.spec.js` | 13 | Passed | Page entrance motion, visibility observer pause/resume, availability preserving DOM focus, keyboard skip links, touch scroll. |
| `tests/download.spec.js` | 2 | 1 Passed, 1 Skipped | Hidden-iframe download flow, multi-status XML parser, XSS payload defense. *(Live IUTBox smoke test skipped when env unset)* |
| `tests/backend.spec.js` | 6 | Passed | HTTPS config enforcement, curated 86-file catalog data model validation, 4-level WebDAV path matching, health/download endpoints. |
| **Total** | **74** | **73 Passed, 1 Skipped** | **0 Failures across the entire repository.** |
