# Security policy

## Report a vulnerability

Do not report a vulnerability in a public issue, pull request or discussion.

Use GitHub private vulnerability reporting:
[open a private report](https://github.com/daniel-kindl/dkstack/security/advisories/new).

## What to include

- The affected file or skill, for example `skills/build-change/SKILL.md`.
- The steps to reproduce the problem.
- The impact: what an attacker or a wrong agent action can do.

Do not put a secret in the report.

## Versions

The latest release is supported. A fix ships as a new release. Run `npx skills update` to get it.
The `v1` branch is frozen and gets no fixes. See [ADR 0002](docs/adr/0002-installable-skills.md).
