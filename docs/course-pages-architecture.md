# Course Pages & 3D Optics Visualization Architecture

## 1. Overview & System Purpose

This document provides a factual, maintainer-grade reference for the reusable course presentation architecture, the physical 3D Optics Laboratory simulation, and the download management subsystem implemented in the IUT Physics Library (`Ashin-Team/iutphtest`).

### Core Architecture Pillars

1. **Reusable Course Presentation System (`src/coursePage.ts`):** A unified, non-blocking page engine powering dedicated detail views for all 11 curated courses (9 laboratory, 2 theory) defined in `src/collections.ts`.
2. **Flagship 3D Optics Pilot (`src/courseVisuals/optics.ts`):** A physically coherent, borderless Three.js wave interference and Fraunhofer diffraction simulation for the Optics Laboratory (`lab-optics`, 17 published files).
3. **Restrained Text-First Presentation & Grounded Editorial Copy (`src/coursePresentation.ts`):** Course hero copy is source-grounded in the curated resource catalog (`src/catalog.ts`), strictly describing available files and verified experiments rather than generic syllabus claims. Decorative topic chips (`.course-topics` / `.topic-pill`) have been completely eliminated. The 10 non-pilot courses use an elegant, restrained text-first layout (`visualKind: "text-only"`), completely eliminating speculative prose, synthetic artwork, and unverified mock visual scenes.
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
| 1 | `lab-optics` | آزمایشگاه اپتیک | laboratory | کارشناسی | 17 | 3D Wave Interference Pilot (`3d-scene`) |
| 2 | `lab-physics-1` | آزمایشگاه فیزیک پایه ۱ | laboratory | کارشناسی | 11 | 3D Projectile Motion Hero (`3d-scene`) |
| 3 | `lab-physics-2` | آزمایشگاه فیزیک پایه ۲ | laboratory | کارشناسی | 10 | Restrained text-first (`text-only`) |
| 4 | `lab-physics-3` | آزمایشگاه فیزیک ۳ | laboratory | کارشناسی | 2 | 3D Linear Thermal Expansion (`3d-scene`) |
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
  lead: string;
  secondary?: string;
  visualKind: "3d-scene" | "text-only";
  visualLoader?: () => Promise<{ initCourseVisual: (container: HTMLElement) => Promise<unknown> }>;
  fallbackSvg?: string;
}
```

- Decorative course-topic chips (`.course-topics` / `.topic-pill`) are completely eliminated from all course heroes; hero descriptions are concise, source-grounded statements of the actual indexed inventory.
- Three laboratory courses configure `visualKind: "3d-scene"`:
  - `lab-optics`: Young's double-slit wave interference simulation (`src/courseVisuals/optics.ts`).
  - `lab-physics-1`: Precision projectile launcher and ballistic trajectory simulation (`src/courseVisuals/physics1Projectile.ts`).
  - `lab-physics-3`: Copper-rod linear thermal expansion dilatometer simulation (`src/courseVisuals/physics3Expansion.ts`).
- The remaining 8 courses explicitly configure `visualKind: "text-only"` with no visual loader or synthetic graphic.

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
  dispose(): void;
  getState(): CourseVisualState;
}
```

---

## 5. Non-Blocking Mount Lifecycle

To ensure optimal performance and prevent WebGL initialization from stalling user interaction, `CoursePageView.mount()` enforces a strict rendering order:

1. **Immediate DOM Insertion:** Hero structure, breadcrumb navigation, and catalog scaffolding are injected into the container.
2. **Synchronous Catalog Render (`renderCatalog()`):** Resource cards and category filters are rendered immediately. Users can search, filter, and inspect files before any WebGL assets are evaluated.
3. **Asynchronous Availability (`loadAvailability()`):** Centralized download availability is fetched in the background from `/api/resources` without blocking UI.
4. **Lazy Visual Loading (`initHeroVisual()`):**
   - If `visualKind === "3d-scene"`, dynamically imports `./courseVisuals/optics.js`.
   - Checks `window.matchMedia("(prefers-reduced-motion: reduce)")`. If reduced motion is active, sets `state = "static"`, renders a single settled frame, and halts the animation loop.
   - If WebGL initialization throws or the context cannot be created, catches error cleanly, unmounts the canvas, and reveals `.course-static-fallback` SVG without throwing or degrading page functionality.

---

## 6. Physical Model & Implementation of the Optics Simulation

The 3D Optics simulation (`src/courseVisuals/optics.ts`) models a physical Young's double-slit wave interference apparatus on a machined steel optical bench, combining Fraunhofer single-slit diffraction envelopes with double-slit interference in the far-field approximation.

### 6.1 Scientific Model & Apparatus Arrangement

The apparatus elements are arranged sequentially along the optical bench axis ($y = -0.6$, rail at $y = -1.8$):
1. **Laser Emitter ($x = 3.2$):** A coherent monochromatic laser source rendered in false-colour cyan (`#56d8f5`) for high contrast and visual harmony with the departmental palette (distinguished from physical red 632.8 nm He-Ne emission).
2. **Beam-Conditioning Optic ($x = 2.05$):** A precision brass mounting ring, holder post, and anti-reflective lens element serving as a schematic collimator / beam-expander stage that widens the beam into a coherent sheet spanning $z \in [-0.80, +0.80]$.
3. **Double-Slit Diaphragm ($x = 1.20$):** Machined metal plate with genuine open slit apertures at $z = \pm d/2 = \pm 0.60$ and an opaque central barrier of width $d - a = 0.96$.
4. **Observation Screen ($x = -3.20$):** Observation detector with analytical far-field fringe distribution.

#### Mathematical Formulation

1. **Fraunhofer Diffraction Factor (Single Slit):**
   For slit width $a$, wavelength $\lambda$, and angular position $\theta$:
   $$\beta = \frac{\pi a \sin\theta}{\lambda}, \quad \operatorname{sinc}(\beta) = \frac{\sin\beta}{\beta}$$
   $$F_{\text{diff}}(\theta) = \operatorname{sinc}^2(\beta)$$
2. **Interference Factor (Double Slit):**
   For slit separation $d$:
   $$\alpha = \frac{\pi d \sin\theta}{\lambda}$$
   $$F_{\text{interf}}(\theta) = \cos^2(\alpha)$$
3. **Combined Intensity Profile:**
   $$I(\theta) = I_0 \cdot F_{\text{diff}}(\theta) \cdot F_{\text{interf}}(\theta) = 4 I_0 \left(\frac{\sin(\frac{\pi a \sin\theta}{\lambda})}{\frac{\pi a \sin\theta}{\lambda}}\right)^2 \cos^2\left(\frac{\pi d \sin\theta}{\lambda}\right)$$
4. **Dimensionless Scene Scaling:**
   Parameters are defined in dimensionless scene units: $\lambda = 0.18$, $d = 1.20$, $a = 0.24$, screen distance $L = 4.4$, detector half-width $W/2 = 1.20$.
   - First interference minimum: $\sin\theta_{\text{min}, 1} = \lambda / (2d) = 0.075 \implies z_{\text{min}, 1} \approx 0.331$ scene units.
   - First side bright peak: $\sin\theta_{\text{max}, 1} = \lambda / d = 0.15 \implies z_{\text{max}, 1} \approx 0.668$ scene units.
   - Second interference minimum: $\sin\theta_{\text{min}, 2} = 3\lambda / (2d) = 0.225 \implies z_{\text{min}, 2} \approx 1.016$ scene units.
   All destructive nulls and 3–5 bright fringe bands lie cleanly within the detector width ($[-1.2, +1.2]$).

### 6.2 Key Scientific & Engineering Fixes

- **Slit Geometry Invariants Aligned to Analytical Model:** The physical double-slit aperture width $a$ strictly derives from `OPTICS_CONSTANTS.slitWidth = 0.24` (fixing the prior $0.08$ visual discrepancy). Slit centers are symmetrically placed at $z = \pm d/2 = \pm 0.60$, yielding an exact central opaque divider width of $d - a = 0.96 \ge 0$ and outer wings of $0.48$, eliminating Z-fighting and geometry inversion.
- **Incident Illumination Coherence:** Replaced the previous opaque mechanical slabs with a precision beam expander / collimator optic stage (featuring a brass mounting ring and subtle anti-reflective lens at $x = 2.05$). The expanded illumination forms a restrained, low-opacity coherent corridor spanning $z \in [-0.80, +0.80]$ that terminates cleanly at the barrier front surface ($x = 1.24$). Guided optical ray paths and thin planar wavefront lines trace coherent phase directly into both slit apertures without clipping through the opaque central divider.
- **Outgoing Wavefront Coherence & Schematic Scaling:** Cylindrical wave arcs emerge with a shared phase reference directly from the two aperture coordinates $(x=1.20, z=\pm 0.60)$ and are focused cleanly toward the detector screen. Arc spacing is intentionally schematic and illustrative, explicitly dimensionless, and not optical scale (never mislabeled as literal 632.8 nm He-Ne laser wavelength), preserving educational legibility and preventing visual moiré artifacts.
- **Detector Screen Visibility:** Open peripheral frame (top, bottom, side bars) leaving the detector screen face 100% visible from all camera angles without occlusion.
- **Precomputed Texture Performance:** Pre-computes far-field Fraunhofer intensity distribution once onto a 2D offscreen canvas texture, eliminating per-frame pixel processing loops in `requestAnimationFrame`.
- **PBR Materials & Lighting:** Balanced studio lighting across metallic/roughness PBR materials (optical rail, mounts, laser body, detector plate).
- **Responsive Framing:** Dynamic aspect and width camera calculation on resize, preventing clipping or diorama-shrinking across mobile, tablet, and desktop viewports.
- **State Synchronization & Lifecycle:** Canvas container exposes dynamic `data-motion` attribute (`running`, `static`, `paused`, `context-lost`, `disposed`) for accessibility and automated testing. Disconnects observers, cancels RAF, and disposes GPU resources on unmount.
- **Lifecycle Cleanup on Disposal:** CoursePageView now cleanly unregisters window `popstate` listeners and clears pending anchor highlight timers in `dispose()`, preventing memory leaks and dangling DOM operations across page unmounts.

---

## 7. Mobile Hero Integration & Whitespace Optimization

On mobile viewports ($< 700\text{px}$):
1. **Elimination of Dead Whitespace:** Removed contradictory `min-height: 380px/400px` constraints. The hero height is derived from content with a bounded stage (~$290\text{px}$), bringing the badge, title, and lead into natural proximity with the breadcrumb while eliminating the large empty dark void between the CTA and the resource catalog.
2. **First-Fold Reachability:** The course catalog heading and first resource row appear on the first mobile screen fold ($y \le 600\text{px}$), with `scroll-margin-top: 24px` on `#catalog-section` for smooth anchor jumps.
3. **Unified Composition:** The 3D canvas is embedded inside `.course-hero-lab-optics` behind a subtle linear top-to-bottom mask and balanced text scrim, eliminating detached stage boxes.
4. **Adjacent Header Controls:** Semantic `.header-actions` flex container groups `#header-search-trigger` and `.mobile-nav-toggle` with a 10px visual gap, $\ge 44\text{px} \times 44\text{px}$ touch targets, and identical vertical centering at the end edge opposite the brand in Persian RTL.
5. **Touch Safety:** Pointer hit-testing ensures all hero text, CTAs, and filter buttons are fully clickable ($\ge 44\text{px} \times 44\text{px}$).

---

## 8. Download Subsystem (`src/downloadManager.ts`)

The download architecture decouples file downloads from catalog rendering and restores proven native browser download semantics:
- **Single Hidden Iframe:** Reuses or creates exactly one `#download-frame` hidden iframe document-wide. Downloads occur without opening visible new tabs or navigating away from the course page.
- **Page-Wide In-Flight Check Gate:** Enforces a single active checking gate document-wide with ownership-guarded release (`clearActiveCheckingId(id?: string)`), completely eliminating hidden iframe assignment races on concurrent or rapid multi-button clicks.
- **Pre-Flight Verification & Server Authority:** On click, queries `GET /api/download/:id/check`. Validates `ok && available`, and strictly respects same-origin `downloadPath` returned by the backend with `iframe=1` and timestamp cache-busting.
- **Transient vs. Permanent Errors:**
  - `status === "upstream_error"` (503) or network error: Displays Persian toast feedback and keeps button interactive for immediate retry.
  - `status === "missing" | "ambiguous" | "invalid_mime"`: Updates button state permanently to disabled ("ناموجود") with authoritative Persian status message.
- **Surgical DOM Updates:** Updates only the targeted button DOM without re-rendering the full catalog, preserving user search input, active category filters, and keyboard focus.
- **XSS Defense:** Full HTML entity escaping on all button attributes, labels, and titles.

---

## 9. Verification & Automated Test Suite

All functionality is verified by Playwright tests running against production-built artifacts:

```bash
# Typecheck and build client and server
npm run build

# Run Playwright test suite
npm test
```

### Test Suite Results

| Test File | Test Count | Status | Scope |
| :--- | :-: | :-: | :--- |
| `tests/optics.spec.js` | 12 | Passed | Math models (`sinc`, `diffraction`, `interference`), WebGL mount, non-blocking render, reduced motion, context loss recovery, fallback SVG, negative control, mobile bounds, physical aperture geometry & illumination invariants, incident planar guides replacing slabs, CoursePageView lifecycle disposal, GPU mesh scene graph inspection. |
| `tests/ui.spec.js` | 37 | Passed | RTL layouts (320px to 1920px), multi-column grids, navigation, Persian search, empty state reset, 11 course routes, compatibility adapter, mobile hamburger drawer, adjacent header controls. |
| `tests/hero.spec.js` | 9 | Passed | Kinetic dipole field mathematics, pointer bounded displacement, WebGL fallback, context loss recovery, responsive camera framing. |
| `tests/motion.spec.js` | 13 | Passed | Page entrance motion, visibility observer pause/resume, availability preserving DOM focus, keyboard skip links, touch scroll. |
| `tests/download.spec.js` | 3 | 2 Passed, 1 Skipped | Hidden-iframe download flow on `/library.html` and course detail page, XML parser, 503 retry, XSS defense. *(Live IUTBox smoke test skipped when env unset)* |
| `tests/backend.spec.js` | 6 | Passed | HTTPS config enforcement, curated 86-file catalog data model validation, 4-level WebDAV path matching, health/download endpoints. |
| `tests/challenger_stress_download.spec.js` | 6 | Passed | Concurrency stress testing, status code matrix (404/409/422 permanent disable), 503 transient retry, single-lock in-flight gate, surgical DOM focus. |
| **Total** | **86** | **85 Passed, 1 Skipped** | **0 Failures across the entire repository.** |
