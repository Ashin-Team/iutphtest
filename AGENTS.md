# Repository / Mission
- Ashin-Team/iutphtest: Persian RTL academic physics-resource library for Isfahan University of Technology.
- Preserve premium, restrained dark UI/UX. Always review `DESIGN.md` and `.impeccable/design.json` before making visual or UI adjustments.
- The website hosts exactly 11 courses and a vetted, curated allowlist of 86 resources; never invent, hallucinate, or auto-publish unverified files.

# Git Branch Model (Gitflow Lite)
- `main` is the production branch: NEVER push or merge into it without explicit user approval of a verified release or emergency hotfix.
- `develop` is the next-release integration branch containing all accepted work for the upcoming deployment.
- Every course animation or visual task starts from the latest `github/develop` in a short-lived branch named `feat/course-<slug>-visual`.
- For non-course tasks, create descriptive short-lived `fix/...` or `refactor/...` branches branching from `develop`.
- Pull Requests must target `develop`; never open feature PRs directly against `main`.
- Critical production hotfixes start from `main` and get propagated forward into `develop` after validation and owner approval.
- Remote conventions:
  - `github`: GitHub (`https://github.com/Ashin-Team/iutphtest.git`), authoritative integration and PR destination.
  - `origin`: Gitea (`https://git.ashinteam.ir/GayMan/iutphtest.git`), synchronized mirror.
  - Never reverse or confuse these remotes.
- Integration workflow: perform merge/integration only ONCE in GitHub, then push the identical resulting commit SHA to Gitea (`origin`) via fast-forward push. Gitea is a passive mirror without Actions; GitHub Actions is the authoritative CI environment. Never merge independently on Gitea.
- Prohibited actions: NO force push or history rewriting of shared branches (`main`, `develop`). Never delete branches without explicit user instruction.
- Reference documentation: see `docs/branching.md` for full branching procedures.

# Source Code Ownership / Conflict Prevention
- `src/coursePage.ts`: shared course-page presentation engine; touch minimally.
- `src/coursePresentation.ts`: course descriptions and optional lazy visualLoader registry; make small, course-specific changes only.
- `src/courseVisuals/<slug>.ts`: isolated home for a new course scene; keep all course-specific 3D/animation logic here.
- `src/style.css`: avoid cross-course global style modifications; always keep CSS selectors scoped and namespaced.
- `src/hero/**`: validated homepage dipole hero sculpture; do not redesign.
- `src/courseVisuals/optics.ts`: completed optics pilot scene; do not regress or alter.
- `src/downloadManager.ts`, `src/server/**`: stable IUTBox WebDAV download behavior; no speculative refactoring or new credential handling.
- `src/catalog.ts` and `src/collections.ts`: canonical inventory (86 files) and course metadata (11 courses); do not modify merely to add a scene.
- Avoid parallel editing of shared files by multiple agents. If needed, serialize changes or land a small standalone PR first.
- Use separate Git worktrees for parallel agent executions to avoid dirty state collisions.

# Scientific, Visual, and Accessibility Guardrails
- Visuals must depict meaningful, scientifically defensible physics phenomena. Any schematic or illustrative scaling must be disclosed and never falsely labeled as exact.
- Strictly respect RTL layout and Persian typography; maintain clean, responsive behavior across mobile and desktop viewports.
- Preserve reduced-motion support (`prefers-reduced-motion`), static WebGL fallback, responsive camera framing, and instantaneous access to course resources.
- Do not introduce decorative tag clouds, generic AI-generated filler UI, unrelated 3D models, or speculative descriptions of course materials.

# Tiered Quality Gate & Validation Steps

### 1. Feature Iteration / Local Development (Lean Targeted Validation)
- Run `npm run build` once after implementation finishes (and again only if subsequent code changes invalidate it).
- Run ONLY targeted tests covering affected behavior and changed files (`npx playwright test <file> --grep "<pattern>"`, e.g. `npx playwright test tests/modern-physics-twins.spec.js`), using `--list` to discover exact test titles cleanly.
- Do **NOT** run full `npm test`, `npm run test:full`, unfiltered `npx playwright test`, or unfiltered `npm run test:visual` on every intermediate edit or routine course fix.
- Expand scope only when justified by shared-code changes (shared lifecycle, server, downloader, catalog, navigation, global CSS, or CI); report explicitly why any extra suite was selected. Documentation-only changes do not require browser tests unless executable contracts changed.
- When touching UI or 3D visuals, capture targeted visual evidence (`npx playwright test tests/visual-qa.spec.js --grep "<course-regex>"`) and inspect desktop and mobile screenshots manually; green automated tests never replace visual review.
- **Generated-Artifact & Screenshot Policy:** Local visual QA screenshots, traces, and reports stay in ignored output locations (`test-results/screenshots/`, `test-results/`, `playwright-report/`, `.local/`). CI visual QA evidence is published via short-retention GitHub Actions artifacts (`playwright-visual-qa-screenshots` / `playwright-full-artifacts`). Never commit generated screenshots from routine tasks and never add a secondary tracked screenshot output path (`/docs/screenshots/` is gitignored). Explicit tracked exceptions are permitted only for reviewed, intentional test assertion baselines or production runtime assets (e.g. `public/`).
- Never require or leak live IUTBox credentials or secrets for test runs; use existing mock WebDAV fixtures.
- Accurately report which tests ran and any skips or failures (and state when full suite was intentionally deferred during iteration); never claim a test passed without observing actual output.

### 2. GitHub PR targeting develop or main (Automated Fast Quality Gate)
- Workflow: `.github/workflows/verify.yml` (check name: `verify`).
- Executes automatically on PRs targeting `develop` or `main` and pushes to `develop`: `npm ci`, `npx playwright install --with-deps chromium`, `npm run build`, `node scripts/verify-smoke-selection.js`, `npm run test:smoke`.
- Fast signal (<120s operational target) on critical build, catalog integrity (86 items), security/URL rejection, WebDAV parser, download iframe contract, navigation, RTL, and hero fallback/invariant checks.
- Does NOT execute the full suite or the visual QA screenshot capture battery automatically on either `develop` or `main` PRs.
- Passing smoke CI indicates basic build and critical checks passed; it does not replace targeted visual inspection or final release validation.

### 3. GitHub develop Push (Automated Integration Confirmation)
- Workflow: `.github/workflows/verify.yml` (check name: `verify`).
- Lightweight automated build and smoke confirmation on merged `develop`.

### 4. Final Isolated Integration / Merge Gate to develop
- For ordinary isolated feature PRs targeting `develop`: targeted local tests (`npx playwright test tests/<affected>.spec.js`, plus targeted `visual-qa.spec.js --grep` and manual screenshot inspection when UI/3D changed) + passing fast remote `verify` smoke CI are sufficient; do NOT run redundant full suites by default.
- For shared-impact changes (shared lifecycle, server, downloader, catalog, navigation, global CSS, or CI), run `npm run test:regression` locally to verify all non-capture engineering specs before merging.

### 5. Final Release PR targeting main & On-Demand Full Verification
- Workflow: `.github/workflows/full-verify.yml` (check name: `full-verify`) is **opt-in on demand only** via either:
  - the `run-full-ci` label on PRs targeting `develop` or `main` (`opened`, `synchronize`, `reopened`, `labeled`, `unlabeled`), or
  - manual `workflow_dispatch` (available in GitHub Actions UI once `full-verify.yml` exists on the default branch `main`).
- Without the `run-full-ci` label, `full-verify` is intentionally skipped on both `develop` and `main` PRs (no dependency install, browser launch, or `npm test`). Always distinguish **skipped** and **failed** from **passed** — a skipped opt-in job is never a passed full run.
- Final release gate: obtain **ONE** clean full local `npm test` run on the exact frozen release Git tree (or a separately explicitly authorized remote `full-verify` run). Reuse that verified evidence across `feature -> develop -> main` merge commits whenever the Git tree SHA (`HEAD^{tree}`) is identical; any actual source-tree change or failure invalidates prior evidence and requires revalidation on the new frozen tree.
- Local full-run evidence recorded in the PR body should state: candidate commit SHA, tree SHA (`HEAD^{tree}`), Node.js version, exact command (`npm test`), exit code, passed/failed/skipped counts (with reasons for any expected skips such as credential-free live IUTBox), elapsed duration, and local log/evidence path (never commit raw logs or secrets).
- *Note on branch protection*: An Actions workflow definition does not by itself enforce merge blocking; do not claim a check is enforced by repository branch protection unless verified in live repository rulesets/protection settings.
- Production release to `main` always requires explicit owner sign-off; server deployment remains manual by the owner.

### 6. Future Course Hero Test Selection Policy
- Every new course hero gets a dedicated scientific/geometry test file (e.g. `tests/<slug>.spec.js`).
- Broad responsive viewport matrices and screenshot captures belong to `test:regression` / `test:visual` / `npm test`.
- At most ONE genuinely critical, fast, deterministic smoke assertion may be tagged `@smoke`.
- Never tag all newly introduced hero tests as `@smoke` by default.
- Shared security, catalog, and download contracts remain in mandatory smoke.
- Smoke suite test count must remain stable and discoverable (enforced by `scripts/verify-smoke-selection.js`), and smoke must remain a strict subset of `test:regression`.

# Validation Commands Reference
- Copyable test commands (all existing script semantics preserved):
  - `npm run build` (TypeScript typecheck + server + Vite production build)
  - `npx playwright test tests/<suite>.spec.js --list` (discover exact test titles)
  - `npx playwright test tests/<suite>.spec.js --grep "<pattern>"` (targeted iteration feedback)
  - `npx playwright test tests/visual-qa.spec.js --grep "<pattern>"` (targeted visual captures)
  - `npm run test:smoke` (fast deterministic `@smoke` checks; 24 tests across 12 spec files)
  - `npm run test:regression` (broad engineering regression pass via `playwright.regression.config.js` excluding `tests/visual-qa.spec.js`; 192 tests across 20 spec files)
  - `npm test` or `npm run test:full` (complete comprehensive suite including visual captures — 217 tests across 21 spec files; reserved for one clean local final release pass on a frozen tree or explicit opt-in)
  - `npm run test:visual` (complete `tests/visual-qa.spec.js` capture battery — 25 tests capturing responsive, key-state, reduced-motion, and fallback views; reserved for explicit visual sweeps)

# Agent Workflow / Safety
- Always begin by reviewing `AGENTS.md`, `DESIGN.md`, `docs/branching.md`, and relevant source files before beginning work. Use installed workspace skills where applicable.
- Work strictly in the user-assigned feature branch; never create or merge unrelated branches or deploy to production.
- Do not redesign functioning components or add new external dependencies unless strictly necessary and justified.
- Documentation-only PRs: Documentation updates must not introduce unrelated code, CSS, asset, or CI modifications. When explicitly pre-authorized by repository maintainers for docs-only tasks, a documentation PR targeting `develop` may be merged by an agent once all applicable required GitHub verification checks pass; production releases (`main`) and deployment always require explicit owner sign-off.
- When live evidence contradicts earlier instructions, report the contradiction; do not overwrite working functionality to fit stale assumptions.
- Notice: `AGENTS.md` provides enforceable guidelines for agents, but is NOT a substitute for GitHub/Gitea branch protection rules, code reviews, CI checks, or explicit owner approval.
