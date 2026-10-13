# کتابخانه فیزیک — Phase 2 (IUTBox Direct Download Integration)

Persian RTL web application for the **آز جدید** physics laboratory collection, with a lightweight Node.js + TypeScript backend that verifies curated resources on IUTBox via WebDAV and triggers direct browser downloads without opening the IUTBox UI or proxying PDF bytes through the server.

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
npm run verify:iutbox # Verify configured IUTBox share and all 10 curated resources
```

- Home: `/` or `/index.html`
- Resource library: `/library.html` (and `/library`)
- Category shortcuts: `/library.html?category=manual` and `?category=report`
- Backend API endpoints:
  - `GET /api/health`
  - `GET /api/resources`
  - `GET /api/download/:id/check`
  - `GET /api/download/:id`

## Architecture & security highlights

- **Preserved Phase 1 UI**: Both pages share `src/main.ts` and `src/style.css`. The curated ten-item catalog lives in `src/catalog.ts` and the single `آز جدید` collection lives in `src/collections.ts`. Uncurated files in IUTBox are never auto-published.
- **Direct download without IUTBox UI**: Clicking an enabled download button checks availability via `/api/download/:id/check` and navigates a hidden `<iframe>` to `/api/download/:id`, which responds with `302 Found` to the exact verified IUTBox WebDAV file URL (`Content-Disposition: attachment`). The user remains on `/library.html` and PDF bytes travel directly from IUTBox to the browser.
- **Environment-driven config**: All share URLs and host settings are read from environment variables / local `.env` (see `.env.example`). No share tokens or production domains are hardcoded in tracked files.

## Automated tests

```sh
npx playwright install chromium
npm test
# Or use an existing local Chromium installation:
CHROMIUM_PATH=/usr/bin/chromium npm test
```

Tests cover:
- `tests/ui.spec.js`: Both pages across 8 viewports (`320px`–`1920px`), RTL, local fonts, 44px touch targets, 1–4 column responsive grid, category filtering, and Persian/Arabic search normalization.
- `tests/backend.spec.js`: Environment config validation, WebDAV `207 Multi-Status` parsing, Persian/Arabic normalization, `فرانک.pdf` vs `فرانک هرتز.pdf` disambiguation, missing/ambiguous/invalid-MIME handling, `Depth: infinity` to `Depth: 1` fallback, caching, and API security.
- `tests/download.spec.js`: Hidden-iframe browser download flow, error banner handling when upstream fails, and an optional live IUTBox smoke test when `IUTBOX_SHARE_URL` is set in the environment.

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

See [`docs/phase2-download-integration.md`](./docs/phase2-download-integration.md) and [`deploy/`](./deploy/) (`iutphtest.service.example`, `physics-library.service.example`, `nginx-physics-library.conf.example`) for full infrastructure details.

