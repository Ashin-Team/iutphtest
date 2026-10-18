# Kinetic Physics Hero

## Result

The homepage scene is now a transparent, unframed stage integrated with the dark hero background. Its 240 desktop and 144 mobile tapered fins follow deterministic dipole field loops. Persian copy, the two resource links, and accessible pause and polarity buttons stay in the foreground. On phones the scene becomes a full-width, short section below the actions instead of a framed thumbnail. The library page does not load the Three.js engine.

The first browser render showed that the original ellipsoid distribution still read as a burst of spikes. I replaced that point cloud with fins sampled along nested dipole loops and lowered the desktop instance count from 360 to 240 after measuring SwiftShader rendering cost. The loops remain distinct in the final desktop and mobile captures.

## Behavior and resilience

- Polarity changes rotate the dipole vector through a smooth quaternion arc, including the 180-degree case. A midpoint and repeated reversal check confirms finite, unit-length vectors and both final polarities.
- The static SVG remains visible until WebGL renders its first frame. Failed module loads, renderer errors, and lost contexts leave the static artwork in place.
- Canvas input is decorative and excluded from keyboard focus. Pointer motion is tracked on the hero, ignores text and controls, and maps through the scene camera. Real Persian-labeled buttons control pause and polarity.
- Reduced motion switches to a fully composed static render and stops RAF callbacks. Hidden and offscreen states also stop the loop. Resize, intersection, media preference, page lifecycle, and direct hero removal listeners are released during disposal. Context restoration reuses the scene and renderer resources rather than adding another mesh or listener set.
- No server, IUTBox, resource catalog, download, or deployment files were changed.

## Verification

On the final full Playwright run, **41 tests passed and one optional live IUTBox test was skipped** because no share URL was configured. The suite covered RTL/responsive layouts, existing library behavior, the dipole reversal, keyboard controls, WebGL failure, context loss and restoration, and library isolation. The production build and `node scripts/verify-bundles.mjs` passed.

Bundle audit results: initial JavaScript is 6.75 KiB gzip; the dynamically loaded hero chunk is 131.47 KiB gzip, below its 170 KiB limit. The audit found no Three.js references in the library HTML or initial JavaScript. Browser requests on `/library.html` also contained no engine or Three.js request.

Runtime sampling used headless Chromium on Node 24 in the cloud Linux container. Chromium reported the SwiftShader software renderer. At 1440×900, the five-second active window recorded 287 RAF callbacks (about 57 per second), with 0.5 ms callback p95; the reduced-motion window recorded zero callbacks. At 390×844, the active window recorded 301 callbacks (about 60 per second), with 0.3 ms p95; reduced motion again recorded zero. These are headless callback samples, not measurements from a physical desktop or phone and not a guarantee of display FPS.

## Visual evidence

Screenshots and performance JSON are saved under `.local/kinetic-hero-v2-evidence/final/`, which is ignored by Git. Captures include 320, 360, 375, 390, and 430px phones; 700, 768, and 1024px tablet transitions; and 1280, 1440, and 1920px desktops, plus the initial reveal, settled scene, pointer interaction, polarity change, reduced-motion mode, and static fallback. `kinetic-hero-desktop.webm` records the desktop interaction sequence and is 15.24 seconds long.

To regenerate from the repository root with the dev server running:

```sh
CHROMIUM_PATH=/usr/bin/chromium node scripts/capture-kinetic-hero.mjs http://127.0.0.1:5173 .local/kinetic-hero-v2-evidence/final
CHROMIUM_PATH=/usr/bin/chromium node scripts/profile-motion.mjs http://127.0.0.1:5173 .local/kinetic-hero-v2-evidence/final/performance/desktop 1440
```

Playwright video capture needs its matching FFmpeg executable available to Playwright. For these captures I exposed the installed `/usr/bin/ffmpeg` at Playwright's expected temporary path because the browser CDN download was blocked; this required no repository or package changes.
