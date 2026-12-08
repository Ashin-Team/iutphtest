# Course Pages & Scientific 3D Visualizations Architecture

> **Freshness Marker:** Verified on feature branch `feat/course-modern-physics-visual` (branched from `github/develop` at `299a5d63f1b80f544026b1fee73da548f526f160`; pending review/integration) on 2026-12-07 UTC.

## 1. Overview & System Purpose

This document provides a factual, maintainer-grade reference for the reusable course presentation architecture, the eleven dedicated course-specific 3D scientific visualizations (on this feature branch, pending review/integration), and the download management subsystem implemented in the IUT Physics Library (`Ashin-Team/iutphtest`).

### Core Architecture Pillars

1. **Reusable Course Presentation System (`src/coursePage.ts`):** A unified, non-blocking page engine powering dedicated detail views for all 11 curated courses (9 laboratory, 2 theory) defined in `src/collections.ts`.
2. **Dedicated 3D Scientific Visualizations (`src/courseVisuals/`):** All 11 curated courses feature dedicated, physically coherent, borderless Three.js simulations lazy-loaded via dynamic ES imports (with `modern-physics` added on this feature branch, pending integration into `develop`):
   - `lab-optics` (`src/courseVisuals/optics.ts`): Young double-slit wave interference & Fraunhofer diffraction.
   - `lab-physics-1` (`src/courseVisuals/physics1Projectile.ts`): Pasco ME-6825B ballistic projectile motion & photogates.
   - `lab-physics-2` (`src/courseVisuals/physics2Induction.ts`): Faraday–Lenz electromagnetic induction, solenoid & galvanometer.
   - `lab-physics-3` (`src/courseVisuals/physics3Expansion.ts`): Linear thermal expansion dilatometer & dial indicator gauge.
   - `lab-advanced-physics` (`src/courseVisuals/advancedPhysicsFlight.ts`): Subsonic wind tunnel flight physics & aerodynamic balance.
   - `lab-solid-state` (`src/courseVisuals/solidStateXrd.ts`): Bragg–Brentano powder X-ray diffractometer (XRD) & radiation cabinet.
   - `lab-modern-physics` (`src/courseVisuals/modernPhysicsThomson.ts`): J.J. Thomson electron specific charge ($e/m_e$) experiment, Helmholtz coils & electron-beam bulb.
   - `lab-chemistry` (`src/courseVisuals/chemistryTitration.ts`): Representative acid–base burette titration with discrete drop delivery, orbital flask swirling, transient phenolphthalein plume, and persistent pale-pink endpoint.
   - `lab-nuclear-physics` (`src/courseVisuals/nuclearPhysicsMca.ts`): Representative NaI(Tl) scintillation gamma-ray spectroscopy and multichannel analyzer (MCA) accumulating a synthetic Cs-137 spectrum (Experiment 8).
   - `modern-physics` (`src/courseVisuals/modernPhysicsTwins.ts`): Illustrative special-relativity Twin Paradox visualization ($\beta = 0.6$, $6\,\text{ly}$, $\gamma = 1.25$, $20\,\text{yr}$ vs. $16\,\text{yr}$ proper times, 20 causal birthday light signals; feature branch pending integration).
   - `physics-3` (`src/courseVisuals/physics3CoupledOscillators.ts`): Illustrative theory visualization of two identical masses coupled by three continuously deforming helical springs demonstrating analytical normal-mode amplitude and energy transfer.
3. **Grounded Editorial Copy & Defensive Fallback (`src/coursePresentation.ts`):** Course hero copy is source-grounded in the curated resource catalog (`src/catalog.ts`), strictly describing available files and verified experiments rather than generic syllabus claims. Decorative topic chips (`.course-topics` / `.topic-pill`) have been completely eliminated. Unrecognized registry keys retain a defensive `visualKind: "text-only"` fallback without speculative prose or synthetic scenes.
4. **Normalized Substring Search (`src/globalSearch.ts`):** Fast, deterministic substring search across courses and all 86 published resources with Arabic/Persian NFKC normalization, diacritic removal, and keyboard navigation (`Ctrl+K`, `Cmd+K`, `/`).
5. **Centralized Download Manager (`src/downloadManager.ts`):** Centralized download verification, availability caching, hidden-iframe dispatch (`#download-frame`), and transient error recovery without full-page reloads.
6. **Backward Compatibility Adapter (`src/main.ts`):** Preserves the bare `/library.html` route for existing bookmarks and automated tests, while steering primary homepage navigation cleanly toward educational collections (`#courses`).

---

## 2. Information Architecture & Routing

### 2.1 Route Map & Behavior

| URL Pattern | Engine | Purpose & Presentation |
| :--- | :--- | :--- |
| `/index.html` or `/` | `src/main.ts` | Homepage with original kinetic dipole hero, 11 educational collection cards, and global search. |
| `/library.html?course=<slug>` | `src/coursePage.ts` | Dedicated course detail page. Lazily mounts the course's respective 3D scientific visualization (`visualLoader`, configured for all 11 courses on this feature branch), falling back to a static SVG if WebGL fails or `visualKind: "text-only"` for unrecognized slugs. |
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
| 1 | `lab-optics` | آزمایشگاه اپتیک | laboratory | کارشناسی | 17 | 3D Wave Interference Scene (`3d-scene`) |
| 2 | `lab-physics-1` | آزمایشگاه فیزیک پایه ۱ | laboratory | کارشناسی | 11 | 3D Projectile Motion Scene (`3d-scene`) |
| 3 | `lab-physics-2` | آزمایشگاه فیزیک پایه ۲ | laboratory | کارشناسی | 10 | 3D Faraday–Lenz Induction Scene (`3d-scene`) |
| 4 | `lab-physics-3` | آزمایشگاه فیزیک پایه ۳ | laboratory | کارشناسی | 2 | 3D Linear Thermal Expansion Scene (`3d-scene`) |
| 5 | `lab-advanced-physics` | آزمایشگاه فیزیک تکمیلی | laboratory | کارشناسی | 7 | 3D Flight Wind Tunnel Scene (`3d-scene`) |
| 6 | `lab-solid-state` | آزمایشگاه حالت جامد | laboratory | کارشناسی | 15 | 3D Bragg–Brentano XRD Scene (`3d-scene`) |
| 7 | `lab-modern-physics` | آزمایشگاه فیزیک جدید | laboratory | کارشناسی | 1 | 3D Thomson $e/m_e$ Helmholtz Scene (`3d-scene`) |
| 8 | `lab-chemistry` | آزمایشگاه شیمی | laboratory | کارشناسی | 14 | 3D Acid–Base Titration Scene (`3d-scene`) |
| 9 | `lab-nuclear-physics` | آزمایشگاه فیزیک هسته‌ای | laboratory | کارشناسی | 1 | 3D NaI(Tl) + MCA Spectroscopy (`3d-scene`) |
| 10 | `modern-physics` | فیزیک جدید | theory | کارشناسی | 7 | 3D Twin Paradox Special Relativity (`3d-scene`, feature branch) |
| 11 | `physics-3` | فیزیک پایه ۳ | theory | کارشناسی | 1 | 3D Coupled Mass–Spring Oscillators (`3d-scene`) |

**Total Published Catalog Resources:** Exactly **86** (all 11 courses feature dedicated 3D scenes on this feature branch, pending review/integration into `develop`; unrecognized keys preserve the defensive `text-only` fallback).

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
- All 11 curated courses configure `visualKind: "3d-scene"` with an explicit lazy `visualLoader` and custom static `fallbackSvg` (with `modern-physics` added on this feature branch, pending integration):
  - `lab-optics`: Young's double-slit wave interference simulation (`src/courseVisuals/optics.ts`).
  - `lab-physics-1`: Pasco ME-6825B projectile motion & photogates (`src/courseVisuals/physics1Projectile.ts`).
  - `lab-physics-2`: Faraday–Lenz induction, moving magnet & galvanometer (`src/courseVisuals/physics2Induction.ts`).
  - `lab-physics-3`: Linear thermal expansion dilatometer & dial gauge (`src/courseVisuals/physics3Expansion.ts`).
  - `lab-advanced-physics`: Subsonic wind tunnel flight physics & aerodynamic balance (`src/courseVisuals/advancedPhysicsFlight.ts`).
  - `lab-solid-state`: Bragg–Brentano powder X-ray diffractometer (XRD) (`src/courseVisuals/solidStateXrd.ts`).
  - `lab-modern-physics`: Thomson electron specific charge ($e/m_e$) experiment with Helmholtz coils and fine-beam bulb (`src/courseVisuals/modernPhysicsThomson.ts`).
  - `lab-chemistry`: Representative acid–base burette titration with Erlenmeyer flask, discrete drops, orbital swirl, and phenolphthalein endpoint (`src/courseVisuals/chemistryTitration.ts`).
  - `lab-nuclear-physics`: Representative NaI(Tl) scintillation gamma-ray spectroscopy and MCA accumulation (`src/courseVisuals/nuclearPhysicsMca.ts`).
  - `modern-physics`: Special-relativity Twin Paradox ($v = 0.6c$, $6\,\text{ly}$, $20\,\text{yr}/16\,\text{yr}$ proper times, 20 causal birthday signals; `src/courseVisuals/modernPhysicsTwins.ts`).
  - `physics-3`: Coupled mass–spring harmonic oscillators with exact analytical normal-mode amplitude and energy exchange (`src/courseVisuals/physics3CoupledOscillators.ts`).
- Unrecognized registry slugs continue to fall back to `visualKind: "text-only"` with no visual loader or synthetic graphic via `getCoursePresentation(slug)`.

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
   - Retrieves the presentation via `getCoursePresentation(this.course.slug)`.
   - If `pres.visualLoader` is defined, dynamically loads the course's visual module via `await pres.visualLoader()`.
   - Calls `initCourseVisual(stage)` on the imported module to instantiate the `CourseVisualScene`.
   - Checks `window.matchMedia("(prefers-reduced-motion: reduce)")`. If reduced motion is active, the scene transitions to `state = "static"`, renders a single settled frame, and halts the animation loop.
   - If WebGL initialization throws or the context cannot be created, catches error cleanly, unmounts the canvas, sets `data-motion="static"`, and reveals `.course-static-fallback` SVG without throwing or degrading page functionality.

---

## 6. Physical Models & Implementations of Course Visualizations

All eleven course visual modules reside in `src/courseVisuals/<slug>.ts`, export an analytical scientific model and `initCourseVisual(container)`, implement `CourseVisualScene`, support `dispose()`, and degrade gracefully to static SVG fallbacks if WebGL is unavailable.

### 6.1 Optics Laboratory: Wave Interference & Fraunhofer Diffraction (`src/courseVisuals/optics.ts`)

The Optics simulation models a physical Young's double-slit wave interference apparatus on a machined steel optical bench, combining Fraunhofer single-slit diffraction envelopes with double-slit interference in the far-field approximation.

#### Scientific Model & Apparatus Arrangement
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

- **Dedicated Tests:** `tests/optics.spec.js` (mathematical models, non-blocking render, geometry invariants, reduced motion, fallback SVG, GPU mesh inspection).

---

### 6.2 Physics Laboratory 1: Ballistic Projectile Motion (`src/courseVisuals/physics1Projectile.ts`)

Simulates a physical ballistics workstation based on the Pasco ME-6825B projectile launcher, dual photogates, plumb-bob protractor, and carbon-paper impact pad.

#### Scientific Model & Apparatus Arrangement
1. **Steel Table Clamp & Vertical Stand Rod ($x = 52$):** Rigid bench mount with swivel collar and height adjustments.
2. **Pasco Launcher Barrel:** Pivot assembly at launch angle $\theta$ (default 38°), cocking slots (Short, Medium, Long range), release trigger, and dual photogates for muzzle velocity measurement.
3. **Ballistic Trajectory (Parabolic):**
   - Launch velocity components: $v_{0x} = v_0 \cos\theta$, $v_{0y} = v_0 \sin\theta$
   - Time to apex: $t_{\text{apex}} = \frac{v_0 \sin\theta}{g}$
   - Apex height: $y_{\text{apex}} = y_0 + \frac{v_0^2 \sin^2\theta}{2g}$
   - Total impact time: $t_{\text{impact}} = \frac{v_0 \sin\theta + \sqrt{v_0^2 \sin^2\theta + 2 g y_0}}{g}$
   - Horizontal range: $R = v_0 \cos\theta \cdot t_{\text{impact}}$
4. **Target Pad Assembly:** Carbon transfer paper over white recording paper on steel base plate at impact coordinate $R$, showing circular impact marks and metric crosshairs.
5. **Stroboscopic Ghost Positions:** 4 intermediate trajectory points at fixed time offsets.

- **Dedicated Tests:** `tests/physics1-projectile.spec.js` (parabolic math model, launch velocity solver, cycle sampling, 3D invariants, responsive framing).

---

### 6.3 Physics Laboratory 2: Faraday–Lenz Induction (`src/courseVisuals/physics2Induction.ts`)

Simulates Faraday's and Lenz's laws of electromagnetic induction using a linear guide rail, permanent bar magnet, hollow copper solenoid, and a center-zero galvanometer.

#### Scientific Model & Apparatus Arrangement
1. **Permanent Bar Magnet:** Moving carriage on linear guide rail with distinct North (+X, red) and South (-X, blue) magnetic poles.
2. **Magnetic Flux Linkage ($\Phi_B$):**
   Modeled through the solenoid as a function of magnet position $x(t)$:
   $$\Phi_B(x) = \frac{\Phi_0}{(1 + ((x - x_{\text{coil}})/w)^2)^{3/2}}$$
3. **Induced Electromotive Force (EMF) & Lenz's Law:**
   $$\mathcal{E} = -N \frac{d\Phi_B}{dt} = -N \frac{\partial \Phi_B}{\partial x} \frac{dx}{dt}$$
   Current $I(t) = \mathcal{E}(t) / R_{\text{circuit}}$.
4. **Center-Zero Galvanometer:** Dynamic pointer deflection angle directly proportional to induced current $I(t)$, deflecting in opposite directions during magnet approach and withdrawal.
5. **Dynamic Flux Streamlines:** Field lines connecting magnet and coil brightening during motion.

- **Dedicated Tests:** `tests/physics2-induction.spec.js`, `tests/physics2-responsive-framing.spec.js` (flux derivative, Lenz polarity, zero current at turnaround, galvanometer texture, mobile fit).

---

### 6.4 Physics Laboratory 3: Linear Thermal Expansion (`src/courseVisuals/physics3Expansion.ts`)

Simulates a precision dilatometer measuring the linear thermal expansion coefficient ($\alpha$) of a copper rod enclosed in a steam jacket.

#### Scientific Model & Apparatus Arrangement
1. **Rigid Machine Rail with Dovetail Runners:** Fixed left clamp, leveling feet, and expansion guide.
2. **Specimen Rod & Steam Jacket:** High-purity copper rod ($L_0 = 500\,\text{mm}$) inside a glass/metal steam jacket with cutaway viewing window and steam inlet/outlet ports.
3. **Thermal Model & Dial Gauge:**
   - Linear expansion: $\Delta L = \alpha \cdot L_0 \cdot \Delta T$
   - Copper expansion coefficient: $\alpha = 1.68 \times 10^{-5}\,\text{K}^{-1}$
   - Immersion thermometer tracking temperature from room temperature ($20^\circ\text{C}$) to steam equilibrium ($95^\circ\text{C}$).
   - Dial indicator (0.01 mm resolution): Spring-loaded contact pin converting linear displacement $\Delta L$ into angular needle rotation:
     $$\theta_{\text{dial}} = 2\pi \cdot \frac{\Delta L}{\text{pitch}}$$
4. **Steam Vapor Plume:** Animated steam plume rising from exhaust port during active heating.

- **Dedicated Tests:** `tests/physics3-expansion.spec.js` (linear expansion formula, dial angle calculations, thermal cycle phase transitions, responsive framing).

---

### 6.5 Advanced Physics Laboratory: Wind Tunnel Flight Physics (`src/courseVisuals/advancedPhysicsFlight.ts`)

Simulates a subsonic closed-jet open-circuit educational wind tunnel investigating airfoil aerodynamics and boundary layer flow.

#### Scientific Model & Apparatus Arrangement
1. **Bellmouth Intake Nozzle & Flow Straightener:** Smooth contraction cone drawing ambient air into a rectangular transparent test section.
2. **Cambered Airfoil Specimen (NACA 4-digit cross-section):**
   - Pivot pin at quarter-chord ($c/4$) with protractor index setting angle of attack $\alpha \in [-5^\circ, +25^\circ]$.
   - Dynamic pressure: $q = \frac{1}{2} \rho v^2$ (air density $\rho = 1.225\,\text{kg/m}^3$)
   - Aerodynamic lift: $L = C_L(\alpha) \cdot q \cdot S$ (linear lift slope with stall modeling beyond $\alpha \approx 15^\circ$)
   - Aerodynamic drag: $D = C_D(\alpha) \cdot q \cdot S$ (parabolic polar curve $C_D = C_{D0} + k C_L^2$)
3. **Overhead Force Balance & Sector Meter:** Quadrant sector force balance measuring lift force $F_a$ with calibrated needle deflection.
4. **Luminous Airflow Streamlines:** Dynamic particle streamlines illustrating acceleration over the upper suction surface and deceleration under the pressure surface.
5. **Suction Fan & Conical Diffuser:** Downstream axial impeller fan with frame-rate-independent rotation.

- **Dedicated Tests:** `tests/advanced-physics-flight.spec.js`, `tests/flight-responsive-framing.spec.js` (aerodynamic equations, pressure integrals, fan determinism, apparatus invariants, camera framing).

---

### 6.6 Solid State Physics Laboratory: Powder X-Ray Diffraction (`src/courseVisuals/solidStateXrd.ts`)

Simulates a research-grade Bragg–Brentano ($\theta\text{–}2\theta$) powder X-ray diffractometer (XRD) enclosed in a lead-lined radiation safety cabinet.

#### Scientific Model & Apparatus Arrangement
1. **Radiation Shield Cabinet:** Aluminum structural framing, radiation interlock status, and dark lead-glass observation window ($Pb\,\text{Eq}\,0.5\,\text{mm}$).
2. **Goniometer Assembly ($R = 125\,\text{mm}$):**
   - Fixed X-ray source tube ($Cu\,K\alpha_1$, $\lambda = 1.54056\,\text{\AA}$) with primary collimator slit.
   - Central motorized specimen stage rotating at angular speed $\theta$.
   - Moving scintillation/semiconductor detector arm sweeping at angular speed $2\theta$.
3. **Analytical Physics Model (Bragg's Law & Diamond Cubic Structure):**
   - Interplanar spacing for cubic silicon lattice ($a = 5.43088\,\text{\AA}$):
     $$d_{hkl} = \frac{a}{\sqrt{h^2 + k^2 + l^2}}$$
   - Bragg diffraction condition:
     $$\lambda = 2 d_{hkl} \sin\theta \implies 2\theta = 2 \arcsin\left(\frac{\lambda \sqrt{h^2 + k^2 + l^2}}{2 a}\right)$$
   - Structure factor selection rules for diamond FCC lattice:
     All $h,k,l$ must be all odd, or all even with $h+k+l = 4n$.
   - Validated standard reference silicon peaks (NIST SRM 640f):
     - $\text{Si}(111): 2\theta = 28.441^\circ$ (relative intensity 100%)
     - $\text{Si}(220): 2\theta = 47.301^\circ$ (relative intensity 55%)
     - $\text{Si}(311): 2\theta = 56.120^\circ$ (relative intensity 30%)
4. **Real-Time Diffractogram Display:** On-chassis electronic CRT/LCD screen plotting measured intensity versus scattering angle $2\theta$ in synchrony with the goniometer sweep.

- **Dedicated Tests:** `tests/solid-state-xrd.spec.js`, `tests/solid-state-xrd-responsive.spec.js` (Bragg's law, silicon reflection rules, NIST peak matching, goniometer kinematics, responsive framing).

---

### 6.7 Modern Physics Laboratory: Thomson Specific Charge & Helmholtz Coils (`src/courseVisuals/modernPhysicsThomson.ts`)

Simulates J.J. Thomson's electron charge-to-mass ratio ($e/m_e$) experiment using an evacuated helium/hydrogen-filled electron-beam tube placed centrally between a pair of coaxial Helmholtz coils.

#### Scientific Model & Apparatus Arrangement
1. **Paired Helmholtz Coils ($R = 150\,\text{mm}$, $N = 130\,\text{turns}$, separation $a = 150\,\text{mm}$):**
   - Centered and coaxial along the Z axis, generating an axial uniform magnetic field:
     $$B_{\text{center}} = \mu_0 \left(\frac{4}{5}\right)^{3/2} \frac{N I}{R} = k I$$
     where $k \approx 7.79286 \times 10^{-4}\,\text{T/A}$ and $k^2 \approx 6.07287 \times 10^{-7}\,(\text{T/A})^2$.
2. **Electron Acceleration & Lorentz Centripetal Balance:**
   - Electrons emitted from the heated cathode are accelerated through anode potential $V$:
     $$v = \sqrt{\frac{2 e V}{m_e}}$$
   - Magnetic Lorentz force provides circular centripetal acceleration:
     $$e v B = \frac{m_e v^2}{r} \implies r = \frac{m_e v}{e B} = \frac{\sqrt{2 V / (e/m_e)}}{k I}$$
   - Single-point specific charge recovery:
     $$\frac{e}{m_e} = \frac{2 V}{k^2 I^2 r^2}$$
   - Linear slope formulation from $I$ versus $1/r$ trend:
     $$I = \frac{\sqrt{2 V / (e/m_e)}}{k} \cdot \frac{1}{r} \implies s = \frac{dI}{d(1/r)} \implies \frac{e}{m_e} = \frac{2 V}{k^2 s^2}$$
3. **Connected Mechanical & Electrical Assembly (`apparatusCenterX = -0.62`, `controllerCenterX = 1.66`):**
   - Dark graphite plinth and machined slate deck (`deckTopY = 0.32`) seated on brass/rubber leveling feet, carrying a subordinate right-hand control module with live canvas-texture OLED readout (`1.70 A`, `250 V · 1.32 mT` initial hold), rotary current knob, knurled terminals, and three insulated cables routed clear of the bulb onto coil terminal boots.
   - Paired coaxial copper-wound Helmholtz coils (`coilRadiusModel = 1.50`, `coilSeparationModel = 1.50`) on contoured cradles and saddle rails with upper shoulder spacer struts.
   - Continuous blown-glass fine-beam envelope (`bulbCenterY = 1.95`, `bulbRadius = 0.95`) with tapered neck seated in a recessed deck socket, centered vertical ceramic stem, support yoke (`0.068` width), enclosed copper leads, and compact hollow upstream electron gun (`gunBarrelLength = 0.13`, open anode aperture at `gunMuzzleX = -0.62`, `gunMuzzleY = 1.25`).
   - Luminous blue-cyan circular electron orbit rendered via in-place `BufferGeometry` tubes (`beamCore` + `beamHalo`), centered horizontally on `apparatusCenterX = -0.62` and launching tangentially along `+X` from the muzzle exit across a 12-second continuous loop (`1.70 A` measurement hold $\to$ `1.00 A` large orbit $\to$ `2.00 A` compact orbit $\to$ `1.70 A`) with schematic diameter cue (`d = 8.05 cm` at `1.70 A`) and full halo containment inside `bulbRadius = 0.95`.

- **Dedicated Tests:** `tests/modern-physics-thomson.spec.js` (Helmholtz field $B(I)$, velocity solver, Lorentz radius $r(V,I)$, specific charge recovery, 12-second continuous cycle, mechanical load-path & centerline invariants, world-space core/halo beam geometry, fixed frontal camera, responsive mobile overlay & framing, WebGL lifecycle, fallback SVG).

---

### 6.8 Chemistry Laboratory: Acid–Base Titration (`src/courseVisuals/chemistryTitration.ts`)

Lazy-loaded 3D visualization for `lab-chemistry` depicting a representative strong-acid / strong-base titration near endpoint (conceptual HCl analyte / NaOH titrant with phenolphthalein indicator; an educational illustration rather than a transcription of the unread university manual).

#### Scientific Model & Apparatus Arrangement
1. **Single Coordinate Blueprint (`TITRATION_MODEL_ANCHORS`):**
   - Grounded graphite base and matte deck (`deckTopY = 0.180`) on four brass/rubber leveling feet at $Y = 0$.
   - Steel support stand (`standX = -0.90, standZ = -0.18`) seated in a flanged socket (`0.180..0.330`), carrying a coaxial clamp collar, brass thumbscrew fastener, transform-aligned clamp arm, and twin curved grip jaws (`clampGripCenterY = 3.15`) contacting the outer burette wall without entering the bore.
   - Coaxial hollow graduated burette and open-neck Erlenmeyer flask (`axisX = 0.40, axisZ = 0.0`): continuous hollow `LatheGeometry` burette barrel (`2.32..4.10`, open rolled upper lip), PTFE stopcock (`2.15`), hollow tapered tip (`tipOutletWorldY = 1.94`), and positive air gap (`0.360`) above the open Erlenmeyer mouth (`flaskMouthWorldY = 1.58`, inner radius `0.140`).
   - Interior liquid volumes (`buretteLiquidBody` with concave meniscus and `flaskLiquidBody` / `flaskLiquidSurface` derived from shared `sampleFlaskInnerRadius(y)`) remain strictly contained inside their glassware walls.
2. **Schematic Near-Endpoint 16.0 s Choreography (`sampleTitrationCycle`):**
   - Models five illustrative discrete additions (`TITRATION_SCHEDULE`) starting from a normalized near-endpoint acid reserve of `4.5` drop-equivalents. Droplet dimensions, liquid rise/descent, and timings are artistically amplified/compressed for visual legibility rather than quantitative mL or pH calibration.
   - Doses 1–4 release individual colorless drops through the centered flask neck, followed by gentle horizontal orbital swirling (`maxSwirlOffset = 0.040`, `maxSwirlYawRad = 9.5°`) during which a localized transient pink plume spreads and neutralizes back to clear.
   - Dose 5 shifts the normalized reserve negative (`-0.5`), homogenizing into a persistent, restrained pale-pink endpoint (`12.60..15.00 s`) with closed valve and settled flask, followed by a brief editorial dissolve reset (`15.00..16.00 s`) into a newly prepared sample.
3. **Camera, Mobile Overlay & Accessibility:**
   - Fixed frontal perspective camera (`35°` FOV, `3.5°` downward elevation, zero pointer/touch interaction) fitted dynamically to real transformed apparatus bounds including the swirl envelope.
   - Responsive `<=899px` layout renders `.course-hero-stage` as an absolute overlay behind `.course-hero-copy`, `prefers-reduced-motion` renders the settled `13.5 s` endpoint snapshot without a loop, and WebGL failure reveals `CHEMISTRY_TITRATION_FALLBACK_SVG`.

- **Dedicated Tests:** `tests/lab-chemistry-titration.spec.js` (29 tests covering deterministic 16 s schedule & boundaries, real transformed mechanical load-path & open-bore checks, interior liquid containment & droplet clearance, 22-viewport responsive/overlay matrix, fixed camera, reduced motion, and fallback SVG) and `tests/visual-qa.spec.js` (QA 85–101).

---

### 6.9 Nuclear Physics Laboratory: Gamma-Ray Spectroscopy with NaI(Tl) & MCA (`src/courseVisuals/nuclearPhysicsMca.ts`)

Lazy-loaded 3D visualization for `lab-nuclear-physics` depicting Experiment 8 (*Gamma spectroscopy with scintillation detector and multichannel analyzer, MCA*) from the IUT Nuclear Physics Laboratory manual (detector cross-section in PDF pp. 33–34 / printed pp. 30–31; MCA spectroscopy in PDF pp. 39–50 / printed pp. 36–47).

#### Scientific Model & Apparatus Arrangement
1. **Single Coordinate Blueprint (`NUCLEAR_MCA_MODEL_ANCHORS`):**
   - Grounded graphite plinth (`baseXMin = -2.80`, `baseXMax = +2.80`, `deckTopY = 0.26`) on four rubber/brass leveling feet at $Y = 0$.
   - Passive symbolic `Cs-137` reference token on a grounded pedestal stand (`sourceCenterX = -2.22`, `axisY = 1.26`, `sourceCueStartX = -2.10`) with positive air gap to the detector entrance window (`detectorFrontX = -1.62`).
   - Coaxial horizontal cylindrical detector (`axisY = 1.26`, `axisZ = 0.0`) supported by two contoured saddle cradles (`cradleAX = -1.18`, `cradleBX = -0.16`) contacting the outer sleeve without intruding into the interior: entrance window, NaI(Tl) crystal (`-1.56..-0.96`), optical coupler (`-0.96..-0.89`), photocathode (`-0.89..-0.86`), 5 staggered dynodes on ceramic support rails, collector anode, rear cap (`rearCapEndX = +0.32`), and twin bulkhead connectors.
   - Integrated MCA/display unit (`analyzerLeftX = +0.68`, `analyzerRightX = +2.64`) seated flush on deck (`0.26`), with a 4-bar perimeter bezel, live `768×448` `CanvasTexture` spectrum display (`screenFaceZ = 0.588`), control strip, and two `CubicBezierCurve3` cables (Signal in front `z > 0.14`, HV supply in back `z < -0.12`) derived from transformed port anchors.
2. **Schematic 18.0 s Causal Event Timeline & Synthetic Spectrum (`createSyntheticEventLedger`, `sampleMcaCycle`):**
   - Deterministic seeded PRNG (`defaultSeed = 137662`) generates 512 synthetic Cs-137 events over $[0, 800]\,\text{keV}$ across 128 channels ($6.25\,\text{keV/bin}$): 192 pre-acquired baseline events plus 10 compressed acquisition batches of 32 events each (`0.30 + 1.44·i` s, one visible representative event per batch labeled `×32/ev` on the instrument header).
   - Within each representative cycle (`1.24 s` arrival), a muted-violet gamma marker (`0.24 s`) enters the NaI(Tl) crystal to trigger a restrained volumetric scintillation glow and optical photon transport (`0.28 s`) onto the photocathode front face, followed by stage-wise PMT electron multiplication (`1 → 2 → 3 → 4 → 5 → 6` packets across the 5 physically mounted dynodes to the collector anode over `0.42 s`) and a sleek cyan electrical signal cue (`0.30 s`) along the signal cable to the MCA input port.
   - Photopeak events ($\approx 62\%$) are sampled around $E_\gamma = 662\,\text{keV}$ with illustrative finite width $\sigma = 19.5\,\text{keV}$; partial-energy Compton continuum events ($\approx 38\%$) are bounded between $30\,\text{keV}$ and the computed Compton edge $E_C = E_\gamma(1 - 1/(1 + 2E_\gamma/511)) \approx 477.65\,\text{keV}$. At `16.70..18.00 s`, `NEW RUN` executes a smooth opacity-only display transition with an atomic integer count swap (`512 → 192`) at `17.25 s`.
   - **Explicit Abstractions:** The schematic cutaway (real NaI(Tl)/PMT assemblies are sealed and light-tight), false-color violet gamma marker, time-compressed 18.0 s sequence, capped 5-dynode stage multiplication, optical/electron cues, and integrated MCA/monitor unit are educational simplifications rather than measured detector calibration, efficiency, or hardware fabrication specifications.
3. **Camera, Mobile Overlay & Accessibility:**
   - Fixed frontal perspective camera (`35°` FOV, `4.0°` downward elevation, zero pointer/touch sensitivity) dynamically fitted to real transformed apparatus bounds.
   - Responsive `<=899px` layout renders `.course-hero-stage` as an absolute overlay (`z-index: 1`) behind `.course-hero-copy` (`z-index: 2`), `prefers-reduced-motion` renders the settled `15.6 s` (`N = 512`, `HOLD`) endpoint snapshot without an RAF loop, and WebGL failure reveals `NUCLEAR_MCA_FALLBACK_SVG`.

- **Dedicated Tests:** `tests/lab-nuclear-physics-mca.spec.js` (34 tests covering A01–A22 pure spectroscopy math & causal ledger, B01–B25 real transformed mechanical load paths, dynode/collector/cable contacts & negative control, C01–C18 animation synchronization, screen pixel & reset-fade audits & pointer immunity, D01–D14 28-viewport responsive/overlay matrix, and E01–E18 lifecycle/reduced-motion/fallback) and `tests/visual-qa.spec.js` (QA 102–120).

---

### 6.10 Physics III (Theory): Coupled Mass–Spring Oscillators (`src/courseVisuals/physics3CoupledOscillators.ts`)

Lazy-loaded 3D visualization for the theoretical course `physics-3` (`فیزیک پایه ۳`), completely isolated from `lab-physics-3` (`src/courseVisuals/physics3Expansion.ts`). Depicts two identical masses coupled horizontally on a frictionless guide rail by two identical fixed outer springs ($k$) and a central coupling spring ($k_c$). This is an illustrative general-physics theory visualization of normal-mode superposition and amplitude/energy transfer — it is not a claim that coupled normal modes appear in Dr. Shirzad's `Lectures 4023.pdf` or a reconstruction of IUT laboratory apparatus.

#### Analytical SI Model & Normal-Mode Superposition
1. **Equations of Motion & Parameters (`PHYSICS3_OSCILLATOR_CONSTANTS`):**
   - Illustrative SI parameters: $m = 0.5\,\text{kg}$, $k = 18\,\text{N/m}$, $k_c = 7\,\text{N/m}$, initial displacement $A = 0.072\,\text{m}$ with $q_1(0) = A$, $q_2(0) = 0$, $v_1(0) = v_2(0) = 0$.
   - Coupled equations:
     $$m \ddot{q}_1 = -(k + k_c) q_1 + k_c q_2, \qquad m \ddot{q}_2 = k_c q_1 - (k + k_c) q_2$$
   - Normal coordinates $s = (q_1 + q_2)/2$ and $a = (q_1 - q_2)/2$ yield exact commensurate angular frequencies:
     $$\omega_s = \sqrt{\frac{k}{m}} = 6\,\text{rad/s}, \qquad \omega_a = \sqrt{\frac{k + 2k_c}{m}} = 8\,\text{rad/s}$$
   - Exact analytic solution in physical time $\tau = 0.25\,t$ (4× slow-motion display scaling):
     $$q_1(\tau) = \frac{A}{2}\big[\cos(6\tau) + \cos(8\tau)\big] = A \cos(7\tau)\cos(\tau)$$
     $$q_2(\tau) = \frac{A}{2}\big[\cos(6\tau) - \cos(8\tau)\big] = A \sin(7\tau)\sin(\tau)$$
   - Exact commensurate recurrence: $\tau_{\text{loop}} = \pi\,\text{s}$ physical ($T = 4\pi \approx 12.5664\,\text{s}$ display), with continuous positions, velocities, accelerations, and energies across the boundary (no reset or crossfade).
   - Total mechanical energy $E = E_0 = \frac{1}{2}(k + k_c)A^2 = 0.0648\,\text{J}$ is conserved identically, decomposed into constant modal energies $E_s = 0.023328\,\text{J}$ and $E_a = 0.041472\,\text{J}$. Local energy bookkeeping allocates half of coupling energy to each oscillator ($E_{1,\text{local}} = K_1 + U_{\text{left}} + \frac{1}{2}U_c$) purely as analytical output; the rendered masses are unpowered, identical satin-alloy weights with zero emissive stripes or electronic indicators.
2. **Coordinate Blueprint & In-Place Dynamic Helical Springs (`PHYSICS3_OSCILLATOR_ANCHORS`, `DynamicHelicalSpring`):**
   - Illustrative spatial scale: `5.0` scene units per metre (max displacement `0.36` scene units). Grounded chamfered graphite plinth (`baseWidth = 6.08`, `deckTopY = 0.30`) on four rubber/brass leveling feet at $Y = 0$, twin brushed-steel guide rails (`railTopY = 0.48`), neutral gunmetal end supports (`supportTopY = 1.40`) with outward-narrowing wall spring seats (`wallLeftSeatX = -2.78`, `wallRightSeatX = +2.78`), and two identical chamfered satin-alloy blocks (`0.68 × 0.72 × 0.68`, bevel `0.035`, corner radius `0.060`, 4 bevel segments) on dark graphite rail carriages (`carriageTopY = 0.60`) with outward-narrowing spring seats at local $x = \pm 0.42$ (`springAxisY = 0.96`, `springAxisZ = 0`).
   - All three 10-turn helical springs (`coilMeanRadius = 0.140`, `wireRadius = 0.017`) update preallocated `BufferGeometry` vertex and normal arrays in place each frame using a $C^2$ quintic end ramp and rotation-minimizing parallel-transport frame — preserving constant circular wire cross-section, exact seat contact, zero per-frame allocations, and positive non-adjacent turn clearance.
   - **Exact vs. Conservative Central Spring Bounds:** Conservative independent mass bounds give $L_{\text{mid}} \in [0.60, 2.04]$ scene units; under the exact initial condition $q_2 - q_1 = -A\cos(8\tau)$, actual reached central lengths span $[0.96, 1.68]$ (minimum at $t = 0$, maximum at $t = \pi/2$), while outer springs reach $[0.92, 1.64]$.
3. **Camera, Mobile Overlay & Accessibility:**
   - Fixed frontal `OrthographicCamera` ($9.5^\circ$ elevation, $0^\circ$ yaw/roll, zero pointer/touch interaction) fitted once per mount/resize to the full swept bounding envelope across extreme displacements, preventing perspective size distortion between the two identical masses while keeping top chamfers and twin guide rails legible.
   - Responsive `<=899px` layout renders `.course-hero-stage` as an absolute overlay (`z-index: 1`) behind `.course-hero-copy` (`z-index: 2`), `prefers-reduced-motion` renders the single static $t = 0$ WebGL frame without an RAF loop, and WebGL failure reveals `PHYSICS3_COUPLED_OSCILLATORS_FALLBACK_SVG`.

- **Dedicated Tests:** `tests/physics3-coupled-oscillators.spec.js` (11 grouped tests covering A01–A16 pure SI analytical physics, B01–B26 real transformed mechanical load-path, 6 spring endpoints, outward-narrowing seat taper vertex-slice verification & negative control, wire radius/clearance, negative controls & multi-angle debug views, C01–C13 temporal rendering & pointer/resource stability, D01–D17 22-viewport + landscape responsive overlay matrix & route isolation, and E01–E15 lifecycle/reduced-motion/fallback; includes 1 `@smoke` test) and `tests/visual-qa.spec.js` (QA 121–139).

### 6.11 Modern Physics (Theory): Twin Paradox in Special Relativity (`src/courseVisuals/modernPhysicsTwins.ts`)

The Modern Physics (`modern-physics`) visualization depicts the classic special-relativity Twin Paradox thought experiment adapted from Kenneth S. Krane, *Modern Physics* (4th ed., Wiley, Chapter 2, Section 2.6, "The Twin Paradox"). It is strictly flat-spacetime special relativity (no general relativity, gravitational time dilation, or preferred absolute rest frame) and is completely isolated from the laboratory Thomson $e/m_e$ scene (`lab-modern-physics`).

#### Analytical Flat-Spacetime Model & Birthday Signal Ledger
1. **Normalized Earth-Frame Kinematics (`TWIN_RELATIVITY_CONSTANTS`):**
   - Units: Earth-frame coordinate time $t$ in years, position $x$ in light-years, speed of light $c = 1\,\text{ly/yr}$.
   - Stationary Earth ($x_E = 0$) and unnamed distant planet ($x = d = 6\,\text{ly}$) share the chosen inertial Earth frame.
   - Traveler spacecraft coasts outbound at $\beta = +0.6$ for $t \in [0, 10]\,\text{yr}$, reverses inertial frame at $(x, t) = (6\,\text{ly}, 10\,\text{yr})$ with idealized negligible turnaround duration, and returns at $\beta = -0.6$ for $t \in [10, 20]\,\text{yr}$ to reunite at $(0, 20\,\text{yr})$.
   - Lorentz factor $\gamma = (1 - \beta^2)^{-1/2} = 1.25$ ($\gamma^{-1} = 0.8$).
   - Path-dependent proper times: $\tau_E(t) = t$ ($20\,\text{yr}$ at reunion) and $\tau_A(t) = \int_0^t \sqrt{1 - \beta(s)^2}\,ds = 0.8\,t$ ($16\,\text{yr}$ at reunion), producing a $4\,\text{yr}$ difference upon reunion. Each coasting leg satisfies the invariant interval $\Delta\tau_{\text{leg}} = \sqrt{10^2 - 6^2} = 8\,\text{yr}$.
2. **Causal Birthday Light Signals (`createBirthdaySignalLedger`):**
   - Earth emits $n = 1 \dots 20$ signals at integer Earth years $t = n$ propagating along $+X$ at $c = 1\,\text{ly/yr}$ ($x_{\text{sig}}(t;n) = t - n$).
   - Outbound receptions ($n = 1 \dots 4$): $t_{\text{arr}} = n / (1 - \beta) = 2.5\,n \in \{2.5, 5.0, 7.5, 10.0\}\,\text{yr}$ (relativistic Doppler receding ratio $\sqrt{(1-\beta)/(1+\beta)} = 0.5$, 4 signals in $8$ proper years). Signal $n=4$ arrives at turnaround.
   - Inbound receptions ($n = 5 \dots 20$): $t_{\text{arr}} = (n + 12) / 1.6 \in [10.625, 20.0]\,\text{yr}$ (relativistic Doppler approaching ratio $\sqrt{(1+\beta)/(1-\beta)} = 2.0$, 16 signals in $8$ proper years). Signal $n=20$ is emitted and received with zero flight duration at reunion ($t = 20\,\text{yr}$).
   - Coordinate simultaneity vs. physical reception: outgoing and incoming comoving frames assign Earth-coordinate times $t_E = 10 - 0.6 \times 6 = 6.4\,\text{yr}$ and $10 + 0.6 \times 6 = 13.6\,\text{yr}$ to the turnaround event (disclosed analytically without jumping the visible Earth clock), while a physical light signal announcing turnaround reaches Earth at $t = 10 + 6 = 16\,\text{yr}$.
3. **Editorial Display Schedule, Twin Portrait Busts & Minkowski Sculpture (`TWIN_DISPLAY_SCHEDULE`, `TWIN_AGING_CONSTANTS`, `TWIN_SCENE_ANCHORS`, `src/courseVisuals/twinPortraitBust.ts`):**
   - A $22.0\,\text{s}$ deterministic loop maps display time $d$ to journey time $t$: $0 \le d < 1.5\,\text{s}$ departure hold ($t = 0$, fade-in over first $0.6\,\text{s}$, initial mount at $d = 0.8\,\text{s}$); $1.5 \le d < 9.5\,\text{s}$ outbound ($t = 1.25(d - 1.5)$); $d = 9.5\,\text{s}$ turnaround ($t = 10$, brief $0.50\,\text{s}$ symbolic attitude yaw blend around $+Y$); $9.5 \le d < 17.5\,\text{s}$ inbound; $17.5 \le d < 21.0\,\text{s}$ reunion hold ($t = 20$); $21.0 \le d < 22.0\,\text{s}$ editorial fade-out before resetting cleanly to $d = 0$.
   - **Primary Foreground (`Earth Twin` left, `Traveler Twin` right):** Two identical sculpted human portrait busts built with shared anatomical topology (`twinPortraitBust.ts`), starting at illustrative `Age 30.0` (`TWIN_AGING_CONSTANTS.isIllustrativeStartingAge = true`) and aging continuously via $\text{Age}(\tau) = 30 + \tau$ (Earth: $30 \to 50$, Traveler: $30 \to 46$). Both share the identical smooth $C^1$ `evaluateTwinAgingState()` function driving relative morph-target forehead/glabella/crow's-feet/nasolabial creases, crease patina, and temple-first hair silvering (`EARTH TWIN` / `TRAVELER TWIN`, `Age 30.0 → 50.0` vs. `46.0`, `τE` vs. `τT`, and shared `/ 20 yr` scale bars in LTR English physics notation).
   - **Secondary Centerpiece (`mapMinkowskiToScene`):** Exact $1:1$ metric Minkowski spacetime diagram (`minkowskiScalePerUnit = 0.068` scene units per `1 ly = 1 yr`) tracing `A(0,0) → B(6,10) → C(0,20)` with accrued bright tubes vs. muted future paths, exact $45^\circ$ causal birthday light rays, and live Earth/Traveler markers.
   - **Subordinate Spatial Strip & Accessibility:** Compact Earth emblem (`r = 0.068`), turnaround beacon (`6 ly`), miniature spacecraft (`shipScale = 0.25`), and 20-slot causal pulse pool aligned directly below `x = 0..6 ly`; rest of website stays Persian RTL while `CoursePresentation.visualDescription` supplies a static `sr-only` Persian screen-reader description in `src/coursePage.ts`.
   - Fixed frontal `OrthographicCamera` fitted cleanly to full stage bounds (`fillX`/`fillY`); `<= 899px` mobile overlay uses integrated layout-specific composition (`applyLayoutModeTransforms()` placing twin busts flanking the Persian text column, central `0.84x` uniform-scale Minkowski trace behind copy, key readouts cleanly below CTA, and decorative strip hidden) with `prefers-reduced-motion` rendering static reunion (`d = 19.0\,\text{s}`, Age `50.0` vs `46.0`) in the same integrated layout; WebGL failure reveals English-only `MODERN_THEORY_TWINS_FALLBACK_SVG`.

- **Dedicated Tests:** `tests/modern-physics-twins.spec.js` (27 tests covering A01–A20 relativity/ledger/aging invariants, B01–B15 portrait bust shared topology & morph/silvering separation, 1:1 Minkowski rays, English-only readouts, clearances & negative control, C01–C14 22-viewport safe-band matrix & `.course-visual-description` accessibility, D01–D12 lifecycle/reduced-motion/English fallback; includes 1 `@smoke` test) and `tests/visual-qa.spec.js` (QA 140–158).

---

## 7. Mobile Hero Integration & Whitespace Optimization

On mobile viewports ($< 700\text{px}$):
1. **Elimination of Dead Whitespace:** Bounded hero stage heights (~$290\text{px}$ to $350\text{px}$) across all 3D courses and $280\text{px}$ for text-only heroes bring the badge, title, and lead into natural proximity with the breadcrumb while eliminating empty dark voids above the resource catalog.
2. **First-Fold Reachability:** The course catalog heading and initial resource rows appear on the first mobile screen fold ($y \le 600\text{px}$), with `scroll-margin-top: 24px` on `#catalog-section` for smooth anchor jumps.
3. **Unified Composition:** The 3D canvas is embedded inside `.course-hero-<slug>` behind a linear top-to-bottom mask (`linear-gradient(to bottom, #000 88%, transparent 100%)`) and balanced radial text scrim, eliminating detached stage boxes.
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

The repository employs a **tiered validation strategy** balancing fast, deterministic remote CI with thorough local QA.

### 9.1 Test Discovery vs. Execution

Test counts should be derived dynamically via Playwright discovery tools rather than hardcoded into documentation:
```bash
# Discover all Playwright tests across repository (497 tests, 21 files)
npx playwright test --list

# Discover engineering regression tests excluding capture-only visual-qa.spec.js (335 tests, 20 files)
npm run test:regression -- --list

# Discover fast deterministic smoke tests (@smoke tag; 24 tests, 12 files)
npm run test:smoke -- --list

# Discover visual QA screenshot capture tests (162 tests, 1 file)
npm run test:visual -- --list

# Validate smoke suite composition invariants
node scripts/verify-smoke-selection.js
```

### 9.2 Current Test Suite Inventory

Dynamic test discovery (`npx playwright test --list`) enumerates **497 total test cases across 21 spec files**:

| Test Spec File | Discovered Tests | Focus & Coverage Scope |
| :--- | :-: | :--- |
| `tests/optics.spec.js` | 12 | Analytical sinc/diffraction/interference models, WebGL mount, non-blocking render, reduced motion, fallback SVG, aperture geometry invariants. (Includes 4 `@smoke` tests). |
| `tests/physics1-projectile.spec.js` | 14 | Analytical parabolic projectile trajectory, launch speed solver, Pasco ME-6825B apparatus invariants, stroboscopic positions, reduced motion. |
| `tests/physics2-induction.spec.js` | 11 | Flux derivative, Lenz law induced polarity, turnaround null currents, hollow solenoid invariants, galvanometer texture. |
| `tests/physics2-responsive-framing.spec.js` | 14 | Responsive camera framing for induction apparatus across viewports. |
| `tests/physics3-expansion.spec.js` | 19 | Linear expansion equations ($\Delta L = \alpha L_0 \Delta T$), dial gauge angle calculations, steam jacket & specimen invariants. |
| `tests/advanced-physics-flight.spec.js` | 9 | Dynamic pressure, airfoil lift/drag polar models, fan speed determinism, wind tunnel structural invariants. (Includes 1 `@smoke` test). |
| `tests/flight-responsive-framing.spec.js` | 15 | Responsive camera framing for flight wind tunnel apparatus across viewports. |
| `tests/solid-state-xrd.spec.js` | 19 | Bragg's law, silicon FCC diamond cubic selection rules, NIST SRM 640f Si (111)/(220)/(311) peak matching, goniometer kinematics. (Includes 1 `@smoke` test). |
| `tests/solid-state-xrd-responsive.spec.js` | 15 | Responsive camera framing for XRD radiation cabinet across viewports. |
| `tests/modern-physics-thomson.spec.js` | 30 | Analytical SI physics, Helmholtz field $B(I)=kI$, electron velocity solver, Lorentz radius $r(V,I)$, specific charge recovery, 12-second continuous cycle, mechanical load-path & centerline invariants, world-space beam buffer geometry, WebGL lifecycle, responsive framing & mobile overlay. (Includes 1 `@smoke` test). |
| `tests/lab-chemistry-titration.spec.js` | 29 | Deterministic 16 s 5-dose near-endpoint titration schedule, real transformed mechanical load-path & open-bore audits, interior liquid containment & droplet trajectory, 22-viewport responsive/overlay matrix, fixed camera, reduced motion & fallback SVG. (Includes 1 `@smoke` test). |
| `tests/lab-nuclear-physics-mca.spec.js` | 34 | Synthetic 512-event Cs-137 ledger, Compton edge & channel mapping, real transformed mechanical load-path, dynode/collector/cable contacts & negative control, causal 18.0 s animation phases, screen pixel & reset-fade audits, 28-viewport responsive/overlay matrix, fixed camera, reduced motion & fallback SVG. (Includes 1 `@smoke` test). |
| `tests/modern-physics-twins.spec.js` | 27 | Modern Physics (theory) Twin Paradox special relativity model ($\beta=0.6$, $6\,\text{ly}$, $\gamma=1.25$, $20\,\text{yr}/16\,\text{yr}$), illustrative Age $30 \to 50 / 46$ twin portrait busts with continuous aging morphs & temple silvering, 1:1 Minkowski rays, English-only canvas labels, 22-viewport safe-band matrix, reduced-motion static reunion pose, and English fallback SVG. (Includes 1 `@smoke` test). |
| `tests/physics3-coupled-oscillators.spec.js` | 11 | Physics III (theory) coupled mass–spring oscillators analytical SI normal-mode model, EOM residuals, energy conservation, real transformed load-path & 6 spring seat contacts, outward-narrowing seat taper vertex-slice audit, circular wire & pitch clearance, negative controls, 22-viewport + landscape responsive overlay matrix, fixed orthographic camera, reduced motion & fallback SVG. (Includes 1 `@smoke` test). |
| `tests/hero.spec.js` | 9 | Homepage magnetic dipole field vector mathematics, pointer interaction, WebGL fallback, context loss recovery. (Includes 2 `@smoke` tests). |
| `tests/ui.spec.js` | 40 | RTL layout across viewports, multi-column catalog grids, navigation, Persian search normalization, empty state reset, 11 course routes, compatibility adapter. (Includes 6 `@smoke` tests). |
| `tests/backend.spec.js` | 6 | HTTPS configuration enforcement, 86-file/11-course catalog model validation, 4-level WebDAV path matching, health & download API endpoints. (Includes 4 `@smoke` tests). |
| `tests/download.spec.js` | 3 | Hidden-iframe download flow, XML parser, 503 retry, live IUTBox smoke test. (Includes 1 `@smoke` test). |
| `tests/challenger_stress_download.spec.js` | 6 | Concurrency stress testing, status code matrix (404/409/422 permanent disable), 503 retry, single-lock in-flight gate. |
| `tests/motion.spec.js` | 12 | Page entrance motion, visibility observer pause/resume, availability preserving DOM focus, keyboard skip links. |
| `tests/visual-qa.spec.js` | 162 | Automated screenshot capture across desktop, tablet, mobile viewports, animation states, reduced motion, and fallback SVG for all 11 course heroes and homepage hero. |
| **Total Discovered Tests** | **497** | **Full repository test coverage across 21 spec files.** |

### 9.3 Tiered CI Contract (<120-Second Remote Target; Lean On-Demand Full Gate)

1. **Remote Fast Gate (`.github/workflows/verify.yml`):**
   - Automatically executes on pull requests to `develop` or `main`, and on direct push to `develop`.
   - Steps: `checkout` $\to$ Node.js 20 $\to$ `npm ci` $\to$ `npx playwright install --with-deps chromium` $\to$ `npm run build` $\to$ `node scripts/verify-smoke-selection.js` $\to$ `npm run test:smoke`.
   - Executes exactly the **24 deterministic smoke tests** (a strict subset of `test:regression`) verifying catalog count (86 files/11 courses), security/URL rejection, WebDAV parser, download iframe, core navigation/RTL, and critical hero math invariants.
   - **Operational Target:** Under 120 seconds execution time on GitHub Actions.
   - Excludes heavy test batteries: `npm test` and `npm run test:visual` do NOT run automatically on either `develop` or `main` PRs.
2. **On-Demand Full Verification (`.github/workflows/full-verify.yml`) & Final Release Gate:**
   - Executes `npm test` **only on demand**: via the `run-full-ci` label on pull requests targeting `develop` or `main`, or via manual `workflow_dispatch` (available in GitHub Actions UI once `full-verify.yml` exists on the default branch `main`).
   - Without the `run-full-ci` label, `full-verify` is intentionally skipped on both `develop` and `main` PRs (skipped $\neq$ passed).
   - Final releases to `main` rely on **one** clean local `npm test` pass on the exact frozen Git tree (`HEAD^{tree}`)—recording commit/tree SHA, command, exit code, counts, skips, duration, and log path in the PR body—and reuse that verified evidence across merge commits whenever the Git tree is identical. Any source-tree change invalidates prior evidence.
3. **Local Feature Iteration (Targeted Verification):**
   - Authors iterating on UI or a single course scene run `npm run build` plus targeted spec/screenshot commands (`npx playwright test tests/<suite>.spec.js --grep "<pattern>"`, `npx playwright test tests/visual-qa.spec.js --grep "<course-regex>"`) and inspect desktop/mobile screenshots manually; broaden to `npm run test:regression` (335 tests across 20 spec files, via `playwright.regression.config.js`) only for shared-code changes.
   - Green automated tests never replace human visual inspection.

---

## 10. Actionable Guide: Adding or Updating a Course Hero

When developing or extending a dedicated 3D visualization for any course (all 11 courses are implemented on this feature branch; unrecognized slugs retain the defensive text-only fallback), follow this established procedure:

1. **Verify Canonical Metadata (Read-Only):**
   - Check course slug, Persian title, and resource inventory in `src/collections.ts` and `src/catalog.ts`. **Do not modify** `src/collections.ts` or `src/catalog.ts`.
2. **Create Short-Lived Feature Branch:**
   - Branch strictly from current `github/develop`:
     ```bash
     git fetch github
     git checkout -b feat/course-<slug>-visual github/develop
     ```
3. **Implement Isolated Visual Scene:**
   - Create a dedicated module: `src/courseVisuals/<descriptiveName>.ts`.
   - Export an analytical mathematical model representing the curriculum-specific physical phenomenon (e.g. radioactive decay, Bohr atom, chemical kinetics).
   - Implement the `CourseVisualScene` interface:
     ```typescript
     export class CourseVisualSimulation implements CourseVisualScene {
       dispose(): void;
       getState(): CourseVisualState;
     }
     ```
   - Export entrypoint: `export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene>`.
   - Implement required lifecycle hooks: `IntersectionObserver` pause/resume, document `visibilitychange` pause, `prefers-reduced-motion` static frame, WebGL context loss recovery, and clean disposal of Three.js geometries/materials/textures.
4. **Design Accessible Static Fallback SVG:**
   - Craft a clean, accessible vector diagram depicting the experimental apparatus and key measurement annotations.
   - Embed into a hidden fallback wrapper: `<div class="course-static-fallback" hidden aria-hidden="true"><svg ...>...</svg></div>`.
5. **Register Scene in `src/coursePresentation.ts`:**
   - Update the course's entry:
     ```typescript
     "<slug>": {
       slug: "<slug>",
       lead: "...",
       visualKind: "3d-scene",
       visualLoader: () => import("./courseVisuals/<descriptiveName>.js"),
       fallbackSvg: MY_COURSE_FALLBACK_SVG,
     }
     ```
6. **Add Scoped Styles in `src/style.css`:**
   - Keep styles strictly namespaced to `.course-hero-<slug>`.
   - Maintain responsive bounds: min-height 440px desktop, 290px–350px mobile.
   - Do not modify global layout tokens, buttons, or shared navigation styling.
7. **Write Dedicated Playwright Invariant Tests:**
   - Create `tests/<slug>.spec.js` asserting analytical formula correctness, WebGL mount, context loss recovery, fallback SVG visibility, and responsive framing.
   - Tag at most **ONE** fast, deterministic, critical assertion with `@smoke`.
   - Add screenshot capture tests in `tests/visual-qa.spec.js`.
8. **Targeted Local Verification & Final Release Gate:**
   - During development/fixes: verify locally with `npm run build`, targeted `npx playwright test tests/<slug>.spec.js` (and `--grep` filters for rapid iteration), and targeted `npx playwright test tests/visual-qa.spec.js --grep "<course-regex>"`; inspect desktop and mobile screenshots manually. Use `npm run test:regression` for shared-impact changes. Do not run full `npm test` or unfiltered `npm run test:visual` for routine isolated edits.
   - For final isolated integration into `develop`, targeted local verification + passing fast `verify` smoke CI is sufficient; reserve one clean local `npm test` (or explicitly opted-in `full-verify`) for the final frozen release tree to `main`.
9. **Submit PR & Follow Integration Workflow:**
   - Push to `github` and open PR targeting `develop` (never `main`).
   - Allow fast remote `verify` workflow to validate build and smoke tests.
   - Merge PR on GitHub, then fast-forward mirror the exact merge commit SHA to Gitea `origin/develop`.
