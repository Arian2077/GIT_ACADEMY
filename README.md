<div align="center">

# GitHub Zero to Pro

### Learn Git. Understand GitHub. Practice with confidence.

An offline-first, bilingual interactive academy that combines structured lessons, a simulated Git terminal, a visual repository workspace, and a GitHub-style collaboration environment.

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

**English · فارسی | Offline-first | Learn by doing**

</div>

---

## Overview

**GitHub Zero to Pro** is an interactive learning application for people who want to understand version control and become comfortable with everyday Git and GitHub workflows.

Instead of presenting commands as a list to memorize, the academy connects explanations with hands-on practice. Learners can study a concept, run commands in a simulated terminal, inspect repository state, work with branches and commits, and practice collaboration concepts in a local GitHub-style workspace.

The application is designed to work locally in a modern browser. Learning progress and practice data are stored on the user's device. The simulator does **not** connect to a real GitHub account or execute the system's Git binary.

> **Project status:** Active development. This repository is an initial public development baseline. The application is usable as a learning prototype, but some advanced simulator operations are still approximations and are being improved.

## Highlights

- **40 structured lessons** across five learning levels, from beginner foundations to a practical capstone.
- **English and Persian interface and lesson content**, including right-to-left layout support.
- **Interactive Git terminal** backed by an in-app Git simulation engine.
- **Visual repository workspace** for exploring files, branches, commits, and working-tree state.
- **GitHub-style workspace** for practicing concepts such as issues, pull requests, reviews, milestones, discussions, project tasks, and releases.
- **Command reference and glossary** for common Git terminology and workflows.
- **Learning progress**, including completed lessons, bookmarks, XP, achievements, and activity history.
- **Local persistence** using IndexedDB with a LocalStorage fallback.
- **Backup and restore** through JSON export and import.
- **Six theme families**, dark/light appearance options, font scaling, reduced motion, and optional interface sounds.
- **Single-file build option** configured through `vite-plugin-singlefile` for convenient local distribution.

## Learning path

The curriculum is organized into five levels:

| Level | Focus |
| --- | --- |
| Beginner | Version-control mental models, repositories, staging, commits, diffs, and the daily Git loop |
| Intermediate | Branches, integration, remotes, collaboration, and repository workflows |
| Advanced | Merge conflicts, history management, and recovery techniques |
| Professional | Automation, repository protection, security, access, and GitHub platform concepts |
| Workflow & Capstone | Building a small project, branching, resolving conflicts, reviewing changes, and preparing a release |

The current curriculum contains 40 lessons: 30 Essential, 8 Recommended, 1 Optional, and 1 Advanced lesson.

## Main learning environments

### 1. Academy

A guided curriculum with lesson explanations, examples, quick knowledge checks, progress tracking, and review tools.

### 2. Git Terminal Simulator

A command-line-style environment for practicing Git commands and observing simulated repository changes. It is an educational simulator, not a shell and not the Git executable.

### 3. Visual Repository

A visual workspace for inspecting and editing simulated project files and understanding how working-tree, staging, branch, and commit states relate.

### 4. GitHub Simulator

A local GitHub-inspired workspace for practicing collaboration concepts, including Issues, Pull Requests, reviews, milestones, discussions, project tasks, and releases. These records exist only inside the application.

### 5. Toolkit

Reference material such as a Git glossary, command cheat sheet, roadmap, revision and recovery guides, scenarios, documentation workshop, and guidance for connecting a real project to GitHub.

## Technology stack

| Technology | Role |
| --- | --- |
| HTML5 | Application document and entry point |
| TypeScript 5.9 | Main application source language |
| React 19 | Component-based user interface |
| CSS / Tailwind CSS 4 | Styling, layout, and theme system |
| Vite 7 | Development server and production build tooling |
| `vite-plugin-singlefile` | Inlining build assets into a single HTML output |
| IndexedDB | Primary local application storage |
| LocalStorage | Local fallback storage |
| Web Audio API | Optional interface and achievement sounds |
| npm | Dependency and script management |

JavaScript is part of the browser runtime and tooling ecosystem; most application logic is authored in TypeScript/TSX. GitHub's language breakdown is calculated from repository files and may classify TSX with TypeScript rather than showing JavaScript as a separate source-language percentage.

## Requirements

- Node.js **20.19+** or **22.12+**
- npm (bundled with Node.js)
- A modern browser with JavaScript enabled

No backend, database server, GitHub token, or GitHub account is required to run the learning application locally.

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/<YOUR-USERNAME>/github-zero-to-pro.git
cd github-zero-to-pro
```

Replace `<YOUR-USERNAME>` with the GitHub account or organization that hosts your fork or clone.

### 2. Install dependencies

```bash
npm ci
```

### 3. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite in your terminal.

### 4. Run a production build

```bash
npm run build
```

The configured single-file build is written to `dist/`. The main output is intended to be a self-contained HTML file. You can preview the production build with:

```bash
npm run preview
```

### 5. Check TypeScript

```bash
npm run typecheck
```

This runs the TypeScript compiler in no-emit mode. It does not replace browser-level testing or behavioral tests.

## Data, privacy, and connectivity

- Learning progress and simulated repository data are stored locally in the browser using IndexedDB, with a LocalStorage fallback.
- The application provides JSON backup export and restore so users can move or preserve their local learning state.
- The Git terminal and GitHub workspace are simulations. They do not run real Git commands, push commits, create GitHub issues, open real pull requests, or modify remote repositories.
- The app does not require a GitHub Personal Access Token or account connection.
- Installing dependencies and using the development tooling may require internet access. The built learning experience is designed for local, offline-first use; browser storage behavior for a `file://` URL can vary, so serving the generated file locally is the more reliable option.

## Known limitations

This is an actively evolving educational simulator, not a replacement for Git or GitHub. In particular:

- Some advanced Git operations are simplified and may not reproduce every edge case of real Git.
- Cherry-pick, revert, rebase, stash restoration, commit amend, and remote synchronization require further semantic and regression testing.
- Simulated push, pull, fetch, Issues, Pull Requests, reviews, and releases do not communicate with GitHub.
- The repository currently has no comprehensive automated unit or integration test suite.
- Browser compatibility, accessibility, and long-session storage behavior need continued validation.

For real-world repositories, always verify important operations with the official Git client and review the resulting changes before sharing them.

## Roadmap

The project is expected to evolve through focused iterations. Current development priorities include:

- Improve the semantic accuracy of advanced Git simulator operations.
- Add automated tests for command behavior and repository state transitions.
- Improve synchronization between the visual editor and simulated repository state.
- Expand scenario-based exercises and practical assessments.
- Strengthen backup validation and introduce storage schema migrations.
- Improve accessibility, responsive behavior, and application documentation.
- Refine the simulated GitHub collaboration workflows.

The roadmap is directional; priorities may change as the project develops.

## Contributing

Contributions, suggestions, bug reports, and documentation improvements are welcome. Before opening a pull request, please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

For bugs and feature ideas, use the repository's GitHub issue templates when available. For security concerns, follow [SECURITY.md](SECURITY.md) instead of publishing sensitive details in a public issue.

## License

This project is licensed under the **Apache License 2.0**. See [LICENSE](LICENSE) for the complete terms.

Apache-2.0 permits commercial use, modification, and redistribution subject to its conditions, including preservation of applicable notices and documentation of changed files. It also includes an express patent license from contributors. The license does not grant rights to project trademarks or third-party assets. Dependencies retain their own licenses.

## Acknowledgments

This project was developed with assistance from AI tools, including ChatGPT by OpenAI, for ideation, planning, drafting, debugging support, and iterative review. AI assistance is acknowledged as a development aid; project direction, integration choices, and release decisions remain the responsibility of the project maintainer.

Thanks to the maintainers of React, TypeScript, Vite, Tailwind CSS, and the open-source ecosystem that makes this project possible.

---

<div align="center">

**GitHub Zero to Pro** · Learn by understanding. Improve by practicing.

</div>
