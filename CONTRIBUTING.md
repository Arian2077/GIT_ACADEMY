# Contributing to GitHub Zero to Pro

Thank you for considering a contribution. Improvements to the simulator, lessons, translations, accessibility, documentation, and bug fixes are welcome.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

1. Read the [README](README.md) to understand the application's purpose and current limitations.
2. Check existing issues and pull requests to avoid duplicating work.
3. For a substantial change, open an issue first to discuss the proposed approach.
4. Do not include credentials, access tokens, private data, or real user backups in commits or issue attachments.

## Development setup

Requirements: Node.js 20.19+ or 22.12+, and npm.

```bash
git clone https://github.com/<YOUR-USERNAME>/github-zero-to-pro.git
cd github-zero-to-pro
npm ci
npm run dev
```

Use the local URL printed by Vite to open the application.

## Branching

Create a focused branch from the appropriate base branch. Suggested naming:

- `feature/<short-description>` — new functionality
- `fix/<short-description>` — bug fixes
- `docs/<short-description>` — documentation-only changes
- `refactor/<short-description>` — internal restructuring
- `test/<short-description>` — automated tests

The suggested project workflow is to keep `main` releasable and use `develop` as an integration branch when active development requires it. If the repository does not yet have `develop`, follow the target branch stated in the issue or agreed with the maintainer.

## Making changes

- Keep each change focused and reasonably small.
- Preserve the existing React + TypeScript architecture unless a change is agreed in advance.
- Prefer clear, descriptive names and explicit types.
- Keep user-facing text localized in both English and Persian where the relevant localization structure supports it.
- Preserve right-to-left behavior for Persian UI.
- Keep simulator behavior clearly distinguished from real Git/GitHub behavior.
- When changing a Git command, consider normal behavior, invalid input, dirty working trees, conflicts, history relationships, and destructive edge cases.
- Avoid introducing dependencies unless they provide clear value; explain new dependencies in the pull request.
- Do not commit generated output, `node_modules`, local editor settings, credentials, or personal backup files.
- Update documentation when behavior, setup, limitations, or user-facing workflows change.

## Validation

Before submitting a pull request, run:

```bash
npm run typecheck
npm run build
```

Then manually verify the affected flow in a browser. The project does not yet have a comprehensive automated test suite, so describe the manual checks you performed. If your change introduces or fixes simulator behavior, include reproducible command sequences and expected repository state.

## Commit messages

Use concise, descriptive messages. Conventional Commit prefixes are encouraged:

- `feat: add interactive merge scenario`
- `fix: preserve staged changes during amend`
- `docs: clarify local simulator limitations`
- `refactor: split repository workspace components`
- `test: cover branch switching behavior`

A commit should represent one coherent change whenever practical.

## Pull request process

1. Push your branch to your fork or working repository.
2. Open a pull request against the target branch described in the issue or agreed with the maintainer.
3. Explain the problem and why the change is needed.
4. Summarize implementation details and user-visible effects.
5. Link related issues using GitHub keywords where appropriate (for example, `Closes #12`).
6. Include screenshots or a short recording for meaningful UI changes.
7. List the commands and manual checks you ran, plus any known limitations.
8. Respond constructively to review feedback and keep the pull request focused.

The maintainer may request changes, ask for additional validation, or close a pull request that is out of scope or does not meet the project's quality or safety expectations.

## Licensing of contributions

By intentionally submitting a contribution for inclusion in this project, you agree that, unless you explicitly state otherwise, your contribution is submitted under the [Apache License 2.0](LICENSE), consistent with Section 5 of that license. You retain ownership of your contribution. Do not submit code, assets, text, or other materials unless you have the right to contribute them under these terms.

No separate Contributor License Agreement is currently required. If this policy changes, the repository will state the updated requirements clearly.

## Questions

For general questions, use GitHub Discussions if enabled, or open a concise issue. For security-sensitive reports, follow [SECURITY.md](SECURITY.md) and do not post exploit details publicly.
