# Contributing to ruleloom-ui

Thank you for your interest in contributing!

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md).
Report unacceptable behavior via the contact in [SECURITY.md](SECURITY.md).

---

## Ways to contribute

- **Report a bug** — open a bug report issue
- **Request a feature** — open a feature request issue before writing code so we can align on design
- **Fix a bug or implement a feature** — comment on the issue to claim it, then open a PR
- **Improve documentation** — READMEs, doc comments, code examples

What the catalog contains and how rules run belong to [RuleLoom](https://github.com/STotev/RuleLoom); please file
those there.

---

## Development setup

### Prerequisites

- Node 26 (the version in `.node-version`)
- pnpm (the version in `package.json`; `npm install -g pnpm` picks it up)
- Git

### Build and test

```bash
git clone https://github.com/STotev/ruleloom-ui.git
cd ruleloom-ui
pnpm install
pnpm lint        # pnpm format fixes what it can
pnpm typecheck
pnpm test
pnpm build
pnpm check-package   # after the build: the exports and types of what would be published
```

One package, or one test file:

```bash
pnpm --filter @ruleloom/catalog test
pnpm --filter @ruleloom/catalog exec vitest run test/catalog.test.ts
```

---

## Submitting changes

1. **Open or find an issue** — all non-trivial changes should start with an issue
2. **Fork and create a branch** — `feat/my-feature`, `fix/my-bug`, `docs/update-readme`
3. **Make your changes** — keep them focused; one logical change per PR
4. **Write or update tests** for any behavior change
5. **Export deliberately** — what a package's `src/index.ts` exports is its public API; see _Public API_ in [AGENTS.md](AGENTS.md#public-api)
6. **Open a pull request** targeting `main`, fill in the template, and link the related issue

### Commit messages

We follow [Conventional Commits](https://www.conventionalcommits.org/). PRs are squash-merged, so
the **PR title** becomes the commit on `main` and must be a Conventional Commit — release-please
uses it to pick the next version and write the package's `CHANGELOG.md` entry (don't edit the changelog by
hand). `feat:` and `fix:` appear in the changelog; `docs:`, `test:`, `refactor:`, `ci:`, `chore:`
do not. Use `feat!:` / `fix!:` in the PR title for breaking API changes.

Commits within a PR should follow the same format, but only the PR title reaches the changelog.

### Review process

- A maintainer will review within a reasonable time
- Address feedback by pushing new commits — do not force-push during review
- Approved PRs are squash-merged

---

## Project structure and planned features

See the [README](README.md) for the packages and [engineering boundaries](AGENTS.md#engineering-boundaries)
for their responsibilities. For planned features see the [roadmap](docs/roadmap.md), [planning](docs/development/planning.md)
and [implementation and independent review](docs/development/phase-implementation.md).
Maintainers merge PRs after review. Check that focused filters actually executed the intended tests.

---

## Reporting security issues

**Please do not open public issues for security vulnerabilities.**
See [SECURITY.md](SECURITY.md) for the private disclosure process.
