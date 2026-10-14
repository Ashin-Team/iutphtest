# Premium access-first visual refresh (design branch)

## Product decisions
- Treat the homepage as **one living hero scene**. The wave is animated SVG, not an image, and it does not need arrows/dots for a single item. Consider a carousel only when genuinely distinct featured content exists.
- Course/collection navigation stays an **index of compact tiles**, not large feature banners. One collection is published today; more tiles can be added without changing the home page structure.
- The library remains search-and-download first. One manual and nine reports appear directly under filters, with no extra click to download.
- Each current report has a **local, decorative schematic vector**. They are *not* authentic photographs of laboratory apparatus. A new report without mapped art renders a generic document icon. If real, appropriately licensed experiment photographs are supplied later, replace these with optimised local thumbnails and keep the same compact layout.
- Lab/experiment photography, if introduced for a dedicated detail page in the future, belongs on that detail page rather than expanding each course tile.

## Performance and accessibility guards
- No added packages, image downloads, third-party CDNs, font requests, sliders, or additional animation loops.
- The existing live wave remains capped at 30 FPS desktop / 20 FPS compact and pauses when offscreen, backgrounded, or reduced-motion.
- Thumbnails are small SVG symbols in the existing HTML. No raster images are loaded in the library.
- Original Persian local fonts, RTL layout, keyboard focus logic, API contract, hidden-iframe download flow, and all IUTBox resolution code are retained.
- Collection layout targets 2 columns on narrow mobile, 3 on tablet, 4 on wide desktop; library reports use compact rows to avoid clipped titles.

## Validation
The existing Playwright regression suite covers widths 320–1920, resource filtering, Persian search, download errors, focus, reduced-motion, live wave pausing, and backend behavior. This branch updates narrow layout and color assertions and adds SVG illustration and single-scene checks.

**Important:** Automated build/Playwright and real-browser visual screenshots have not been executed in this editing environment. Before merging:
```sh
npm ci
npm run build
CHROMIUM_PATH=/usr/bin/chromium npm test
```
Then visually review 320px, 375px, 768px, 1440px, reduced-motion, and dark contrast, plus a real IUTBox download on staging. Keep `main` and production unchanged until review.
