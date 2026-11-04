# کتابخانه فیزیک — Physics Library (IUT Physics Department)

Persian RTL web application for the **11 educational courses and laboratories** of the Department of Physics at Isfahan University of Technology (IUT), covering the complete audited 86-file library (all 86 resources published) backed by Nextcloud WebDAV (`IUTBox`). Features a lightweight Node.js + TypeScript backend that verifies curated resources via WebDAV and triggers direct browser downloads without opening the IUTBox UI or proxying file bytes through the server.

## Run, build, and verify

Requires Node.js 20.19+ or 22.12+ (Node.js 22 LTS recommended for production).

```sh
npm ci

# Optional: configure local .env for live IUTBox discovery
cp .env.example .env
# Edit .env and set IUTBOX_SHARE_URL

npm run dev          # Vite dev server + same-origin /api middleware
npm run build        # Typecheck + build backend (dist-server/) + build frontend (dist/)
npm start            # Start production server on HOST:PORT (default 127.0.0.1:3001)
npm run verify:iutbox # Verify configured IUTBox share and all 86 published resources
```

- **Home**: `/` or `/index.html` (interactive Three.js sculptural magnetic-dipole field hero, course directory tiles, global metrics)
- **Resource library**: `/library.html` (and `/library`)
- **Course shortcuts**: `/library.html?course=lab-optics`, `?course=modern-physics`, etc.
- **Category shortcuts**: `/library.html?category=manual`, `?category=report`, `?category=lecture`, etc.
- **Backend API endpoints**:
  - `GET /api/health` — Service readiness, configured status, and curated counts
  - `GET /api/resources` — Catalog list of published resources and upstream availability
  - `GET /api/download/:id/check` — Pre-flight availability probe before download
  - `GET /api/download/:id` — HTTP 302 redirect directly to verified WebDAV file URL

## Architecture & security highlights

- **86-File, 11-Course Educational Library**: Organizes resources across 9 laboratories and 2 theoretical courses (`lab-optics`, `lab-physics-1`, `lab-physics-2`, `lab-physics-3`, `lab-advanced-physics`, `lab-solid-state`, `lab-modern-physics`, `lab-chemistry`, `lab-nuclear-physics`, `modern-physics`, `physics-3`).
- **Complete 86-Resource Publication**: All 86 audited catalog resources are published, including the four theoretical modern physics textbooks and solution manuals (Tipler 6th edition and Krane Persian translation) under `modern-physics` (`فیزیک جدید`). Exactly 86 resources are published across 11 courses.
- **Preserved Kinetic Physics Hero**: The Persian RTL dark visual interface features an interactive Three.js sculptural magnetic-dipole field hero and restrained instrument aesthetic, with full responsive layouts across 320px–1920px viewports.
- **Direct download without IUTBox UI**: Clicking an enabled download button checks availability via `/api/download/:id/check` and dispatches via an unsandboxed hidden `<iframe>` to `/api/download/:id`, which responds with `302 Found` to the exact verified IUTBox WebDAV file URL (`Content-Disposition: attachment`). The user remains on `/library.html` and file bytes travel directly from IUTBox to the browser.
- **Strict Curated Allowlist**: Only explicitly curated, published items in `src/catalog.ts` can be enumerated, checked, or downloaded. Uncurated or held files in the remote share are never auto-published or accessible via API.

## Environment variables

Only the following environment variables are actually read and parsed by `src/server/config.ts`:

| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `IUTBOX_SHARE_URL` | **Yes** (for downloads) | *none* | Full public share URL on Nextcloud / IUTBox (e.g. `https://iutbox.iut.ac.ir/index.php/s/YOUR_SHARE_TOKEN`). HTTPS is strictly required in production. Host, origin, and token are parsed directly from this URL. |
| `IUTBOX_CACHE_TTL_SECONDS` | No | `600` | In-memory cache duration for WebDAV PROPFIND responses in seconds (integer between 5 and 86,400). |
| `IUTBOX_REQUEST_TIMEOUT_MS` | No | `8000` | Upstream HTTP timeout for WebDAV and HEAD requests in milliseconds (integer between 500 and 60,000). |
| `NODE_ENV` | No | `production` | Application runtime environment (`production` or `development`). |
| `HOST` | No | `127.0.0.1` | Server bind host. |
| `PORT` | No | `3001` | Server HTTP port (integer between 0 and 65,535). |
| `PUBLIC_SITE_URL` | No | *null* | Public canonical origin of the frontend web application, used for reverse proxy validation. |
| `IUTBOX_DISABLE_DOTENV` | No | *unset* | Set to `1` to bypass loading `.env` files and rely solely on process environment variables. |
| `IUTBOX_ALLOW_INSECURE_TEST_HTTP` | No | *unset* | Set to `1` only during test suites to permit mock HTTP WebDAV upstreams. |

> **Note**: Variables such as `IUTBOX_BASE_URL` or `IUTBOX_SHARE_TOKEN` are **not** read by `src/server/config.ts`. The host, origin, and share token are parsed directly from `IUTBOX_SHARE_URL`.

## Automated tests & verification

```sh
# Run full automated test suite (Playwright)
npm test

# Run audit invariant validator (30/30 inventory checks)
node docs/audits/iutbox/validate-invariants.mjs

# Optional: live IUTBox WebDAV verification & download smoke test
$env:IUTBOX_SHARE_URL="https://iutbox.iut.ac.ir/index.php/s/4sEf8iFHzTbo23e" # PowerShell
# export IUTBOX_SHARE_URL="https://iutbox.iut.ac.ir/index.php/s/4sEf8iFHzTbo23e" # Bash
npm run verify:iutbox
npx playwright test tests/download.spec.js -g "LIVE IUTBox"
```

Tests cover:
- `tests/ui.spec.js`: Both pages across 8 viewports (`320px`–`1920px`), RTL, local fonts, 44px touch targets, 1–4 column responsive grid, category filtering, course pills, and Persian/Arabic search normalization.
- `tests/backend.spec.js`: Environment config validation, WebDAV `207 Multi-Status` parsing, 86-resource data model, full publication of all 86 resources, 4-level deep paths, non-PDF types (.xlsx, .docx, .jpg), traversal protection, `Depth: infinity` to `Depth: 1` fallback, caching, and API security.
- `tests/download.spec.js`: Hidden-iframe browser download flow, error banner handling, and optional live IUTBox smoke test against the live Nextcloud WebDAV share.
- `tests/motion.spec.js`: Three-dimensional magnetic hero and UI motion lifecycle, intersection observer pause/resume, search focus preservation, and reduced-motion fallbacks.

## Production deployment & service management

The deployed production service runs on Ubuntu 24.04 under systemd (`iutphtest.service`) at `127.0.0.1:3001`, behind an Nginx reverse proxy with HTTPS.

### One-command operations (`./manage.sh`)

Use the repository-root management script `./manage.sh` for all service operations without keeping terminal sessions open:

```sh
# Setup & validation (checks Node.js 22, installs dependencies, builds, verifies unit)
./manage.sh setup

# Service control (systemd)
./manage.sh start     # Start iutphtest.service
./manage.sh stop      # Stop iutphtest.service
./manage.sh restart   # Restart iutphtest.service & run local health check
./manage.sh status    # Check systemd status & local /api/health probe
./manage.sh logs      # Tail recent journal logs (journalctl -u iutphtest.service -f)
```

### Operational reference:

- **Service unit**: `iutphtest.service` (managed via `systemctl`)
- **Default production location**: `/root/iutphtest`
- **Build outputs**: `dist/` (client bundle) and `dist-server/` (server bundle)
- **Runtime logs**: Viewable via `./manage.sh logs` or `journalctl -u iutphtest.service -n 50 -f`
- **Reboot auto-start**: Verified by `systemctl is-enabled iutphtest.service` (enabled during `setup`)
- **Upstream IUTBox handling**: If `/api/health` indicates `upstream_unreachable` or degraded state, the service process remains online and delivers cached resources; verify network connectivity or check configured `IUTBOX_SHARE_URL` in `.env`.
- **Safe updates & rollback**:
  To roll back an approved release safely without rewriting Git history:
  ```sh
  git checkout <previous-approved-sha>
  ./manage.sh setup
  ./manage.sh restart
  ```

See [`docs/implementation/iutbox-resource-migration-handoff.md`](./docs/implementation/iutbox-resource-migration-handoff.md) and [`deploy/`](./deploy/) (`iutphtest.service.example`, `physics-library.service.example`, `nginx-physics-library.conf.example`) for full infrastructure details.
