# @ruleloom/catalog

Reads the catalog of a [RuleLoom](https://github.com/STotev/RuleLoom) application, so a UI can show its events, fields,
operators and actions to rule authors. No dependencies, no framework, no DOM.

Not published yet.

```ts
import { findByName, findEvent, readCatalog } from '@ruleloom/catalog';

const response = await fetch('/rules/catalog?scope=orders'); // served by RuleLoom's MapRuleLoom("/rules")
const catalog = readCatalog(await response.text());

const event = findEvent(catalog, { eventType: 'OrderPlaced', scope: 'orders' }); // or pass a rule

for (const field of event?.fields ?? []) console.log(field.label ?? field.name, field.type, field.enumValues); // "status" "enum" ["AwaitingPayment", ...]

for (const context of event?.contexts ?? [])
  if (!context.schema?.isCollection)
    // rule paths can't read into a list
    console.log(`@${context.name}`, context.schema?.fields);

const sendEmail = findByName(catalog.actions, 'send-email');
console.log(sendEmail?.parameters?.filter((parameter) => parameter.required));
```

- **The catalog is plain, readonly data.** Labels are `undefined` when the application doesn't give one; show the name.
- **Names ignore case**, as in RuleLoom: use `findEvent`, `findByName` (operators, actions, variables, contexts) and
  `findField` rather than comparing them.
- **`undefined` means "not described"**, an empty list means "none": an action without described `parameters`, a context
  without a `schema`, a variable whose `fields` are the event's own.
- **Format version 1** of the catalog document is read. A newer one, or JSON that isn't a catalog document, throws a
  `CatalogFormatError`.

It also has the types of what goes over the wire: `CatalogDocument`, `RuleDefinition` (with its conditions, actions and
schedules), and `RuleValidationResponse` for `POST /rules/validate`, or `IndexedRuleValidationResponse[]` when an array of
rules is posted.
