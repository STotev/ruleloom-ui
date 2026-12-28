# RuleLoom front-end SDK: findings, plan and roadmap

## What RuleLoom says today

- No SDK exists or is designed. `docs/vision.md` only says the rule-authoring UI is "a separate project" on top of the REST API.
- The whole front-end contract is two endpoints from `MapRuleLoom`: `GET {prefix}/catalog?scope=` and `POST {prefix}/validate`.
- The catalog document (format version 1) holds events and contexts as JSON Schema 2020-12 with `x-ruleloom-*` keywords, plus variables, operators, actions with parameter schemas, the time zone and problems.
- Rule storage is the app's (RuleLoom's own is 1.x), so the SDK never saves rules; it hands back rule JSON.
- "Smart forms" are rule-authoring forms, and the authors are the application's own users (not developers): they pick an event, build a condition, and fill in action parameters (mostly emails) and a schedule. So the forms show labels and descriptions, never raw paths or operator names.

## What a form needs and RuleLoom doesn't give (gaps)

1. **Operator operands aren't described.** Only name, label and operand counts. A form can't tell that `and` takes conditions, `changed` takes one path, or `gt` fits numbers and dates. The roadmap's "typed operands" note covers it but isn't scheduled.
2. **Validation errors have no code**, only `path` and `message`, so a UI can't localise or react to them.
3. **No machine-readable contract** (JSON Schema or OpenAPI) for rule JSON, the catalog document or the validate response. TypeScript types must be written by hand and can drift.
4. **No shared fixtures** that a second implementation can test against.
5. **Enum values have no labels**, and per-event overrides of context fields are parked.
6. **Collection contexts** (`type: array`) are in the catalog, but rules can't read into a list (list operations are 1.x). Not a RuleLoom gap: the SDK hides them from path pickers.
7. **No authoring sample.** The ASP.NET Core sample's page never reads the catalog.
8. Fixed vocabulary lives only in prose: schedule modes and units, path syntax (`$current`, `$previous`, `$event`, `@context`, reserved `#` `[` `]`), case-insensitive names, `{ "$path": ... }` parameters.

## Recommended shape

- **One repository, several npm packages**, not one repository per layer. The layers change together whenever the catalog format changes, and one repo means one CI, one release flow and one fixture set. The dependency chain you described stays, as packages.
- **Name:** `ruleloom-ui` for the repository (it holds more than an SDK, and it's TypeScript, so not `-js`). Packages: `@ruleloom/catalog`, `@ruleloom/forms`, `@ruleloom/angular`.
- `@ruleloom/catalog` (the SDK; no dependencies, no DOM):
  - types for the catalog document, rule JSON and validate response
  - a catalog model: events by (scope, event type), field trees with labels and types, contexts resolved through their provider, variables, operators, actions
  - paths: parse, format, resolve ignoring case, list the paths an event's rules can read
  - a client with an injectable `fetch`: `getCatalog(scope)`, `validate(rule)`
  - a built-in table for the nine built-in operators, until gap 1 is closed
- `@ruleloom/forms` (headless; no framework):
  - an immutable rule draft with edit operations (add condition, set operand, add action, set schedule)
  - descriptors for each node: which paths, operators and value editor (text, number, boolean, date, date-time, enum, path) to offer
  - action parameter forms from the parameter schema, each value or `$path`
  - server errors attached to nodes by their path (`$.condition.operands[0].path`)
  - a `subscribe` / `getSnapshot` store, which React, Angular signals, Vue and Svelte all bind to in a few lines
- `@ruleloom/angular`: a thin service exposing the store as signals, plus an unstyled demo. It proves the core is agnostic; React and others can follow or come from other authors.
- **The server stays the validator.** The SDK does only cheap local checks (operand counts, unknown paths, required parameters) for instant feedback.

## Changes in RuleLoom (small, additive, none blocks SDK 0.1)

- Operand metadata on `CatalogOperator`: operand kind and accepted field types (gap 1).
- An error `code` on `RuleValidationError` (gap 2).
- Fixtures exported from RuleLoom's tests: catalogs, valid and invalid rules, expected validate results (gaps 3 and 4).
- Vision and roadmap updated to name the SDK; later, the sample page uses it (gap 7).

## Roadmap (about ten PRs, three pre-releases)

- **0.1 catalog** (3 PRs): repository setup (folder renamed to `ruleloom-ui`, pnpm workspace, TypeScript, Vitest, release-please as in RuleLoom); types and catalog model; paths, client and fixtures.
- **0.2 forms** (3 PRs): rule draft and edit operations; descriptors and parameter forms; validation mapping and the store.
- **0.3 angular** (2 PRs): signals adapter; demo against the ASP.NET Core sample.
- **RuleLoom side** (3 PRs, tracked in RuleLoom issue #208): first, a docs PR adding these items to `docs/roadmap.md` (and naming `ruleloom-ui` in `docs/vision.md`); then, any time before 0.3: operand metadata and error codes; fixtures export. The SDK then drops its built-in operator table for catalog data.
- **1.0** with RuleLoom 1.0, once catalog format version 1 is promised stable. Each release states the format version it reads.

## Open questions (worth a grilling round)

- Decided: one kind of form, rule authoring, for the application's users.
- Decided: the folder and repository become `ruleloom-ui`.
- The `@ruleloom` npm scope looks free: reserve it before the first PR by creating a free npm organisation named `ruleloom` (npmjs.com, Add Organization, public packages only). You do this; it needs your npm account.
- Decided: Angular is the reference adapter.
- Operand metadata in RuleLoom first, or SDK 0.1 with the built-in table?
- Decided: collection contexts and list fields are left out of path pickers. Example: `@orderHistory` (Earlier orders) is a list, so `@orderHistory.Total` reads as null in a rule; RuleLoom's guide says collections are for actions. The schema is enough: `type: array` tells the SDK to hide it.

## Status (2026-12-28)

- Done, uncommitted on `feat/catalog-package`: repository setup and `@ruleloom/catalog` types and model (0.1, PRs 1 and 2). Lint, typecheck, 49 tests and build pass.
- Next: 0.1 PR 3 (paths, client). Note for the client: the validate response is returned with the host's HTTP JSON options, so a custom naming policy may change its property names (read in the code, not tested).
- The model follows RuleLoom 0.10.0 (released 2026-12-27), which adds deprecation and incompatible-change keywords at format version 1. Its last feature, publishing schemas over HTTP (`MapRuleLoomReceiver`), is between services and changes nothing the catalog endpoint serves: the sample's catalog at 0.10.0 is identical to the fixtures.
- Fixtures came from the running ASP.NET Core sample and from a throwaway C# generator that wasn't kept; RuleLoom issue #208 (outcome D) should replace it.
- The folder is renamed to `ruleloom-ui`.
- Before the first publish (held until 0.1.0, after PR 3): publish `@ruleloom/catalog` once by hand, then set its trusted publisher on npmjs.com (workflow `release-please.yml`, environment `npm`) and create the `npm` environment on GitHub with a required reviewer. The publish job is in the release workflow.
- Needs pnpm 12 installed (`npm install -g pnpm`); Corepack 0.34 fails on it.
