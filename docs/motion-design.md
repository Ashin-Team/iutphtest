# Physics in motion — review and verification

> **Historical Document Note:** The 2D SVG sine-wave hero described in this document was superseded by the native Three.js magnetic dipole sculpture in src/hero/*, and the unused legacy 2D wave implementation was subsequently removed. This document is retained for historical record and context, not as current runtime guidance.

The home illustration now contains two counter-propagating wave packets, a dotted superposition trace, and linked sample markers. Its geometry changes throughout normal viewing. The old external image and infinite frame-shadow animation no longer drive the hero. Static inline geometry remains accessible when motion is reduced or unsupported.

The existing Persian copy, RTL typography, two pages, single collection and ten resources are preserved. Home content enters in a measured 24px sequence; a collection reveal runs once when visible. Library sections enter once, while availability/checking updates retain their sections and controls. Search/category input cancels outstanding mount reveals immediately. Rows gain a fine violet focus/hover accent, categories gain a short active underline, and unavailable buttons remain disabled. All hover enhancements are limited to fine pointers with hover capability.

## Implementation

- `src/wave.ts`: static SVG plus one bounded RAF loop. Three paths with 97 samples each; geometry updates at most 30 times/s desktop and 20 times/s compact mobile, without layout measurements in the frame callback. Hidden, offscreen, reduced-motion and persisted pagehide states pause it; page return resumes without accumulating elapsed time. Removal/unload disposes it.
- `src/motion.ts`: short native Web Animations reveals and a one-shot collection observer. Base content remains visible without this enhancement. Preference changes cancel current reveals.
- `src/main.ts`: inserts the illustration and patches download controls without replacing the catalog on asynchronous availability/check completion. Keyboard focus returns after checking only when the user has not focused another control.
- `src/style.css`: coordinated entrance timing, interaction accents, static glows, true reduced-motion override, compact SVG presentation. Mathematical SVG labels use LTR direction without altering Persian text.
- `index.html`, `library.html`, `public/favicon.svg`: local wave favicon resolves the pre-existing missing-favicon console failure.
- `tests/motion.spec.js`, `tests/ui.spec.js`: motion progression/lifecycle/race tests and accessible illustration assertions.
- `scripts/capture-motion.mjs`, `scripts/profile-motion.mjs`: repeatable evidence and renderer profiling tools. No runtime dependencies added.

Backend code, catalog, collection definitions, download redirect protocol, systemd management, deployment configuration and production were unchanged. The existing static `public/wave.svg` remains available for older cached clients.

## Validation

Baseline at `c517dd6b19b1953fc48897ab1becee7d7c67aaf0`: build passed; 29 tests passed, one failed because the favicon returned 404, one optional live test skipped.

Final commands:

```sh
npm run build
CHROMIUM_PATH=/usr/bin/chromium npm test
```

Final outcome: **35 passed, 1 skipped, 0 failed** (36 selected tests).

- Functional regressions: four backend tests, one mocked browser-download test and eighteen existing UI tests passed. Direct 302 redirect, no PDF body proxying, original filenames, repeated hidden-frame reuse, upstream failures and iframe XSS safeguards passed.
- Motion behavior: twelve tests passed. They sample intermediate entrances, compare wave geometry after 650ms, verify offscreen pause/resume, simulate hidden visibility deterministically, change reduced-motion preference live, check disposal, preserve mount nodes across immediate/150ms/650ms/error responses and exercise input during mount. Native background-tab behavior is simulated in headless Chromium; real interactive-browser backgrounding is not claimed as independently tested.
- Accessibility/responsive: existing eight widths (320, 360, 375, 390, 768, 1024, 1440, 1920), Persian fonts/bidi, accessible SVG name, no overflow, keyboard skip/focus, >=44px controls, mobile tap/scroll, static reduced-motion fallback and local-only page assets passed. This is targeted verification, not a screen-reader audit.
- Live integration: skipped because `IUTBOX_SHARE_URL` is absent. Library footage uses explicitly mocked availability and a deliberately failing check; it does not demonstrate a live share or a successful real transfer.

## Payload and runtime measurements

Both builds were measured with the same Node `zlib.gzipSync` default compressor. The baseline build used an archived source copy, without changing the checkout.

| Compressed output | Before bytes | After bytes | Delta | Change |
| --- | ---: | ---: | ---: | ---: |
| JavaScript | 4,782 | 6,821 | +2,039 | +42.64% |
| CSS | 4,735 | 4,808 | +73 | +1.54% |
| Entire generated frontend | 280,800 | 283,177 | +2,377 | +0.85% |

JS + CSS increased by **2,112 bytes (~2.06 KiB)**. The full-output number includes both HTML pages, all emitted font formats (including unused browser fallbacks), the retained static SVG and favicon; it is not a single-navigation network transfer measurement. These are computed gzip budgets, not a claim that the local Node server enables gzip transport.

One five-second window per state, headless Chromium 154, Linux cloud machine, Node 24; tracing enabled in both windows:

| Measurement | Active | Reduced-motion pause |
| --- | ---: | ---: |
| Renderer task time | 4.3115% | 0.0071% |
| Script time | 47.074ms | 0ms |
| RAF callbacks (includes frames that skip geometry updates) | 301 | 0 |
| Callback duration median / p95 | 0.10ms / 0.40ms | 0 / 0 |
| DOM nodes | 242 | 242 |

The trace includes renderer work beyond the wave; sampling and trace instrumentation add overhead. There is no claim of a device-wide CPU percentage or guaranteed 60fps. Physical-phone performance and real background-tab behavior remain review items. No obvious composition instability was seen in sampled mobile scroll footage, but this is not a hardware benchmark.

## Visual evidence and refinement

Evidence from the production bundle is stored **outside Git** at `/workspace/motion-evidence/`:

- `home-desktop.webm` — 14.60s, load, changing wave, CTA and collection hover.
- `home-mobile.webm` — 14.36s, living compact wave and scrolling.
- `library-desktop.webm` — 12.32s, entrance, categories, Arabic/Persian search, empty/reset, checking and safe error feedback.
- `before-home-desktop.png`, `before-home-mobile.png`, `before-library-desktop.png`, `before-library-mobile.png`.
- `after-home-desktop.png`, `after-home-mobile.png`, `after-library-desktop.png`, `reduced-motion.png`.
- `entrance-frames.png`, `final-desktop-frames.png`, `final-mobile-frames.png`, `final-library-frames.png` — sampled frames from the recordings.
- `home-trace.json`, `runtime-profile.json`, `bundle-comparison.json`.

Browser-rendered screenshots and sampled recording frames were inspected; recordings were not played through in a video player. Those samples show the entrance progressing and the crests/troughs changing while adjacent text stays steady. Refinements after visual inspection corrected LTR SVG labels, moved the legend away from the caption, removed clipped legend marks on compact mobile, and restored the touch current-page highlight independently of hover.

Subjective rubric based on those samples, **not user aesthetic approval**:

| Criterion | Score / 5 | Evidence and limitation |
| --- | ---: | --- |
| Signature / identity | 4 | Fine-grid, opposing spectral waves and sample tether form a coherent instrument; deliberately restrained. |
| Visible continuous wave motion | 5 | Clearly different crest/trough arrangements in successive desktop/mobile frames and measured path changes. |
| Choreography / rhythm | 4 | Distinct intermediate text/panel/CTA frames; settles within roughly 1.1s. |
| Interaction quality | 4 | Steady result text, responsive search, active underline, focus/hover accent and real checking/error states. |
| Calm / legibility / hierarchy | 5 | Only the contained wave moves continuously at rest; Persian text and catalog remain legible. |
| Mobile / reduced-motion polish | 4 | Compact fold retained, touch state corrected, static accessible scene verified; physical devices not tested. |
| Efficiency / simplicity / maintainability | 5 | No dependencies, 158 lines across the two motion modules, +2.06 KiB JS/CSS gzip, zero paused callbacks. |

Review the three videos for visual sign-off before considering production deployment.

## Reproduce the evidence

From the existing isolated checkout, use the running local server or start the development server for local review. No extra Git worktree is needed. These commands are development/validation commands; they do not replace the existing production systemd workflow.

```sh
npm run build
# In a separate local terminal, if a local server is not already running:
npm run dev -- --port 5173
# In this cloud environment, system Chromium and FFmpeg are already prepared:
PLAYWRIGHT_BROWSERS_PATH=/workspace/.cache/ms-playwright CHROMIUM_PATH=/usr/bin/chromium \
  node scripts/capture-motion.mjs http://127.0.0.1:5173
CHROMIUM_PATH=/usr/bin/chromium node scripts/profile-motion.mjs http://127.0.0.1:5173
```

Default artifacts go into ignored `.local/motion-evidence/`. You may pass an output directory as the second argument. On another machine, use the usual `npx playwright install chromium ffmpeg` first, or set `CHROMIUM_PATH` to an existing browser. The cloud encoder download was blocked by network policy; the cloud recording cache uses a symlink to the existing `/usr/bin/ffmpeg` at `/workspace/.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux`. No TLS or integrity verification was disabled.

Load `home-trace.json` into Chrome DevTools Performance to inspect the trace. Open WebM files in a video player/browser. No public cloud preview or deployment was created.

## GitHub and production handoff

Continue only `feature/motion-design`; never merge/deploy this feature without user approval. The PR description is prepared in `docs/motion-pr.md`. GitHub API access returned `Forbidden`, so creating/updating a PR through the API was unavailable; Git fetch/push access is independently verified and reported in the chat. Manually open GitHub Compare (base `main`, compare `feature/motion-design`) and paste that description.

Operational follow-up remains separate: `manage.sh` suppresses health failures (`cmd_check_health || true`), and `setup` builds in the live directory and only prints missing-unit installation guidance. Those existing limitations were inspected and retained, not presented as production-safe or fixed by this feature.
