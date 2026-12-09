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
- **Dedicated 3D Scientific Visualizations & Defensive Fallback**: In addition to the homepage dipole hero, all 11 courses feature dedicated, lazy-loaded Three.js simulations depicting curriculum-specific physical phenomena: `lab-optics` for wave interference, `lab-physics-1` for ballistic projectile motion, `lab-physics-2` for Faraday–Lenz induction, `lab-physics-3` for linear thermal expansion, `lab-advanced-physics` for wind tunnel flight physics, `lab-solid-state` for powder XRD, `lab-modern-physics` for Thomson's $e/m_e$ experiment, `lab-chemistry` for acid–base burette titration, `lab-nuclear-physics` for NaI(Tl) scintillation gamma spectroscopy & MCA, `modern-physics` for the Twin Paradox in special relativity, and `physics-3` for coupled mass–spring oscillators. Unrecognized course slugs retain a defensive text-only presentation (`getCoursePresentation`). Course visualizations honor `prefers-reduced-motion` by rendering a settled, stationary scene without an animation loop; if WebGL is unavailable or fails to initialize, the page gracefully displays its accessible static SVG diagram fallback. See [`docs/course-pages-architecture.md`](./docs/course-pages-architecture.md) for full architectural specifications.
- **Preserved Kinetic Physics Hero**: The Persian RTL dark visual interface features an interactive Three.js sculptural magnetic-dipole field hero and restrained instrument aesthetic, with full responsive layouts across 320px–1920px viewports.
- **Direct download without IUTBox UI**: Clicking an enabled download button checks availability via `/api/download/:id/check` and dispatches via an unsandboxed hidden `<iframe>` to `/api/download/:id`, which responds with `302 Found` to the exact verified IUTBox WebDAV file URL (`Content-Disposition: attachment`). The user remains on `/library.html` and file bytes travel directly from IUTBox to the browser.
- **Strict Curated Allowlist**: Only explicitly curated, published items in `src/catalog.ts` can be enumerated, checked, or downloaded. Uncurated or held files in the remote share are never auto-published or accessible via API.

## Gitflow-Lite branching & contribution model

This repository follows a lightweight Gitflow model to protect production while supporting parallel development:
- `github` (`https://github.com/Ashin-Team/iutphtest.git`): Authoritative integration remote and destination for Pull Requests.
- `origin` (`https://git.ashinteam.ir/GayMan/iutphtest.git`): Synchronized Gitea mirror. All merges occur on GitHub first; accepted commits are fast-forward mirrored to Gitea. Never merge independently on Gitea.
- `main`: Production release branch. Deployed to live servers; PRs to `main` require full test suite pass and explicit repository owner sign-off.
- `develop`: Integration branch for upcoming releases. Feature branches (`feat/course-<slug>-visual` or `fix/...`) branch from `github/develop` and target `develop` via GitHub PR.
- After GitHub PR merge to `develop`, the exact merge commit SHA is mirrored to Gitea `origin/develop` via fast-forward push.
See [`docs/branching.md`](./docs/branching.md) for complete branching procedures.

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

## Automated tests & CI verification

The repository enforces a **tiered quality gate** balancing fast remote CI with comprehensive local verification:

```sh
# Fast deterministic smoke suite (24 tests across 12 spec files, ~12–20s)
npm run test:smoke

# Verify smoke suite selection invariants
node scripts/verify-smoke-selection.js

# Engineering regression suite without dedicated capture-only file (192 tests across 20 spec files)
npm run test:regression

# Full comprehensive test suite (217 discovered tests across 21 spec files)
npm test

# Visual QA screenshot capture battery (25 balanced capture tests in tests/visual-qa.spec.js)
npm run test:visual

# Run audit invariant validator (30/30 inventory checks)
node docs/audits/iutbox/validate-invariants.mjs

# Optional: live IUTBox WebDAV verification & download smoke test
$env:IUTBOX_SHARE_URL="https://iutbox.iut.ac.ir/index.php/s/4sEf8iFHzTbo23e" # PowerShell
# export IUTBOX_SHARE_URL="https://iutbox.iut.ac.ir/index.php/s/4sEf8iFHzTbo23e" # Bash
npm run verify:iutbox
npx playwright test tests/download.spec.js -g "LIVE IUTBox"
```

### Remote CI vs. Targeted Iteration & Final Release Gate
- **Local Feature Iteration (Targeted Only):** During development and course visual fixes, run `npm run build` and targeted Playwright filters (`npx playwright test tests/<suite>.spec.js --grep "<pattern>"`, `npx playwright test tests/visual-qa.spec.js --grep "<pattern>"`). Broaden to `npm run test:regression` (192 tests across 20 spec files, excluding `tests/visual-qa.spec.js`) only for shared-code changes. Do **NOT** execute `npm test`, `npm run test:full`, or unfiltered `npm run test:visual` for every intermediate edit. Generated screenshots default to the ignored `test-results/screenshots/` directory (overridable via `SCREENSHOT_DIR` for local inspection) and must not be committed to Git (`/docs/screenshots/` is ignored); when `full-verify` is explicitly invoked on GitHub Actions, captures are uploaded as short-retention workflow artifacts (`playwright-visual-qa-screenshots`). Screenshot outputs must be manually reviewed; green automated tests never replace human visual inspection.
- **GitHub PR Fast Gate (`verify.yml`, <120s operational target):** Automatically executes on PRs targeting `develop` or `main` and pushes to `develop`. Runs `npm run build`, `node scripts/verify-smoke-selection.js`, and `npm run test:smoke` (24 critical assertions verifying catalog count, security/URL rejection, WebDAV parser, download iframe, core navigation/RTL, and critical hero math invariants). Neither `develop` nor `main` PRs run the full capture battery automatically in CI.
- **On-Demand Full Verification (`full-verify.yml`) & Final Release Gate:** `full-verify.yml` runs `npm test` **only on demand** via the `run-full-ci` label on PRs to `develop` or `main`, or via manual `workflow_dispatch` (registered in GitHub Actions UI once the workflow is on the default branch `main`). Without `run-full-ci`, `full-verify` is intentionally skipped (skipped ≠ passed). For a final release to `main`, run **one** clean local `npm test` on the exact frozen Git tree (`HEAD^{tree}`), record commit/tree SHA, command, exit code, counts, skips, duration, and log path in the PR body, and reuse that evidence across `feature -> develop -> main` merge commits whenever the Git tree is unchanged. Production releases to `main` always require explicit owner sign-off and manual server deployment.

### Test coverage breakdown (21 spec files):
- `tests/ui.spec.js`: Both pages across 8 viewports (`320px`–`1920px`), RTL, local fonts, 44px touch targets, 1–4 column responsive grid, category filtering, course navigation, and Persian/Arabic search normalization.
- `tests/backend.spec.js`: Environment config validation, WebDAV `207 Multi-Status` parsing, 86-resource data model, full publication of all 86 resources, 4-level deep paths, non-PDF types (.xlsx, .docx, .jpg), traversal protection, `Depth: infinity` to `Depth: 1` fallback, caching, and API security.
- `tests/download.spec.js` & `tests/challenger_stress_download.spec.js`: Hidden-iframe browser download flow, error status code handling, concurrency stress, single in-flight lock, and optional live IUTBox smoke test.
- `tests/hero.spec.js` & `tests/motion.spec.js`: Homepage 3D dipole hero mathematics, pointer bounded displacement, UI motion lifecycle, intersection observer pause/resume, and reduced-motion fallbacks.
- Course-specific visual test suites:
  - `tests/optics.spec.js`: Wave interference, Fraunhofer diffraction, slit aperture geometry invariants.
  - `tests/physics1-projectile.spec.js`: Parabolic trajectory, Pasco launcher, photogate kinematics.
  - `tests/physics2-induction.spec.js` & `tests/physics2-responsive-framing.spec.js`: Faraday–Lenz induction, galvanometer needle deflection, responsive framing.
  - `tests/physics3-expansion.spec.js`: Linear thermal expansion, steam jacket, dial gauge angle.
  - `tests/advanced-physics-flight.spec.js` & `tests/flight-responsive-framing.spec.js`: Wind tunnel aerodynamics, airfoil lift/drag polar models, sector force meter.
  - `tests/solid-state-xrd.spec.js` & `tests/solid-state-xrd-responsive.spec.js`: Bragg's law, silicon XRD reflection rules, NIST peak matching, goniometer kinematics.
  - `tests/modern-physics-thomson.spec.js`: Thomson specific charge ($e/m_e$) analytical model, Helmholtz field, world-space beam buffers centered on bulb axis, fixed frontal camera, responsive mobile overlay.
  - `tests/lab-chemistry-titration.spec.js`: Acid–base burette titration deterministic schedule, real transformed mechanical load-path & open-bore audits, liquid containment, droplet trajectory, responsive mobile overlay & framing.
  - `tests/lab-nuclear-physics-mca.spec.js`: NaI(Tl) + MCA gamma-ray spectroscopy deterministic synthetic Cs-137 ledger, Compton edge & channel mapping, real transformed mechanical load-path & dynode/collector/cable contacts, causal 18.0 s animation timeline, 28-viewport responsive overlay & framing, lifecycle & fallback SVG.
  - `tests/modern-physics-twins.spec.js`: Modern Physics (theory) Twin Paradox special relativity model ($\beta=0.6$, $6\,\text{ly}$, $\gamma=1.25$, $20\,\text{yr}/16\,\text{yr}$), 20-signal causal birthday ledger (4 outbound / 16 inbound), real world-space ship/hull/nozzle/planet clearances, 22-viewport responsive overlay matrix, reduced-motion static reunion pose, and fallback SVG. (Includes 1 `@smoke` test).
  - `tests/physics3-coupled-oscillators.spec.js`: Physics III (theory) coupled mass–spring oscillators analytical SI normal-mode model, equations of motion, energy conservation, real transformed load-path & 6 spring seat contacts, constant circular wire & pitch clearance, negative controls, 22-viewport + landscape responsive overlay matrix, lifecycle & fallback SVG.
- `tests/visual-qa.spec.js`: 25 balanced screenshot capture tests covering Homepage, bare Library, and all 11 courses across desktop/tablet/mobile viewports, key simulation states, reduced motion, and fallback SVGs.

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
- **Build outputs**: `dist/` (client bundle) and `dist-server/` (server bundle). Production static serving reads exclusively from `dist/` (never `docs/` or development-only `.agents/` tooling). As a future optimization, deployment can be switched to an artifact bundle containing only `dist/`, `dist-server/`, `package.json`/`package-lock.json` (runtime dependencies), and service configuration instead of a full repository checkout.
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
