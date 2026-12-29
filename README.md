<p align="center">
  <a href="https://github.com/STotev/RuleLoom"><img src="docs/assets/logo.svg" alt="RuleLoom" width="360"></a>
</p>

<p align="center">
  <b>The forms your users weave their rules in.</b><br>
  Framework-agnostic TypeScript building blocks for rule-authoring UIs on <a href="https://github.com/STotev/RuleLoom">RuleLoom</a>.
</p>

<p align="center">
  <a href="https://github.com/STotev/ruleloom-ui/actions/workflows/ci.yml"><img src="https://github.com/STotev/ruleloom-ui/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/STotev/RuleLoom"><img src="https://img.shields.io/badge/for-RuleLoom-blue" alt="For RuleLoom"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License: MIT"></a>
</p>

---

[RuleLoom](https://github.com/STotev/RuleLoom) is a .NET library for event-driven business rules written as JSON. It
runs the rules and serves the **catalog** they're written in: the events an application raises, their fields, the
operators and the actions. These packages turn that catalog into something a UI can use, so an application's own
users can pick an event, build a condition and fill in an action, seeing labels rather than paths and operator names.

- **No framework required**: the core packages have no dependencies and no DOM; adapters bind them to a framework.
- **RuleLoom's rules, exactly**: names ignore case as they do in .NET, and documents are read as RuleLoom reads them,
  checked against documents RuleLoom wrote.
- **The server stays the validator**: the packages give instant feedback and hand back rule JSON; RuleLoom validates
  it, and your application stores it.

## Packages

| Package                                 | What it does                                               | Status         |
| --------------------------------------- | ---------------------------------------------------------- | -------------- |
| [`@ruleloom/catalog`](packages/catalog) | Reads the catalog; types for rules and validation results  | In development |
| `@ruleloom/forms`                       | Headless form state for a rule, built on the catalog       | Planned        |
| `@ruleloom/angular`                     | Angular adapter for the forms; other frameworks can follow | Planned        |

Nothing is published to npm yet.

## Example

The application maps RuleLoom's authoring endpoints with `app.MapRuleLoom("/rules")`; the UI reads the catalog from
there:

```ts
import { findByName, findEvent, readCatalog } from '@ruleloom/catalog';

const response = await fetch('/rules/catalog?scope=orders');
const catalog = readCatalog(await response.text());

const event = findEvent(catalog, { eventType: 'OrderPlaced', scope: 'orders' });
for (const field of event?.fields ?? []) console.log(field.label ?? field.name, field.type);

const sendEmail = findByName(catalog.actions, 'send-email');
console.log(sendEmail?.parameters?.filter((parameter) => parameter.required));
```

More in the [package's README](packages/catalog).

## RuleLoom

- [Repository](https://github.com/STotev/RuleLoom) and [releases](https://github.com/STotev/RuleLoom/releases)
- [Schemas and contexts](https://github.com/STotev/RuleLoom/blob/main/docs/guides/schemas-and-contexts.md): describing
  events, contexts and actions in a catalog, and the catalog document these packages read
- [JSON rule format](https://github.com/STotev/RuleLoom/blob/main/docs/guides/json-rules.md): the rules the forms
  produce, with paths and scheduling
- [ASP.NET Core sample](https://github.com/STotev/RuleLoom/tree/main/samples/RuleLoom.Samples.AspNetCore): an
  application that serves a catalog to try the packages against

## Status

**Pre-release.** The packages read catalog format version 1, as served by RuleLoom 0.10. The [roadmap](docs/roadmap.md)
has the plan: the catalog package first, then the forms, then the Angular adapter. The [vision](docs/vision.md) has the layers and
the decisions behind them.

## Development

Needs Node 26 and pnpm (the version in `package.json`; `npm install -g pnpm` picks it up).

```sh
pnpm install
pnpm lint        # pnpm format fixes what it can
pnpm typecheck
pnpm test
pnpm build
pnpm check-package   # after the build: the exports and types of what would be published
```

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers the development setup, tests and how
changes are proposed, and [AGENTS.md](AGENTS.md) the boundaries that people and coding agents work within. Please
report security issues as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
