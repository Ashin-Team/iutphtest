# Give the physics library a kinetic wave and curated archive identity

> **Historical PR Note:** The 2D SVG sine-wave hero described in this historical feature branch description was superseded by the native Three.js magnetic dipole sculpture in src/hero/*, and the unused legacy 2D wave implementation was subsequently removed. This document is retained for historical record, not as current runtime guidance.

The previous hero animated its frame around a static SVG, while fast availability responses could replace catalog sections before their entrance completed. This branch introduces counter-propagating cyan/violet wave geometry, lifecycle-aware pausing and stable download-control updates that preserve catalog entrances and keyboard focus.

The collection area now gains a quiet exhibit backdrop from two original instrument studies: a cropped analog dial and machined optical assembly. Soft masks, restrained material detail and muted metal accents integrate them into the empty space; the library intro and mobile variants remain much quieter. The backdrop is static, behind content and pointer-transparent. Existing Persian RTL copy, two-page structure, ten resources, direct-download protocol and production tooling are preserved.

Validation: production build passed; **36 tests passed, one optional live IUTBox test skipped**. Tests cover all eight viewport widths, wave progression/pausing, reduced-motion changes, API races, keyboard/touch, native hidden-frame downloads, XSS defenses and an unavailable artwork asset. There are no runtime dependencies added.

The archive refinement adds 2,450 gzip bytes across generated frontend output (+0.87%), with unchanged JavaScript size. A five-second Chromium sample measured 4.16% renderer task time with the wave active and 0.008% paused, with zero paused RAF callbacks. Short cloud samples are not physical-device FPS guarantees.

See `docs/motion-design.md` for the wave implementation and `docs/archive-identity.md` for the identity refinement, before/after budgets and screenshots/recording paths. Large evidence files remain outside Git. Browser screenshots and sampled video frames were inspected and used to refine the composition; visual direction remains for user review.

Live IUTBox remains unverified in this environment. Existing systemd tooling and its known health-check/live-path setup limitations are preserved. Do not merge or deploy automatically.
