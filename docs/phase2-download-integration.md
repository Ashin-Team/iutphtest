# Phase 2 Milestone Report — IUTBox Direct Download Integration & Server Deployment

> [!NOTE]
> **Historical Document Note:** This report documents the Phase 2 milestone when the backend service was first integrated with an initial 10-resource dataset for the single Modern Physics Laboratory (`آز جدید`). The system has since expanded to 11 courses and 86 published resources with six 3D scientific visualizations. This document is preserved for historical protocol and integration record; see [`README.md`](../README.md) and [`docs/course-pages-architecture.md`](./course-pages-architecture.md) for current implementation.

## 1. Executive Summary

This milestone adds a lightweight Node.js (TypeScript/ESM) backend to the existing Persian RTL Physics Library (`آز جدید`) so verified PDF resources can be downloaded directly from the configured IUTBox Nextcloud public share without:
- redesigning or altering the approved two-page Persian UI,
- navigating the user's top-level browser tab to IUTBox or opening Nextcloud's web UI, or
- proxying/streaming PDF file bytes through the application VPS or Nginx.

## 2. Empirical Verification of the IUTBox Share

Anonymous read-only HTTP and WebDAV (`PROPFIND`, `HEAD`, and `Range: bytes=0-31` `GET`) checks were executed against the configured Nextcloud public share endpoint (`https://iutbox.iut.ac.ir/public.php/dav/files/{SHARE_TOKEN}/`).

### 2.1 Folder Structure & Exact Unicode Findings

| Folder Role | Decoded Folder Name | UTF-8 Hex Bytes | Sanitized WebDAV `href` Template |
| :--- | :--- | :--- | :--- |
| Root Share | `آز جدید` | `d8 a2 d8 b2 20 d8 ac d8 af db 8c d8 af` | `/public.php/dav/files/{SHARE_TOKEN}/` |
| Laboratory Manual | `دستور کار` *(note space `0x20`)* | `d8 af d8 b3 d8 aa d9 88 d8 b1 20 da a9 d8 a7 d8 b1` | `/public.php/dav/files/{SHARE_TOKEN}/%d8%af%d8%b3%d8%aa%d9%88%d8%b1%20%da%a9%d8%a7%d8%b1/` |
| Laboratory Reports | `گزارشکار` *(no space)* | `da af d8 b2 d8 a7 d8 b1 d8 b4 da a9 d8 a7 d8 b1` | `/public.php/dav/files/{SHARE_TOKEN}/%da%af%d8%b2%d8%a7%d8%b1%d8%b4%da%a9%d8%a7%d8%b1/` |

- **Key empirical finding**: The manual folder on the share is named `دستور کار` (with a space `U+0020` between `دستور` and `کار`), while the reports folder is named `گزارشکار` (without a space). The backend folder matcher normalizes spacing/ZWNJ for folder identification while preserving the exact server-supplied URI-encoded `<d:href>` byte-for-byte for all requests and redirects.
- **PROPFIND support**: Both `Depth: infinity` and `Depth: 1` return `207 Multi-Status` on the target Nextcloud instance. The backend uses `Depth: infinity` and automatically falls back to controlled `Depth: 1` traversal of the root and immediate folders if `Depth: infinity` is rejected (`400`/`403`/`405`/`501`) or returns shallow folder entries.

### 2.2 Mapped Curated Resources (All 10 Verified)

Only the 10 curated catalog resources in `src/catalog.ts` are surfaced. Unrelated files are never auto-published.

| Catalog ID | UI Display Title | Verified Source Filename in IUTBox | Size (Bytes) | MIME Type | Status |
| :--- | :--- | :--- | ---: | :--- | :--- |
| `manual` | دستور کار فیزیک جدید | `دستور کار آزمایشگاه فیزیک جدید.pdf` | `3,528,844` | `application/pdf` | Verified (`available`) |
| `report-1` | آزمایش میلیکان | `میلیکان.pdf` | `1,306,896` | `application/pdf` | Verified (`available`) |
| `report-2` | آزمایش فوتوالکتریک | `فوتوالکتریک.pdf` | `881,447` | `application/pdf` | Verified (`available`) |
| `report-3` | آزمایش فرانک–هرتز | `فرانک هرتز.pdf` | `109,936` | `application/pdf` | Verified (`available`) |
| `report-4` | فرانک | `فرانک.pdf` | `109,936` | `application/pdf` | Verified (`available`) |
| `report-5` | آزمایش زیمن | `زیمن.pdf` | `151,956` | `application/pdf` | Verified (`available`) |
| `report-6` | آزمایش جسم سیاه | `جسم سیاه.pdf` | `1,045,193` | `application/pdf` | Verified (`available`) |
| `report-7` | آزمایش تامسون | `تامسون.pdf` | `975,910` | `application/pdf` | Verified (`available`) |
| `report-8` | آزمایش نسبت بار به جرم الکترون | `آز نسبت بار به جرم الکترون1.pdf` | `858,243` | `application/pdf` | Verified (`available`) |
| `report-9` | آزمایش بالمر | `آز بالمر1.pdf` | `1,121,824` | `application/pdf` | Verified (`available`) |

### 2.3 Direct File Response Headers & PDF Magic Bytes

Anonymous `HEAD` and `Range: bytes=0-31` `GET` requests (without cookies) were verified against `فرانک.pdf` (`report-4`) and `دستور کار آزمایشگاه فیزیک جدید.pdf` (`manual`):
- `HTTP/1.1 200 OK` (on `HEAD`) and `HTTP/1.1 206 Partial Content` (on `Range: bytes=0-31`)
- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename*=UTF-8''...; filename="..."`
- `X-Frame-Options: SAMEORIGIN`
- `Content-Security-Policy: default-src 'none';`
- First bytes confirmed valid PDF header: `%PDF-1.5` (`25 50 44 46 2d 31 2e 35`).

## 3. Backend & Download Flow Architecture

### 3.1 Why Native Node.js HTTP (`node:http`)?

The backend is implemented in strict TypeScript using Node.js 22 LTS built-in primitives (`node:http`, `node:fs/promises`, `node:path`, `fetch`, `AbortSignal.timeout`). This avoids third-party framework bloat, keeps runtime dependencies at zero beyond the existing font packages, and allows the exact same API handler to run inside Vite's dev server (`vite.config.js`) and as a single standalone production server (`dist-server/server/index.js`) serving both the compiled Vite frontend (`dist/`) and `/api/*`.

### 3.2 Same-Origin API Endpoints

- `GET /api/health` — Returns service health, configuration state, upstream reachability, cache age, and available resource count (never leaks tokens or URLs).
- `GET /api/resources` — Returns availability status (`available`, `missing`, `ambiguous`, `invalid_mime`, `unconfigured`, `upstream_error`), size, and safe Persian status message for each of the 10 curated catalog IDs.
- `GET /api/download/:id/check` — Verifies that `:id` is one of the 10 curated resources, refreshes metadata if cache TTL expired, and performs a lightweight `HEAD` verification against the resolved WebDAV file URL.
- `GET /api/download/:id` — Re-verifies the resource and responds with `302 Found` (`Location: https://iutbox.iut.ac.ir/public.php/dav/files/{SHARE_TOKEN}/...`) with `Cache-Control: no-store` and `Referrer-Policy: no-referrer`. Never streams or buffers PDF bytes. If an error occurs when called from the hidden iframe, returns a tiny same-origin HTML response that posts a `postMessage` error event to `window.parent` instead of redirecting to a remote error page.

### 3.3 Hidden-Iframe Download Flow & Browser Behavior

1. Clicking an enabled `دانلود` button calls `GET /api/download/:id/check` via same-origin `fetch()` while displaying a concise loading state (`بررسی...` and status banner).
2. If unavailable or if upstream fails, a discreet Persian alert banner (`#download-feedback[data-tone="error"]`) is shown on `/library.html` with zero navigation.
3. If verified, the frontend creates or reuses a single hidden `<iframe>` (`#download-frame`, `display: none`, no `sandbox` restriction) and sets its `src` to `/api/download/:id?iframe=1&ts=...`.
4. The backend responds with `302 Found` to the exact IUTBox WebDAV file URL. Because IUTBox serves the file with `Content-Disposition: attachment`, the browser intercepts the response as a file download before document commit, leaving `/library.html` unchanged and opening no visible IUTBox tab.

### 3.4 Technical Honesty & Known Browser/Mobile Limitations

- **Chromium verified empirically**: Tested with Playwright Chromium against both a controlled mock server (with identical `Content-Disposition: attachment`, `X-Frame-Options: SAMEORIGIN`, and `Content-Security-Policy: default-src 'none'` headers) and the live IUTBox share (`فرانک.pdf`). In both cases, Chromium fires a native download event, keeps `page.url()` on `/library.html`, and keeps `context.pages().length === 1`.
- **Download manager attribution**: Because PDF bytes are transferred directly from IUTBox to the browser (as required to avoid VPS bandwidth proxying), the browser's native download manager lists `iutbox.iut.ac.ir` as the file source URL. However, the IUTBox webpage/share UI never opens.
- **Mobile & non-Chromium browser caveats**:
  - Some mobile browsers (notably iOS Safari / WebKit in certain versions or in-app webviews) have historical quirks with cross-origin redirects inside hidden `<iframe>` elements or when `X-Frame-Options: SAMEORIGIN` accompanies `Content-Disposition: attachment`.
  - If a strict mobile WebKit/Firefox configuration blocks a cross-origin `302` download inside a hidden iframe due to IUTBox's `X-Frame-Options: SAMEORIGIN` header, the failure remains hidden inside the `0x0` iframe and does not navigate the top-level page away from `/library.html`.

## 4. Production Deployment Guide (Ubuntu + Nginx + ArvanCloud)

### 4.1 Prerequisites (Node.js 22 LTS)

```bash
node --version   # Verify v22.12+ (recommended: Node.js 22 LTS)
npm --version
```

If Node.js 22 LTS is not yet installed on Ubuntu:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### 4.2 Clone / Pull, Install, Configure `.env`, and Build

```bash
cd /opt/physics-library
git pull origin main
npm ci

# Create local .env from template (NEVER commit .env)
cp -n .env.example .env
chmod 600 .env
nano .env
```

Set the following values in `/opt/physics-library/.env` **on the server only**:

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=3001
IUTBOX_SHARE_URL=https://iutbox.iut.ac.ir/index.php/s/YOUR_REAL_SHARE_TOKEN
IUTBOX_CACHE_TTL_SECONDS=600
IUTBOX_REQUEST_TIMEOUT_MS=8000
PUBLIC_SITE_URL=https://YOUR_PUBLIC_HOSTNAME
```

Build the frontend and backend and run the IUTBox verification check:

```bash
npm run build
npm run verify:iutbox
```

### 4.3 Systemd Service Setup

Copy the template [`deploy/physics-library.service.example`](../deploy/physics-library.service.example) and adjust `WorkingDirectory` and `User` if needed:

```bash
sudo cp deploy/physics-library.service.example /etc/systemd/system/physics-library.service
sudo nano /etc/systemd/system/physics-library.service
sudo systemctl daemon-reload
sudo systemctl enable --now physics-library
sudo systemctl status physics-library
journalctl -u physics-library -n 50 --no-pager
```

### 4.4 Post-Start Health & Resource Availability Checks

```bash
curl -s http://127.0.0.1:3001/api/health
curl -s http://127.0.0.1:3001/api/resources
curl -s http://127.0.0.1:3001/api/download/report-4/check
curl -I http://127.0.0.1:3001/api/download/report-4
```

### 4.5 Nginx Reverse Proxy & ArvanCloud CDN / TLS Notes

1. **Architecture**: `Browser -> ArvanCloud CDN (HTTPS) -> Ubuntu Nginx (443) -> 127.0.0.1:3001 (Node.js)`.
2. **Nginx configuration**: Copy [`deploy/nginx-physics-library.conf.example`](../deploy/nginx-physics-library.conf.example) to `/etc/nginx/sites-available/physics-library`, replace `YOUR_PUBLIC_HOSTNAME` and the TLS certificate paths, test with `sudo nginx -t`, and reload Nginx (`sudo systemctl reload nginx`).
3. **Zero PDF proxying through Nginx**: `proxy_redirect off;` and `proxy_buffering off;` ensure `/api/download/:id` returns only a tiny `302 Found` header through Nginx; the browser fetches the PDF directly from `iutbox.iut.ac.ir`.
4. **Origin TLS Certificate under ArvanCloud**:
   - Standard Certbot `HTTP-01` validation often fails when ArvanCloud proxy ("cloud icon") is active or when international Let's Encrypt validation servers face network restrictions reaching the origin.
   - Recommended options:
     1. Issue an **ArvanCloud Origin Certificate** in the ArvanCloud panel and configure Nginx to use that certificate/key pair with ArvanCloud's Origin HTTPS mode set to Full/Strict, **or**
     2. Use ACME **DNS-01** validation (`acme.sh` or Certbot DNS plugin), **or** temporarily pause CDN proxying only if `HTTP-01` reachability is confirmed.
   - No TLS certificates or Nginx changes were issued automatically by this repository.

## 5. Automated Test Summary

- `npm run build`: TypeScript strict typecheck (`tsc --noEmit`), backend compilation (`tsc -p tsconfig.server.json`), and Vite production bundle (`vite build`) — **PASSED**.
- `tests/ui.spec.js`: All 18 existing RTL, responsive layout (320px–1920px), font, collection grid, category filter, and Persian search tests — **PASSED**.
- `tests/backend.spec.js`: Config validation, Multi-Status `207` XML parsing, `دستور کار`/`گزارشکار` matching, `فرانک.pdf` vs `فرانک هرتز.pdf` disambiguation, missing/ambiguous/wrong-MIME handling, SSRF/href validation, `Depth: infinity` to `Depth: 1` fallback, caching, and API routes — **PASSED**.
- `tests/download.spec.js`: Playwright Chromium hidden-iframe download flow (mocked and live IUTBox smoke test on `فرانک.pdf`), repeated click cleanup, and upstream error resilience — **PASSED**.
