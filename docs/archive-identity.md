# Curated scientific archive identity

> [!NOTE]
> **Historical PR Note:** This document records the vector instrument backdrop refinement authored during `feature/motion-design` (commit `464ae41e2f60df50bce080e08eec64de98b0afdf`). The 2D wave hero referenced herein was subsequently replaced by the native 3D dipole hero sculpture (`src/hero/*`). Retained for historical design provenance.

Refines `feature/motion-design` from `464ae41e2f60df50bce080e08eec64de98b0afdf`.

The collection area now reads as an exhibit backdrop: a cropped engraved analog dial and a machined optical rim share the unused space beside the collection card. These are original vector studies of instrument forms. Restrained glass coatings, metal bands, scale ticks and soft edge masks provide material detail without introducing experiment-specific imagery, labels or controls.

The home composition is richer; the library intro reuses the same illustration at much lower opacity, fading before the text. Mobile shows a smaller, quieter edge fragment. Warm metal details tie section labels, borders and collection hover states together, while cyan continues to identify navigation/actions and the living wave.

An initial browser pass exposed a nearly complete lens object and hard crop boundaries. The final refinement crops the assembly further and fades both axes inside the SVG, giving the objects soft integration into the dark surface. Desktop, tablet, narrow/mobile and reduced-motion screenshots and sampled video frames were inspected. Recordings were not played through in a video player; review them for aesthetic sign-off.

## Changed files

- `src/style.css`: static decorative background layers, responsive crops, muted metal accents and matching collection hover treatment.
- `public/instrument-fragments.svg`: one reusable local asset, with two instrument families and no scripts, filters or remote references.
- `tests/ui.spec.js`: artwork-outage regression; navigation and Persian/Arabic search remain usable in reduced-motion mode.
- `docs/archive-identity.md`: this report.
- `docs/motion-pr.md`: updated description of the complete feature branch.

No changes to application/download logic, wave lifecycle, catalog, backend, dependencies, lockfile or production tooling.

## Validation and motion

`npm run build` passed. `CHROMIUM_PATH=/usr/bin/chromium npm test`: **36 passed, 1 skipped, 0 failed**.

All eight existing viewport widths passed, including no horizontal overflow, local Persian fonts, >=44px controls and library interactions. Existing wave progression, offscreen/hidden pause, reduced-motion changes, API response races, keyboard focus, native hidden-iframe downloads and XSS regression checks still pass. The live IUTBox test remains skipped because no share URL is configured.

The new identity is always static and adds no loop or reveal dependency. Decorative layers sit behind content, do not accept pointer events and are absent from the accessibility tree. Reduced motion retains the backdrop immediately, with the existing static wave fallback. An unavailable artwork asset leaves the interface functional; the SVG also decoded successfully in Chromium.

## Performance comparison

Computed with the same Node `zlib.gzipSync` compressor before and after:

| Output | Before gzip bytes | After gzip bytes | Change |
| --- | ---: | ---: | ---: |
| JavaScript | 6,821 | 6,821 | 0 |
| CSS | 4,808 | 5,170 | +362 |
| Instrument SVG | 0 | 2,094 | +2,094 |
| Entire generated frontend | 283,177 | 285,627 | +2,450 (+0.87%) |

The SVG is 6,312 bytes uncompressed. CSS + SVG add approximately **2.40 KiB gzip**, with no new dependency or JavaScript behavior. Entire-output totals include both HTML pages and all emitted font formats; they are not a single-navigation transfer measurement. Gzip sizes are computed budgets, not a claim that the local Node server compresses responses.

Five-second headless Chromium renderer samples, using the existing profile script:

| State | Before renderer task time | After renderer task time | Before / after RAF callbacks |
| --- | ---: | ---: | ---: |
| Active wave | 4.646% | 4.156% | 300 / 301 |
| Reduced-motion pause | 0.0198% | 0.0079% | 0 / 0 |

Callback median/p95 remained approximately 0.10/0.40ms. These short windows include instrumentation overhead and normal run variation; they do not establish a speed improvement or physical-phone FPS guarantee. The important outcome is unchanged wave work and zero paused callbacks, with no added ambient animation.

## Evidence and reproduction

Artifacts are outside Git in `/workspace/archive-evidence/`:

- `before-home-desktop.png`, `before-home-tablet.png`, `before-home-mobile.png` and matching library screenshots.
- `after-home-desktop-static.png`, `after-home-tablet-static.png`, `after-home-mobile-static.png`, `after-home-narrow-static.png` and matching library screenshots. These use reduced motion for consistent composition comparisons.
- `home-desktop.webm`, `home-mobile.webm`, `library-desktop.webm`; `desktop-frames.png`, `mobile-frames.png`; `reduced-motion.png`.
- `bundle-comparison.json`, `before-profile/runtime-profile.json`, `after-profile/runtime-profile.json`, and corresponding `home-trace.json` files.

Recordings use the production bundle on the local validation server. Library footage uses the existing safe mocked availability/check failure fixture, not a live IUTBox connection.

Reuse the commands in `docs/motion-design.md` with `scripts/capture-motion.mjs` and `scripts/profile-motion.mjs`; pass the desired output directory as the second argument. Local files and videos can be opened directly for review. Main and production remain untouched; merging/deployment remains a separate user decision.
