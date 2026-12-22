# Contributing to GIT_ACADEMY

Thank you for your interest in contributing to GIT_ACADEMY!

## Getting Started

1. Fork the repository.
2. Clone your fork:

   ```bash
   git clone https://github.com/YOUR_USERNAME/GIT_ACADEMY.git
   cd GIT_ACADEMY
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

## Development Workflow

1. Start from the `develop` branch, if it exists and is the project's active integration branch:

   ```bash
   git switch develop
   git pull origin develop
   ```

2. Create a focused branch:

   ```bash
   git switch -c feature/your-feature-name
   ```

3. Make your changes.
4. Run the checks that are available in `package.json`. For example:

   ```bash
   npm run build
   ```

   Run `npm run typecheck` only if the script is defined in the project.

5. Review your changes:

   ```bash
   git status
   git diff
   ```

6. Commit with a clear message and push your branch.
7. Open a Pull Request against the repository's designated integration branch. Use `develop` if the maintainers have configured it; otherwise target the branch specified in the repository contribution instructions.

## Contribution Guidelines

- Keep changes focused and explain their purpose.
- Follow the existing code style and project structure.
- Update documentation when behavior or setup instructions change.
- Add or update tests when appropriate.
- Do not commit passwords, API keys, tokens, or other sensitive information.
- Be respectful and constructive in discussions and code reviews.

## Reporting Bugs

Open a GitHub Issue using the bug report template when available. Include:

- A clear description of the problem.
- Steps to reproduce it.
- Expected and actual behavior.
- Relevant environment details.
- Screenshots or error messages, if useful.

Thank you for helping improve GIT_ACADEMY!
