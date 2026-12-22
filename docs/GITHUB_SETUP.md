# GitHub repository setup checklist

Use this checklist when publishing the project for the first time.

## Before creating the repository

- [ ] Review the README and confirm the project description and screenshots are accurate.
- [ ] Confirm that no credentials, personal backups, generated build output, or unrelated files are included.
- [ ] Review third-party assets and dependency licenses before distributing a release.
- [ ] Confirm that the `LICENSE` file is the intended Apache License 2.0 text.

## Create the GitHub repository

1. On GitHub, create a new repository named `github-zero-to-pro`.
2. Choose Public or Private according to your publication plan.
3. Do **not** ask GitHub to add a README, `.gitignore`, or license; these files already exist locally.
4. Add a short description, for example: `An offline-first interactive academy for learning Git and GitHub.`
5. Suggested topics: `git`, `github`, `git-learning`, `react`, `typescript`, `vite`, `tailwindcss`, `education`, `interactive-learning`, `offline-first`.

## Push the existing project

Run these commands from the project root. Replace the remote URL with the one GitHub shows for your repository.

```bash
git init
git add .
git status
git commit -m "chore: prepare initial public release"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/github-zero-to-pro.git
git push -u origin main
```

Review `git status` before committing. If the folder is already a Git repository, do not run `git init` again; inspect the existing remotes and history first.

## Recommended repository settings

- [ ] Set `main` as the default branch.
- [ ] Enable Issues.
- [ ] Enable Discussions if you want a separate place for questions and ideas.
- [ ] Enable Private vulnerability reporting under **Settings → Security** if available.
- [ ] Add a short social preview image after creating a project banner.
- [ ] Add screenshots to the README after capturing them from the real application.
- [ ] Consider branch protection for `main` when you begin accepting external contributions.

## Suggested branch model

For solo development, keep the workflow lightweight:

- `main` — stable, publishable state.
- `develop` — optional integration branch for the next iteration.
- `feature/<name>` — a new capability.
- `fix/<name>` — a bug fix.
- `docs/<name>` — documentation work.

A simple first setup for `develop` is:

```bash
git switch -c develop
git push -u origin develop
```

Create feature branches from `develop` when using it, and merge tested work back into `develop`. Merge `develop` into `main` when you are ready to publish a stable release. If you prefer a simpler solo workflow, create feature branches directly from `main` and merge them back after validation.

## First release checklist

- [ ] Run `npm ci`.
- [ ] Run `npm run typecheck`.
- [ ] Run `npm run build`.
- [ ] Manually smoke-test the built app in a browser.
- [ ] Review known limitations in the README.
- [ ] Create a Git tag only after deciding that the code is ready for that version, for example `v1.0.0`.
- [ ] Publish concise release notes describing what is included and what is not yet supported.
