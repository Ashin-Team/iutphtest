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

# Run targeted visual QA screenshots when touching UI or 3D visuals
npx playwright test tests/visual-qa.spec.js --grep "<course-regex>"
```

Do **NOT** run the full suite (`npm test` / `npm run test:full` / unfiltered `npm run test:visual`) routinely on intermediate edits or isolated course fixes; reserve comprehensive full-suite execution (`npm test` locally or `run-full-ci` on GitHub) for **one final validation pass on the frozen merge candidate** when preparing to integrate into `develop` (and mandatory full-verify for release PRs to `main`). Inspect visual appearance and responsiveness on desktop and mobile viewports before submitting. Green tests never replace human visual review.

### 5. Open Pull Request to `develop`

Push feature branch to `github`:

```bash
git push github feat/course-<slug>-visual
```

Open a Pull Request on GitHub with base: `develop` (never `main`).

GitHub Actions automatically executes the fast `verify` workflow (<120s operational target on CI, running `build`, `scripts/verify-smoke-selection.js`, and `test:smoke`).
Once implementation settles and the merge candidate is ready for final integration review, obtain ONE comprehensive full-suite run (`run-full-ci` label on the GitHub PR to execute `full-verify`, or a single local `npm test` if accepted for that exact frozen HEAD). Do not duplicate both on the same unchanged commit.
*Note on manual dispatch*: The manual "Run workflow" UI button (`workflow_dispatch`) registers only when a workflow file exists on the repository's default branch (`main`). Label-based triggering (`run-full-ci`) is the operational opt-in mechanism on `develop`.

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
1. Open PR on GitHub: `develop` -> `main`.
2. Automated full CI suite (`full-verify` workflow running the complete test suite) executes and must pass completely.
3. Perform end-to-end user checks, visual inspection, and download validation.
4. Obtain explicit repository owner sign-off.
5. Merge PR with merge commit on GitHub.
6. Mirror released `main` to Gitea (`git push origin main`).
7. Deploy production via documented operational procedures.
