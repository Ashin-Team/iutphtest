# Kinetic Physics Hero — Architecture & Art Direction Review

## 1. Executive Summary
This document reviews the implementation of the **Signature Kinetic Hero** for the IUT Physics Library (`iutphtest`) homepage on branch `feat/kinetic-physics-hero`. The legacy SVG sine-wave animation has been replaced by a living, three-dimensional kinetic field sculpture operating under physically plausible magnetic dipole equations via GPU instancing (`THREE.InstancedMesh`), while strictly preserving global colors, Persian RTL typography, accessibility contracts, and backend/library isolation.

---

## 2. Art Direction & Visual Grammar: “Quiet Precision”

### Conceptual Model
- **Physical Inspiration**: A 3D magnetic dipole field with moment vector $\vec{m}$ and observation vector $\vec{r}$:
  $$\vec{B}(\vec{r}) = \frac{\mu_0}{4\pi} \left[ \frac{3\vec{r}(\vec{m} \cdot \vec{r})}{(r^2 + \epsilon^2)^{5/2}} - \frac{\vec{m}}{(r^2 + \epsilon^2)^{3/2}} \right]$$
  Near-center softening $\epsilon = 0.8$ ensures non-divergent velocities.
- **Form & Silhouette**: Hundreds of precision-faceted aerodynamic fins arranged across 3 nested elliptical volumetric shells with a discernible central void ($\emptyset$) and deliberate lateral asymmetry.
- **Palette Integrity**: Preserves existing site tokens (`--canvas: #0e131e`, `--deep: #080d18`, `--surface: #171e2c`, `--raised: #222b3b`). The sculpture materials use cool metallic slate (`#4a5d78`), deep steel (`#354458`), with restrained `--cyan` (`#56d8f5`) highlights on ~7% of focal instances catching directional rim lighting, and subtle lavender accents (`#9d8ff5`) on ~3%. No neon glow, laser beams, or cartoon formulas.

---

## 3. Four Coordinated Layers of Motion

1. **Initial Reveal (~1,250ms)**: Smooth cubic ease-out expansion from a compact nucleus to the stable field configuration without erratic fly-ins.
2. **Ambient Life**: Subtle harmonic field oscillation $\vec{B}_{\text{ambient}}(t, \vec{r})$ with rotational damping, avoiding simple continuous spinning or repetitive sine waves.
3. **Pointer Interaction**: Virtual magnetic pole perturbation tracking mouse coordinates in 3D space, creating smooth localized deflection with spring-damper return ($\zeta \approx 0.88$). Touch-safe on mobile devices.
4. **Secondary Interaction / Dipole Reversal**: Discrete scene click or keyboard focus trigger (Enter/Space) inverts $\vec{m} \to -\vec{m}$, morphing the sculpture into a reconfigured magnetic field state over ~1,000ms.

---

## 4. Prototypes Evaluation & Rubric

Before final assembly, three spatial field arrangements were prototyped:
- **Variant A — Dipole Halo**: Open elliptical volumetric shell aligning with magnetic field lines with a central negative void.
- **Variant B — Magnetic Fan**: Layered three-dimensional fan arrays expanding along field directions.
- **Variant C — Field Lattice**: Freeform non-flat lattice with volumetric twist.

### 1–5 Rubric Evaluation:
| Criterion | Variant A (Dipole Halo) | Variant B (Magnetic Fan) | Variant C (Field Lattice) |
|---|:---:|:---:|:---:|
| Silhouette & Balance | **4.9 / 5** | 4.1 / 5 | 3.8 / 5 |
| Depth & Volume | **4.8 / 5** | 4.3 / 5 | 4.2 / 5 |
| Material & Contours | **4.7 / 5** | 4.2 / 5 | 3.9 / 5 |
| Motion Character | **4.9 / 5** | 4.0 / 5 | 3.7 / 5 |
| Brand & Quiet Precision | **5.0 / 5** | 4.2 / 5 | 3.6 / 5 |
| Legibility & Copy Spacing | **4.9 / 5** | 4.4 / 5 | 4.0 / 5 |
| Mobile Adaptability | **4.8 / 5** | 4.1 / 5 | 3.9 / 5 |
| Performance (Draw calls/FPS) | **5.0 / 5** (1 draw call) | 4.6 / 5 | 4.5 / 5 |
| **Total Score** | **39.0 / 40 (Winner)** | 33.9 / 40 | 31.6 / 40 |

**Winner**: Variant A (Dipole Halo) was chosen and refined through multiple polishing passes (tapered 5-sided fin beveling, ACESFilmic tone mapping, and clamped DPR).

---

## 5. Performance & Bundle Budgets

| Metric | Target | Baseline | Feature (`feat/kinetic-physics-hero`) | Status |
|---|---|---|---|:---:|
| **Library JS Gzip** | No increase | 6.95 KiB | 6.96 KiB (+10 bytes, 0 Three.js) | **PASS** |
| **Homepage Hero Chunk Gzip** | $\le 170$ KiB | 0 KiB | **134.12 KiB** | **PASS (-35.9 KiB under budget)** |
| **Desktop FPS (1440x900)** | 50–60 FPS | 60 FPS (SVG) | 60 FPS (1 draw call, 720 instances) | **PASS** |
| **Mobile FPS (390x844)** | 24–30 FPS | 60 FPS | ~30 FPS (220 instances, clamped DPR) | **PASS** |
| **Draw Calls** | $\le 3$ | N/A | **1 draw call** (`THREE.InstancedMesh`) | **PASS** |
| **Offscreen/Hidden Loop** | 0 RAF | 0 RAF | **0 RAF** (`IntersectionObserver`, `visibilitychange`) | **PASS** |

---

## 6. Accessibility & Progressive Enhancement

- **Screen Readers**: The container provides a semantic `role="img"` with descriptive Persian text. The Three.js canvas is `aria-hidden="true"`.
- **Manual Pause/Resume**: Dedicated, keyboard-operable 44×44px button with dynamic `aria-label` ("توقف حرکت مجسمه سینتیک" / "ادامه حرکت مجسمه سینتیک") and `aria-pressed`.
- **Prefers Reduced Motion**: Automatically defaults to paused state, respecting live OS preference changes without background GPU loops.
- **Static Fallback**: Embedded SVG silhouette renders immediately before JavaScript/Three.js initializes or if WebGL context is lost.

---

## 7. Evidence & Verification Artifacts

Visual evidence and recordings stored in `.local/kinetic-hero-evidence/`:
- `hero-desktop-1440.png` — Desktop 1440×900 full layout view
- `hero-desktop-1920.png` — Desktop 1920×1080 full layout view
- `hero-desktop-t0.2s.png`, `hero-desktop-t1.5s.png`, `hero-desktop-t5.0s.png` — Temporal reveal sequence
- `hero-interaction-hover.png` — Magnetic deflection under pointer
- `hero-interaction-morph.png` — Dipole reversal reconfiguration
- `hero-mobile-320.png`, `hero-mobile-375.png`, `hero-mobile-390.png`, `hero-mobile-430.png` — Responsive mobile captures
- `hero-tablet-768.png`, `hero-tablet-1024.png` — Tablet viewport captures
- `hero-reduced-motion.png` — Static accessible silhouette under reduced motion
- `kinetic-hero-desktop.webm` — 15-second real desktop interaction video
- `performance-compare.json` — Machine-readable performance metrics
