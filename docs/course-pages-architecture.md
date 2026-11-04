# Course Pages & 3D Optics Visualization Architecture

## 1. Overview & Goals

This document details the architecture, design choices, and scientific modeling implemented for the reusable course detail system and the 3D Optics Laboratory pilot in the IUT Physics Library (`Ashin-Team/iutphtest`).

The primary objectives achieved are:
1. **Reusable Course Presentation System:** A single, robust engine (`src/coursePage.ts`) powering dedicated detail views for all 11 curated courses (9 laboratory, 2 theory).
2. **Physics-Native 3D Optics Pilot:** A borderless, real-time wave interference simulation (`src/courseVisuals/optics.ts`) built in native Three.js for the Optics Laboratory (`lab-optics`, 17 published files).
3. **Unified Global Search:** A fast, fuzzy search engine (`src/globalSearch.ts`) indexing both courses and all 86 published resources with Arabic/Persian NFKC normalization.
4. **Streamlined Navigation & Full Backward Compatibility:** Removal of the redundant "All Resources" destination from primary navigation while preserving the bare `/library.html` route via an automated Compatibility Adapter.

---

## 2. Information Architecture & Routing

### 2.1 Route Mapping & Compatibility Adapter

| URL Pattern | Handling Engine | User Experience |
| :--- | :--- | :--- |
| `/index.html` or `/` | `src/main.ts` | Homepage with original kinetic dipole hero, global search bar, curated collections directory, and about section. |
| `/library.html?course=<slug>` | `src/coursePage.ts` | Dedicated course page with borderless hero (3D simulation or static SVG), editorial topics, category filter pills, course-scoped search, and resource list. |
| `/library.html` (bare) | `src/main.ts` (Compatibility Adapter) | Displays full catalog directory of all 86 resources across all 11 courses. Ensures existing external links and automated Playwright tests function seamlessly without 404s. |
| `/library.html?course=invalid` | `src/coursePage.ts` | Graceful Persian error boundary with back-navigation CTA leading to course directory. |
| `/library.html?course=<slug>#resource-<id>` | `src/coursePage.ts` | Automatically expands filters, scrolls smoothly to the target card, and flashes a golden pulse highlight. |

### 2.2 Global Search vs. Course-Scoped Search

* **Global Search (`src/globalSearch.ts`):**
  * Accessible via the homepage hero search input, the persistent header search modal button (`Ctrl+K` or `/`), and mobile drawer.
  * Queries course metadata (titles, topics, descriptions) and resource files (titles, filenames, descriptions, course slugs).
  * Implements Unicode NFKC normalization and character unification (`ي` $\to$ `ی`, `ك` $\to$ `ک`, removes tashkeel diacritics and trims zero-width non-joiners).
  * Direct deep links navigate to `/library.html?course=<slug>#resource-<id>`.
* **Course-Scoped Search (`src/coursePage.ts`):**
  * Accessible via the local search input on each course page (`#course-local-search`).
  * Filters only resources belonging to the active course in real time, reacting concurrently with category pill filters (`همه`, `دستور کار`, `گزارش‌کار`).

---

## 3. Course Presentation Registry

All 11 courses are registered declaratively in `src/coursePresentation.ts` adhering to the `CoursePresentation` interface:

```typescript
export interface CoursePresentation {
  slug: string;
  titleFa: string;
  level: 'کارشناسی';
  type: 'laboratory' | 'theory';
  tagline: string;
  description: string;
  topics: string[];
  loadVisual?: () => Promise<{ default: (container: HTMLElement) => Promise<CourseVisualScene> }>;
  staticFallbackSvg?: string;
}
```

### Registered Courses (11 Total)

1. **آزمایشگاه اپتیک** (`lab-optics`) — 17 files, Laboratory. Configured with dynamic 3D visual loader `loadVisual: () => import('./courseVisuals/optics')`.
2. **آزمایشگاه فیزیک پایه ۱** (`lab-physics-1`) — 11 files, Laboratory.
3. **آزمایشگاه فیزیک پایه ۲** (`lab-physics-2`) — 12 files, Laboratory.
4. **آزمایشگاه فیزیک جدید** (`lab-modern-physics`) — 7 files, Laboratory.
5. **آزمایشگاه حالت جامد** (`lab-solid-state`) — 6 files, Laboratory.
6. **آزمایشگاه الکترومغناطیس** (`lab-electromagnetism`) — 5 files, Laboratory.
7. **آزمایشگاه هسته‌ای** (`lab-nuclear`) — 5 files, Laboratory.
8. **آزمایشگاه فیزیک الکترونیک** (`lab-electronics`) — 10 files, Laboratory.
9. **آزمایشگاه لیزر** (`lab-laser`) — 5 files, Laboratory.
10. **فیزیک جدید** (`theory-modern-physics`) — 4 files, Theory.
11. **مکانیک تحلیلی ۱** (`theory-analytical-mechanics-1`) — 4 files, Theory.

---

## 4. 3D Visual Interface Contract (`CourseVisualScene`)

Any course visual module must implement the `CourseVisualScene` lifecycle interface defined in `src/courseVisuals/types.ts`:

```typescript
export type CourseVisualState =
  | 'loading'
  | 'running'
  | 'paused'
  | 'static'
  | 'context-lost'
  | 'disposed';

export interface CourseVisualScene {
  readonly state: CourseVisualState;
  resize(width: number, height: number, pixelRatio?: number): void;
  pause(): void;
  resume(): void;
  dispose(): void;
}
```

### Lifecycle & Degradation Guarantees
* **Lazy Loading:** Three.js is never loaded on courses without a registered `loadVisual`. Plain course pages bundle 0 bytes of Three.js.
* **Intersection Observer:** Pauses animation loop when scrolled offscreen to conserve GPU cycles.
* **Page Visibility API:** Pauses simulation when the browser tab is hidden; caps delta time upon return to prevent sudden physics jumps.
* **Prefers Reduced Motion:** Immediately transitions to `'static'`, renders a settled high-contrast frame, and ceases `requestAnimationFrame` ticks.
* **WebGL Failure Recovery:** If `WebGLRenderer` fails to instantiate or context is lost, catches error cleanly, unmounts canvas, and reveals the high-fidelity inline SVG fallback without breaking page interaction.

---

## 5. Physical Model of the Optics Simulation

The Optics visual (`src/courseVisuals/optics.ts`) simulates physical wave interference and diffraction corresponding to the IUT Optics curriculum (Michelson interferometry and Young double-slit experiments).

### 5.1 Interference and Diffraction Equations

1. **Far-Field Dual-Coherent Superposition:**
   For two coherent monochromatic sources separated by slit distance $d$:
   $$I_{\text{interf}}(\theta) = 4 I_0 \cos^2\left(\frac{\pi d \sin\theta}{\lambda}\right)$$
2. **Fraunhofer Diffraction Envelope:**
   For slits of finite aperture width $a$:
   $$I_{\text{diff}}(\theta) = \operatorname{sinc}^2\left(\frac{\pi a \sin\theta}{\lambda}\right) = \left(\frac{\sin(\frac{\pi a \sin\theta}{\lambda})}{\frac{\pi a \sin\theta}{\lambda}}\right)^2$$
3. **Combined Intensity Distribution:**
   $$I(\theta) = 4 I_0 \cos^2\left(\frac{\pi d \sin\theta}{\lambda}\right) \cdot \operatorname{sinc}^2\left(\frac{\pi a \sin\theta}{\lambda}\right)$$
4. **3D Surface Wave Elevation:**
   Real-time height field perturbation along propagation coordinate $x$ and transverse $y$:
   $$z(x, y, t) = \frac{A_1}{\sqrt{r_1}} \cos(k r_1 - \omega t) + \frac{A_2}{\sqrt{r_2}} \cos(k r_2 - \omega t)$$
   where $k = \frac{2\pi}{\lambda}$, $\omega$ is the visualization frequency, and $r_{1,2} = \sqrt{(x - x_{1,2})^2 + (y - y_{1,2})^2}$.

### 5.2 Scientific Visualization Assumptions
* **Time Dilation:** Optical carrier frequencies ($\sim 5 \times 10^{14}\text{ Hz}$) cannot be rendered at display refresh rates ($\sim 60\text{ Hz}$). The time evolution is slowed down by a factor of $\sim 10^{13}$ to illustrate wave propagation dynamics legibly.
* **Wavelength Scaling:** Slit spacing $d$ and beam dimensions are geometrically scaled to be visible in a 3D perspective scene alongside the physical rail, laser emitter, and detector screen.
* **Dynamic Fringe Screen:** The detector screen uses a dynamic HTML5 canvas texture updating with the analytic intensity equation $I(\theta)$, ensuring crisp, continuous interference fringes.

---

## 6. How to Add a New Course or 3D Visual

### Adding a New Course (Static Fallback)
1. Ensure the course files are cataloged in `src/server/catalogData.ts`.
2. Add an entry in `src/coursePresentation.ts`:
   ```typescript
   export const COURSE_PRESENTATIONS: Record<string, CoursePresentation> = {
     // ...
     'new-course-slug': {
       slug: 'new-course-slug',
       titleFa: 'نام درس جدید',
       level: 'کارشناسی',
       type: 'theory',
       tagline: 'توضیح کوتاه درس',
       description: 'توضیح جامع برنامه درسی و مراجع.',
       topics: ['موضوع اول', 'موضوع دوم'],
       staticFallbackSvg: '<svg ...></svg>',
     },
   };
   ```
3. The course detail page is immediately available at `/library.html?course=new-course-slug` with complete search, filtering, and download capabilities.

### Upgrading a Course to a 3D Simulation
1. Create a new module `src/courseVisuals/<name>.ts`.
2. Implement the `CourseVisualScene` interface.
3. Export a default factory function:
   ```typescript
   export default async function createScene(container: HTMLElement): Promise<CourseVisualScene> {
     // initialize Three.js scene, camera, renderer, lifecycle listeners
     return sceneInstance;
   }
   ```
4. In `src/coursePresentation.ts`, configure:
   ```typescript
   loadVisual: () => import('./courseVisuals/<name>'),
   ```
5. Vite will automatically code-split the module into an on-demand chunk loaded only when visiting that course page.

---

## 7. Quality, Performance & Accessibility Guarantees

* **Zero Backend Edits:** `src/server/*` remains untouched. All 86 files, metadata fields, and download endpoints retain 100% integrity.
* **Homepage Hero Protection:** `src/hero/kineticHero.ts` remains byte-for-byte identical to baseline.
* **No DOM Overflows:** All responsive viewports (320px to 1920px) maintain `scrollWidth <= innerWidth` with touch targets $\ge 44\text{px} \times 44\text{px}$.
* **Accessible Persian Typography:** Estedad for titles, Vazirmatn for body copy, full RTL layout semantics, and ARIA labels.
* **Test Coverage:** Verified by 71 Playwright tests across layout, interaction, WebGL lifecycle, reduced motion, and download mechanisms.
