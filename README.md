# ruleloom-ui

Framework-agnostic building blocks for forms in which an application's users author
[RuleLoom](https://github.com/STotev/RuleLoom) rules. RuleLoom runs the rules in .NET and serves the catalog they're
written in; these packages turn that catalog into something a UI can use.

| Package                                 | What it does                                               | Status         |
| --------------------------------------- | ---------------------------------------------------------- | -------------- |
| [`@ruleloom/catalog`](packages/catalog) | Reads the catalog; types for rules and validation results  | In development |
| `@ruleloom/forms`                       | Headless form state for a rule, built on the catalog       | Planned        |
| `@ruleloom/angular`                     | Angular adapter for the forms; other frameworks can follow | Planned        |

Nothing is published to npm yet.

## Development

Needs Node 26 and pnpm (the version in `package.json`; `npm install -g pnpm` picks it up).

```sh
pnpm install
pnpm lint        # pnpm format fixes what it can
pnpm typecheck
pnpm test
pnpm build
```

Commits follow [Conventional Commits](https://www.conventionalcommits.org); release-please makes the releases from them.
See [CONTRIBUTING.md](CONTRIBUTING.md) for how to propose a change, and [AGENTS.md](AGENTS.md) for the boundaries that people
and coding agents work within.

## License

[MIT](LICENSE)
