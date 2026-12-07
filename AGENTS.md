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
- When touching UI or 3D visuals, capture targeted visual evidence (`npx playwright test tests/visual-qa.spec.js --grep "<course-regex>"`) and inspect desktop and mobile screenshots manually; green automated tests never replace visual review. Avoid unrelated screenshot churn in Git.
- Never require or leak live IUTBox credentials or secrets for test runs; use existing mock WebDAV fixtures.
- Accurately report which tests ran and any skips or failures (and state when full suite was intentionally deferred during iteration); never claim a test passed without observing actual output.

### 2. GitHub PR targeting develop (Automated Fast Quality Gate)
- Workflow: `.github/workflows/verify.yml` (check name: `verify`).
- Executes: `npm ci`, `npx playwright install --with-deps chromium`, `npm run build`, `node scripts/verify-smoke-selection.js`, `npm run test:smoke`.
- Fast signal (<120s operational target) on critical build, catalog integrity (86 items), security/URL rejection, WebDAV parser, download iframe contract, navigation, RTL, and hero fallback/invariant checks.
- Does NOT execute the full visual QA screenshot battery by default.
- Passing smoke CI indicates basic build and critical checks passed; it does not replace targeted visual inspection or final merge gating.

### 3. GitHub develop Push (Automated Integration Confirmation)
- Workflow: `.github/workflows/verify.yml` (check name: `verify`).
- Lightweight automated build and smoke confirmation on merged `develop`.

### 4. Final Integration / Merge Gate to develop
- Once the owner explicitly requests integration and final HEAD is frozen, synchronize latest `develop` per GitFlow and obtain **ONE** comprehensive full-suite validation result for that exact final merge candidate:
  - **Preferred remote full gate (`.github/workflows/full-verify.yml`):** Attach the `run-full-ci` label on the final GitHub PR targeting `develop` (`synchronize` / `reopened` re-triggers automatically; *note: GitHub UI `workflow_dispatch` registers only when `full-verify.yml` exists on `main`, so `run-full-ci` is the opt-in trigger on `develop`*). Do **NOT** attach `run-full-ci` routinely during ordinary intermediate iterations.
  - Or run a single clean local `npm test` on the exact final frozen candidate if accepted for that PR. Avoid running both redundantly on the same unchanged commit.
  - Any subsequent commit, base merge altering the candidate, or failure invalidates prior full-suite evidence (fix via targeted tests, then revalidate the new candidate once).

### 5. Release PR targeting main (Release Gate)
- Workflow: `.github/workflows/full-verify.yml` automatically triggers for PRs targeting `main` without requiring any label.
- Mandatory full test suite (`npm test`) gating the release.
- *Note on branch protection*: An Actions workflow trigger does not by itself enforce merge blocking; repository branch protection or ruleset configuration requiring `full-verify` is necessary for automated blocking.
- Production release requires full suite pass on the exact release candidate, visual inspection, download review, and explicit owner sign-off.

### 6. Future Course Hero Test Selection Policy
- Every new course hero gets a dedicated scientific/geometry test file (e.g. `tests/<slug>.spec.js`).
- Broad responsive viewport matrices and screenshot captures belong to FULL / Visual QA.
- At most ONE genuinely critical, fast, deterministic smoke assertion may be tagged `@smoke`.
- Never tag all newly introduced hero tests as `@smoke` by default.
- Shared security, catalog, and download contracts remain in mandatory smoke.
- Smoke suite test count must remain stable and discoverable (enforced by `scripts/verify-smoke-selection.js`).

# Validation Commands Reference
- Copyable test commands (all existing script semantics preserved):
  - `npm run build` (TypeScript typecheck + server + Vite production build)
  - `npx playwright test tests/<suite>.spec.js --list` (discover exact test titles)
  - `npx playwright test tests/<suite>.spec.js --grep "<pattern>"` (targeted iteration feedback)
  - `npx playwright test tests/visual-qa.spec.js --grep "<pattern>"` (targeted visual captures)
  - `npm run test:smoke` (fast deterministic `@smoke` checks; do not run on every intermediate edit)
  - `npm test` or `npm run test:full` (complete comprehensive suite — reserved for final merge candidates, releases to `main`, or explicit requests)
  - `npm run test:visual` (complete visual-qa capture battery — reserved for full visual sweeps)

# Agent Workflow / Safety
- Always begin by reviewing `AGENTS.md`, `DESIGN.md`, `docs/branching.md`, and relevant source files before beginning work. Use installed workspace skills where applicable.
- Work strictly in the user-assigned feature branch; never create or merge unrelated branches or deploy to production.
- Do not redesign functioning components or add new external dependencies unless strictly necessary and justified.
- Documentation-only PRs: Documentation updates must not introduce unrelated code, CSS, asset, or CI modifications. When explicitly pre-authorized by repository maintainers for docs-only tasks, a documentation PR targeting `develop` may be merged by an agent once all applicable required GitHub verification checks pass; production releases (`main`) and deployment always require explicit owner sign-off.
- When live evidence contradicts earlier instructions, report the contradiction; do not overwrite working functionality to fit stale assumptions.
- Notice: `AGENTS.md` provides enforceable guidelines for agents, but is NOT a substitute for GitHub/Gitea branch protection rules, code reviews, CI checks, or explicit owner approval.
