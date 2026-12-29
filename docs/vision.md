# ruleloom-ui vision

What these packages are for, how they're layered, and the decisions behind them. Status and what's next are in the
[roadmap](roadmap.md).

## What it's for

[RuleLoom](https://github.com/STotev/RuleLoom) lets an application's users write its business rules. RuleLoom's own
[vision](https://github.com/STotev/RuleLoom/blob/main/docs/vision.md) leaves the rule-authoring UI to a separate
project on top of its REST API; this is that project.

The forms are **rule-authoring forms**, and their authors are **the application's own users**, not developers. An
author picks an event, builds a condition, and fills in an action's parameters (mostly emails) and a schedule. So the
forms show labels and descriptions, never raw paths or operator names.

## What RuleLoom provides

- Two endpoints, mapped by `MapRuleLoom`: `GET {prefix}/catalog?scope=` and `POST {prefix}/validate`.
- The **catalog document** (format version 1): events and contexts as JSON Schema 2020-12 with `x-ruleloom-*`
  keywords, plus variables, operators, actions with parameter schemas, the time zone and problems.
- No rule storage: that is the application's (RuleLoom's own is planned for 1.x). So these packages never save rules;
  they hand back rule JSON.

## Layers

One repository with several npm packages, each building on the one before.

| Package             | What it is                                                                                                                                                                                                | Depends on          |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `@ruleloom/catalog` | Types for the catalog document, rule JSON and the validate response; the catalog as a model (events, field trees with labels and types, contexts, variables, operators, actions); paths; a client         | Nothing; no DOM     |
| `@ruleloom/forms`   | Headless form state: a rule draft with edit operations, descriptors that say what to offer at each node, action parameter forms, server errors attached to nodes, and a `subscribe` / `getSnapshot` store | `@ruleloom/catalog` |
| `@ruleloom/angular` | A thin service exposing the store as signals, and an unstyled demo                                                                                                                                        | `@ruleloom/forms`   |

## Decisions

| Decision                                 | Why                                                                                                                                                                                                                                       |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **One repository, several packages**     | The layers change together whenever the catalog format changes. One repository means one CI, one release flow and one set of fixtures                                                                                                     |
| **One version for all packages**         | As Angular does. A change in the catalog package can change the forms, and so the adapters; one version says which packages belong together, and upgrading one means upgrading all. Packages depend on each other at exactly that version |
| **The name `ruleloom-ui`**               | It holds more than an SDK, and it's TypeScript, so not `-js`. The packages share the `@ruleloom` npm scope                                                                                                                                |
| **One kind of form**                     | Rule authoring, for the application's users. Forms for other purposes aren't planned                                                                                                                                                      |
| **The server stays the validator**       | RuleLoom already validates rules against the catalog. The packages only do cheap local checks (operand counts, unknown paths, required parameters) for instant feedback                                                                   |
| **A headless core**                      | Rule drafts and descriptors don't depend on a framework. A store with `subscribe` and `getSnapshot` is what React, Angular signals, Vue and Svelte each bind to in a few lines                                                            |
| **Angular is the reference adapter**     | It proves the core needs no framework. Others can follow, or come from other authors                                                                                                                                                      |
| **Collections stay out of path pickers** | Rules can't read into a list: `@orderHistory.Total` is null in a rule, and RuleLoom's guide says collections are for actions. `type: array` in the schema is enough to hide them                                                          |
| **RuleLoom decides**                     | The packages read documents as RuleLoom reads them, including case rules and what it rejects, and are tested against documents RuleLoom wrote                                                                                             |
| **No JSON Schema library**               | The catalog package reads the few keywords RuleLoom writes, so it has no dependencies                                                                                                                                                     |

## What a form needs that RuleLoom doesn't provide yet

Found while planning against RuleLoom 0.9, and still true at 0.10. The first four are tracked in
[RuleLoom #208](https://github.com/STotev/RuleLoom/issues/208); the [roadmap](roadmap.md#in-ruleloom) says what
changes here when each lands.

1. **Operators don't describe their operands.** The catalog gives a name, a label and operand counts. A form can't
   tell that `and` takes conditions, that `changed` takes one path, or that `gt` fits numbers and dates. Until then
   the packages carry a table for the nine built-in operators.
2. **Validation errors have no code**, only `path` and `message`, so a UI can't translate them or react to one kind.
3. **No machine-readable contract** (JSON Schema or OpenAPI) for rule JSON, the catalog document or the validate
   response. The TypeScript types are written by hand and can drift.
4. **No shared fixtures** that a second implementation can test against.
5. **Enum values have no labels**, and per-event overrides of context fields are parked in RuleLoom.
6. **No authoring sample.** The page of RuleLoom's ASP.NET Core sample never reads the catalog.
7. **The fixed vocabulary lives only in prose**: schedule modes and units, path syntax (`$current`, `$previous`,
   `$event`, `@context`, the reserved `#`, `[` and `]`), names that ignore case, and `{ "$path": ... }` parameters.
