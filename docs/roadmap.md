# ruleloom-ui roadmap

**Last reviewed**: 2026-12-28

The single overview of what has been built, what is next, and what is planned but not yet scheduled. Details live in
GitHub issues and, once there are any, in `specs/`; this page links to them rather than repeating them. What the
packages are for, how they're layered and why is in [`vision.md`](vision.md).

## How work is planned

**PRD → deliverable issues → spec → implementation** (see [`AGENTS.md`](../AGENTS.md#planning-flow)). Work is referred
to by issue number once it has one. The repository setup and the first catalog work below were done before that flow
was in place, directly on `main`.

## Releases

Nothing is released or published to npm yet. **All packages share one version** and are released together, as Angular's
are: one release PR, one tag (`v0.1.0`), one changelog. A package that joins later starts at the version the others
have. Each release states the catalog format version it reads.

## ✅ Done

- **Repository**: pnpm workspace, strict TypeScript, Biome, Vitest, CI, release-please, the agent workflow, Dependabot,
  the PR title check and the package check (`pnpm check-package`).
- **Publishing**: the `@ruleloom` organisation on npm, the `npm` environment on GitHub with a required reviewer, and a
  publish job in the release workflow that uses npm trusted publishing.
- **`@ruleloom/catalog`, types and model**: the wire types (`CatalogDocument`, `RuleDefinition`,
  `RuleValidationResponse`), `readCatalog` for format version 1, and `findEvent`, `findByName` and `findField`, which
  match names as RuleLoom does. It follows RuleLoom 0.10.0, including deprecation and incompatible changes.
- **Fixtures**: catalog documents and validate responses from RuleLoom's ASP.NET Core sample, and documents made for
  this package with what RuleLoom's own reader makes of them ([how they were made](../packages/catalog/test/fixtures/README.md)).

## 🎯 Milestones

Each milestone adds a package. The packages build on each other, so they come in this order.

| Milestone               | Contents                                                                                                                                                                                                                                                                                                               | Notes                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **0.1: catalog** (next) | **Paths**: parse, format, resolve ignoring case, list the paths an event's rules can read. **Client** with an injectable `fetch`: `getCatalog(scope)`, `validate(rule)`. A **table for the nine built-in operators**, until RuleLoom describes operands                                                                | One PR is left. Then the first publish, by hand (below)                                      |
| **0.2: forms**          | An immutable **rule draft** with edit operations (add a condition, set an operand, add an action, set a schedule). **Descriptors** for each node: the paths, operators and value editor to offer. **Action parameter forms** from the parameter schema. **Server errors** attached to nodes by their path. A **store** | About three PRs: draft and operations; descriptors and parameter forms; errors and the store |
| **0.3: angular**        | A service exposing the store as **signals**, and an unstyled **demo** against RuleLoom's ASP.NET Core sample                                                                                                                                                                                                           | About two PRs. Proves the forms need no framework; React and others can follow               |
| **1.0**                 | With RuleLoom 1.0, once catalog format version 1 is promised stable                                                                                                                                                                                                                                                    |                                                                                              |

### Next: 0.1

- Paths and the client, as above.
- A note for the client: RuleLoom returns the validate response with the host's HTTP JSON options, so a custom naming
  policy may change its property names. Read in RuleLoom's code, not tested.
- **Before the first publish**: publish `@ruleloom/catalog` once by hand, then set its trusted publisher on npmjs.com
  (owner `STotev`, repository `ruleloom-ui`, workflow `release-please.yml`, environment `npm`). After that, merging a
  release PR publishes, once approved.

## In RuleLoom

What these packages need from RuleLoom is tracked in [RuleLoom #208](https://github.com/STotev/RuleLoom/issues/208).
All of it is additive at format version 1, and none of it blocks 0.1.

| Outcome                                                           | What changes here when it lands                                  | Wanted by |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- | --------- |
| A: RuleLoom's roadmap and vision name `ruleloom-ui`               | Nothing                                                          | Any time  |
| B: operators describe their operands (kind, accepted field types) | The built-in operator table goes; custom operators work in forms | 0.3       |
| C: validation errors carry a stable `code`                        | Forms can translate errors and react to one kind                 | 0.3       |
| D: fixtures generated or checked by RuleLoom's tests              | They replace the fixtures here, whose generator wasn't kept      | 1.0       |

## 📋 Backlog — not yet scheduled

- **Adapters for other frameworks** (React, Vue, Svelte): the store's `subscribe` / `getSnapshot` is what they bind to.
  They can come from other authors.
- **Labels for enum values** and **per-event overrides of context fields**: both need RuleLoom first, where they're
  parked.
- **Reading into collections**: when RuleLoom gets list operations (1.x), path pickers can offer collection contexts
  and list fields.
- **RuleLoom's sample page built with these packages**, in RuleLoom's repository.
- **A documentation site**, together with RuleLoom's.

## Open questions

- Whether the built-in operator table belongs in `@ruleloom/catalog` in 0.1, as planned, or with the descriptors in
  `@ruleloom/forms`, the first thing that uses it.
