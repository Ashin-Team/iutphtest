# کتابخانه فیزیک — Phase 1

Persian RTL static frontend for the single **آز جدید** collection. Built with Vite, TypeScript and plain CSS; no backend or external runtime services.

## Run and build

Requires Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

- Home: `/index.html`
- Resource library: `/library.html`
- Category shortcuts: `/library.html?category=manual` and `?category=report`

Both pages share `src/main.ts` and the responsive tokens/styles in `src/style.css`. The exact ten-item catalog, original report filenames and nullable download fields live in `src/catalog.ts`. The typed collection directory in `src/collections.ts` links the one real collection to catalog resource IDs; tile totals are derived from those resources. Search normalizes Persian/Arabic letter variants. Fonts are locally bundled from the OFL-licensed `@fontsource/estedad` and `@fontsource/vazirmatn` packages; icons are inline SVG.

## Design references

Reviewed all four supplied Stitch HTML exports, screenshots and `DESIGN.md`: `_1`/`_3` inspired the desktop/mobile home composition and wave artwork; `_2`/`_4` inspired the compact library list and mobile controls. `public/wave.svg` adapts the original vector artwork, retaining cyan/violet interference while removing invented measured values. Unsupported institutional claims and promotional cards were removed.

## Browser checks

```sh
npx playwright install chromium
npm test
# Or use an existing local Chromium installation:
CHROMIUM_PATH=/usr/bin/chromium npm test
```

Tests cover both pages at 320, 360, 375, 390, 768, 1024, 1440 and 1920px; RTL, font loading, no horizontal overflow, 44px targets, exact filenames, navigation, category shortcuts, Persian search, empty state and safe unavailable downloads. Temporary test fixtures verify the 1/2/3/4-column collection-grid breakpoints without adding placeholder collections to the app. Requests are checked for external destinations and browser errors. Screenshots are regenerated under ignored `test-results/`. Reviewed snapshots are in `docs/screenshots/`.

Validation in the cloud environment: production build/typecheck and all 18 Chromium tests passed. Desktop, mobile, tablet, large-desktop and no-results screenshots were visually inspected. Visual approval by the user is still pending; other browsers and assistive technologies have not been manually tested.

## Intentionally deferred

**Real download URLs, IUTBox integration, backend, admin panel and synchronization.** Every `downloadUrl` is `null`. Download buttons are native disabled controls labeled “به‌زودی”; they perform no transfer or fake success action. The manual has no invented filename, extension or size.
