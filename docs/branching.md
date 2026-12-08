# Gitflow-Lite Branching Model & Contributor Guide

This repository (`Ashin-Team/iutphtest`) uses a lightweight Gitflow model designed to protect production, support parallel development across 11 course visual modules, and keep GitHub and Gitea in exact synchronization.

## Remotes Overview

- `github`: Authoritative integration remote and destination for Pull Requests (`https://github.com/Ashin-Team/iutphtest.git`).
- `origin`: Synchronized Gitea mirror (`https://git.ashinteam.ir/GayMan/iutphtest.git`).

All merges occur on `github` first. Accepted commits are mirrored to `origin`. **Never merge independently on Gitea**, as that creates divergent merge commit SHAs.

---

## Branch Structure

```
production:   main -----------------------------------------> (deployments)
                ^                                   | (hotfixes)
                | (future release PR)               v
integration:  develop <================== [merge PR] =======> (next release)
                \                             ^
                 \                           /
feature:          feat/course-<slug>-visual -
```

- **`main`**: Production branch. Stable, deployed to live infrastructure. Direct pushes and direct feature merges into `main` are strictly forbidden.
- **`develop`**: Integration branch for the upcoming release. All new course visual features and non-urgent improvements merge here first.
- **`feat/course-<slug>-visual`**: Short-lived feature branches for individual course visuals.
- **`hotfix/<issue>`**: Urgent production fixes branched from `main`, verified, merged to `main`, and propagated back into `develop`.

---

## Feature Workflow: Course Visuals

### 1. Start from authoritative `develop`

```bash
git fetch github
git checkout -b feat/course-<slug>-visual github/develop
```

### 2. Work in isolation

- Add course visual logic in `src/courseVisuals/<slug>.ts`.
- Register the scene lazily in `src/coursePresentation.ts`.
- Avoid touching shared layout/render engines (`src/coursePage.ts`, `src/style.css`, `src/hero/**`) unless necessary and justified.

### 3. Keep current with `develop`

```bash
git fetch github
git merge github/develop
```

### 4. Local Development & Targeted Verification

Run the build and only the targeted Playwright tests relevant to your modified course or subsystem:

```bash
# Build TypeScript and Vite bundle once changes settle
npm run build

# Discover exact test titles for targeted feedback
npx playwright test tests/<suite>.spec.js --list

# Run only the affected spec or filtered subset
npx playwright test tests/<suite>.spec.js --grep "<pattern>"

# Run targeted visual QA screenshots when touching UI or 3D visuals (writes to ignored test-results/screenshots/)
npx playwright test tests/visual-qa.spec.js --grep "<course-regex>"

# Run broad engineering regression suite (all non-capture specs) when touching shared code
npm run test:regression
```

**Generated-Artifact Rule:** Local captures, traces, and reports must stay in ignored output directories (`test-results/screenshots/`, `test-results/`, `playwright-report/`, `.local/`). CI visual captures are uploaded as short-retention GitHub Actions artifacts when `full-verify` is invoked. Do **NOT** commit routine QA screenshots or introduce a second tracked screenshot output path (`/docs/screenshots/` is ignored). Only reviewed, intentional assertion baselines or production runtime assets belong in Git.

Do **NOT** run the full suite (`npm test` / `npm run test:full` / unfiltered `npm run test:visual`) routinely on intermediate edits or isolated course integrations; reserve comprehensive full-suite execution (`npm test` locally on the exact frozen release tree, or an explicitly authorized opt-in `full-verify` run on GitHub) for **one final validation pass per frozen release tree** (reusing that evidence across `feature -> develop -> main` merge commits when `HEAD^{tree}` is identical). Inspect visual appearance and responsiveness on desktop and mobile viewports before submitting. Green tests never replace human visual review.

### 5. Open Pull Request to `develop`

Push feature branch to `github`:

```bash
git push github feat/course-<slug>-visual
```

Open a Pull Request on GitHub with base: `develop` (never `main`).

GitHub Actions automatically executes the fast `verify` workflow (<120s operational target on CI, running `build`, `scripts/verify-smoke-selection.js`, and `test:smoke`) on PRs targeting both `develop` and `main`.
For isolated feature integration into `develop`, targeted local tests plus a passing fast `verify` check are sufficient (broaden to `npm run test:regression` for shared-code changes).
The full suite workflow (`.github/workflows/full-verify.yml`) is **opt-in on demand only** via the `run-full-ci` label on PRs to `develop` or `main`, or via manual `workflow_dispatch` (once `full-verify.yml` exists on the default branch `main`). Without `run-full-ci`, `full-verify` is intentionally skipped (and a skipped check must never be reported as a passed full run).

*Documentation-Only Changes*: Documentation PRs also target `develop`. They do not require visual captures or the `run-full-ci` label. When pre-authorized by maintainers, docs PRs may be merged to `develop` once the fast remote `verify` checks pass.

---

## Integration & Mirroring to Gitea

Gitea is a passive Git mirror without GitHub Actions. GitHub Actions is the authoritative CI environment. Never merge independently on Gitea.

Once a PR is reviewed, validated, and merged into `develop` on GitHub:

```bash
# Fetch latest develop from GitHub
git fetch github --prune
git checkout develop
git merge --ff-only github/develop

# Mirror identical SHA to Gitea (origin)
git push origin develop

# Verify both remotes match
git rev-parse github/develop origin/develop
```

Both remotes must report the identical commit SHA.

---

## Urgent Hotfixes

1. Branch from `github/main`: `git checkout -b hotfix/<issue> github/main`.
2. Iterate with targeted tests, then run one comprehensive validation (`npm test`) on the frozen hotfix candidate.
3. Open PR to `main` with explicit owner review and approval.
4. After release to `main`, forward-merge `main` into `develop` and mirror both to `origin`:
   ```bash
   git checkout develop
   git merge main
   git push github develop
   git push origin develop
   ```

---

## Future Release to `main` (Owner Action)

When all upcoming course features are verified on `develop`:
1. Freeze the release tree and run **one** clean local full suite (`npm test`) on that exact frozen tree (or explicitly authorize a remote `full-verify` run via `run-full-ci` / `workflow_dispatch`). Record candidate commit SHA, tree SHA (`HEAD^{tree}`), Node version, command, exit code, passed/failed/skipped counts, duration, and local log path in the PR description. If `develop`'s merge tree is identical (`HEAD^{tree}`) to the already-validated frozen candidate, reuse that evidence without redundant full reruns; any source-tree change invalidates prior evidence.
2. Open PR on GitHub: `develop` -> `main` (do not add `run-full-ci` when valid local full evidence already covers the exact tree).
3. Automatic fast CI (`verify` workflow) executes and must pass; `full-verify` stays intentionally skipped unless explicitly opted in.
4. Perform end-to-end visual inspection and download review.
5. Obtain explicit repository owner sign-off.
6. Merge PR with a merge commit on GitHub.
7. Mirror released `main` to Gitea (`git push origin main`), and align `develop` if needed via fast-forward.
8. Deploy production manually via documented operational procedures (no automatic deployment from GitHub Actions).
