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
- Integration workflow: perform merge/integration only ONCE in GitHub, then push the identical resulting commit SHA to Gitea (`origin`). Never merge the same PR independently twice on both platforms.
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

# Validation Before PR / Integration
- Run `npm ci` where needed, `npm run build`, and `npm test` before requesting review or integration.
- Use existing local/mock WebDAV fixtures for testing; never require or leak live IUTBox credentials or secrets for test runs.
- Visually inspect both desktop and mobile viewports when adding or adjusting UI or Three.js visual components.
- Verify that all 11 course routes remain accessible, navigation and search function correctly, the catalog count remains 86, and the download contract is intact.
- Accurately report which tests ran and any skips or failures; never claim a test passed without observing the actual output.
- Every feature PR must explicitly describe changed files, scope, shared-file impact, test evidence, and visual assessment if relevant.

# Agent Workflow / Safety
- Always begin by reviewing `AGENTS.md`, `DESIGN.md`, `docs/branching.md`, and relevant source files before beginning work. Use installed workspace skills where applicable.
- Work strictly in the user-assigned feature branch; never create or merge unrelated branches or deploy to production.
- Do not redesign functioning components or add new external dependencies unless strictly necessary and justified.
- When live evidence contradicts earlier instructions, report the contradiction; do not overwrite working functionality to fit stale assumptions.
- Notice: `AGENTS.md` provides enforceable guidelines for agents, but is NOT a substitute for GitHub/Gitea branch protection rules, code reviews, CI checks, or explicit owner approval.
