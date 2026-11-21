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

### 1. Pre-PR / Feature Local Review (Author / Agent Gate)
- Run `npm ci` where needed.
- `npm run build`: compile TypeScript and Vite production assets.
- `npm test`: execute the FULL Playwright suite (discoverable via `npx playwright test --list`, unchanged semantics).
- `npm run test:visual`: capture visual QA screenshots when touching UI or 3D visuals (`tests/visual-qa.spec.js`).
- Inspect desktop and mobile screenshots manually; green automated tests never replace human visual review.
- Never require or leak live IUTBox credentials or secrets for test runs; use existing mock WebDAV fixtures.
- Verify that all 11 course routes remain accessible, navigation and search function correctly, the catalog count remains 86, and the download contract is intact.
- Accurately report which tests ran and any skips or failures; never claim a test passed without observing actual output.
- Every feature PR must explicitly describe changed files, scope, shared-file impact, test evidence, and visual assessment if relevant.

### 2. GitHub PR targeting develop (Automated Fast Quality Gate)
- Workflow: `.github/workflows/verify.yml` (check name: `verify`).
- Executes: `npm ci`, `npx playwright install --with-deps chromium`, `npm run build`, `node scripts/verify-smoke-selection.js`, `npm run test:smoke`.
- Fast signal (<120s operational target) on critical build, catalog integrity (86 items), security/URL rejection, WebDAV parser, download iframe contract, navigation, RTL, and hero fallback/invariant checks.
- Does NOT execute the full visual QA screenshot battery by default.
- Passing smoke CI indicates basic build and critical checks passed; it does not replace local full validation or owner visual inspection.

### 3. GitHub develop Push (Automated Integration Confirmation)
- Workflow: `.github/workflows/verify.yml` (check name: `verify`).
- Lightweight automated build and smoke confirmation on merged `develop`.

### 4. GitHub Full Verification (Opt-In Label on develop PRs)
- Workflow: `.github/workflows/full-verify.yml` (check name: `full-verify`).
- Trigger on develop PR: Attach the `run-full-ci` label to the PR on GitHub.
  - Automatically executes the complete test suite (`npm test`) on GitHub Actions.
  - Every new commit pushed to a labeled PR (`synchronize`) re-triggers full verification against the latest HEAD.
  - Reopening a labeled PR also re-triggers full verification.
  - Removing or omitting the label skips the full suite, preserving fast routine feedback (~1.5–2 min).
  - *Note on workflow_dispatch*: GitHub Actions manual "Run workflow" UI button registers only when the workflow file exists on the repository's default branch (`main`). Until an authorized release brings `full-verify.yml` to `main`, the `run-full-ci` PR label is the operational opt-in mechanism on develop.
- Strongly recommended before merging changes to shared rendering lifecycle, downloader, backend, CSS, CI config, or complex 3D apparatus.

### 5. Release PR targeting main (Release Gate)
- Workflow: `.github/workflows/full-verify.yml` automatically triggers for PRs targeting `main` without requiring any label.
- Mandatory full test suite (`npm test`) gating the release.
- *Note on branch protection*: An Actions workflow trigger does not by itself enforce merge blocking; repository branch protection or ruleset configuration requiring `full-verify` is necessary for automated blocking.
- Production release requires full suite pass, visual inspection, download review, and explicit owner sign-off.

### 6. Future Course Hero Test Selection Policy
- Every new course hero gets a dedicated scientific/geometry test file (e.g. `tests/<slug>.spec.js`).
- Broad responsive viewport matrices and screenshot captures belong to FULL / Visual QA.
- At most ONE genuinely critical, fast, deterministic smoke assertion may be tagged `@smoke`.
- Never tag all newly introduced hero tests as `@smoke` by default.
- Shared security, catalog, and download contracts remain in mandatory smoke.
- Smoke suite test count must remain stable and discoverable (enforced by `scripts/verify-smoke-selection.js`).

# Validation Before PR / Integration
- Run `npm run build`, `npm run test:smoke`, and `npm test` before requesting review or integration.
- Copyable test commands:
  - `npm run test:smoke` (fast deterministic smoke checks)
  - `npm test` or `npm run test:full` (complete comprehensive suite)
  - `npm run test:visual` (visual-qa screenshot capture battery)
  - `npm run build` (full TypeScript & Vite production build)

# Agent Workflow / Safety
- Always begin by reviewing `AGENTS.md`, `DESIGN.md`, `docs/branching.md`, and relevant source files before beginning work. Use installed workspace skills where applicable.
- Work strictly in the user-assigned feature branch; never create or merge unrelated branches or deploy to production.
- Do not redesign functioning components or add new external dependencies unless strictly necessary and justified.
- Documentation-only PRs: Documentation updates must not introduce unrelated code, CSS, asset, or CI modifications. When explicitly pre-authorized by repository maintainers for docs-only tasks, a documentation PR targeting `develop` may be merged by an agent once all applicable required GitHub verification checks pass; production releases (`main`) and deployment always require explicit owner sign-off.
- When live evidence contradicts earlier instructions, report the contradiction; do not overwrite working functionality to fit stale assumptions.
- Notice: `AGENTS.md` provides enforceable guidelines for agents, but is NOT a substitute for GitHub/Gitea branch protection rules, code reviews, CI checks, or explicit owner approval.
