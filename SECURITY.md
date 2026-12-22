# Security Policy

## Supported versions

GitHub Zero to Pro is currently maintained as an actively developed project. Security fixes are generally made against the latest version on the default development branch. Older snapshots may not receive fixes.

| Version | Support |
| --- | --- |
| Latest repository version | Best effort |
| Older versions | Not guaranteed |

## Reporting a vulnerability

Please do **not** disclose an unpatched vulnerability, exploit steps, credentials, or sensitive user data in a public GitHub issue, discussion, or pull request.

If GitHub's **Private vulnerability reporting** feature is enabled for this repository, use the repository's **Security → Advisories → Report a vulnerability** flow.

If private vulnerability reporting is not available, contact the maintainer privately using the contact method listed on the maintainer's GitHub profile. If you cannot find a private contact route, open a minimal public issue asking for a private reporting channel; do not include technical details of the suspected vulnerability in that issue.

When reporting, please include, where safe and relevant:

- A concise description of the suspected vulnerability.
- The affected version, commit, browser, and environment.
- Reproducible steps or a proof of concept that does not expose real user data.
- The potential impact and any suggested mitigation.

## What to expect

The maintainer will make a reasonable effort to acknowledge a report, investigate it, and coordinate a fix and disclosure. Because this is a small, independently maintained project, response times are not guaranteed. Please allow time for investigation and coordinated remediation before making details public.

## Security considerations

- Never commit API keys, passwords, access tokens, private keys, or personal data.
- Treat imported JSON backups as untrusted input.
- The application is a local educational simulator; it does not authenticate to GitHub or execute the host system's Git commands.
- Keep Node.js and project dependencies updated, and review dependency advisories before publishing releases.
