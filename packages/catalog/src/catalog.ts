import { type IncompatibleChange, readIncompatibleChanges } from './changes.ts';
import type { CatalogDocument } from './document.ts';
import { type Deprecation, type Field, readDeprecation, readFields, readTypes } from './fields.ts';
import { CatalogFormatError, isObject, type JsonObject, optionalText, requiredText, stringOf, textOf } from './json.ts';
import { foldCase, isSameName } from './names.ts';

/** The newest format version of the catalog document this package reads. */
const formatVersion = 1;

/**
 * The vocabulary an application's rules are written in, ready for a UI. Plain data: find entries with `findEvent`,
 * `findByName` and `findField`, which match names as RuleLoom does.
 */
export interface Catalog {
  /** The IANA id of the time zone date-times without an offset are read in; `undefined` when the document doesn't say. */
  readonly timeZone: string | undefined;
  readonly events: readonly CatalogEvent[];
  /** What the context providers load, each under its provider's name. An event's contexts already link to theirs. */
  readonly contexts: readonly ContextSchema[];
  /** What rule paths can start with, without the `$`: `current`, `previous` and `event`. */
  readonly variables: readonly CatalogVariable[];
  readonly operators: readonly CatalogOperator[];
  readonly actions: readonly CatalogAction[];
  /** What's wrong with entries that came from a catalog store. */
  readonly problems: readonly CatalogProblem[];
}

/** What identifies an event. A rule has both, so it can be passed to `findEvent`. */
export interface EventKey {
  readonly eventType: string;
  /** `undefined` or blank for an event without a scope. */
  readonly scope?: string | undefined;
}

export interface CatalogEvent extends EventKey {
  readonly scope: string | undefined;
  readonly label: string | undefined;
  readonly description: string | undefined;
  /** The fields of the event's subject. */
  readonly fields: readonly Field[];
  /** The contexts its rules can read with `@name` paths. */
  readonly contexts: readonly EventContext[];
  /** The entity the event is about; `undefined` when the event doesn't declare one. */
  readonly subject: EventSubject | undefined;
  /** Set when the event is going away: rules on it stay valid, with a warning. */
  readonly deprecation: Deprecation | undefined;
  readonly incompatibleChanges: readonly IncompatibleChange[];
  /** Who published the event, e.g. a service; `undefined` when the application's own code defines it. */
  readonly source: string | undefined;
  /** An ISO 8601 date-time. */
  readonly publishedAt: string | undefined;
  /**
   * When its producer stopped publishing it, an ISO 8601 date-time. Only in documents from a catalog store: the catalog
   * endpoint leaves removed events out and reports them as problems.
   */
  readonly removedAt: string | undefined;
}

/** Related data that an event declares under a name. */
export interface EventContext {
  /** The name after the `@`. */
  readonly name: string;
  readonly label: string | undefined;
  readonly description: string | undefined;
  /** The name of the context provider that loads it. */
  readonly provider: string;
  readonly referencedBy: Reference | undefined;
  /** What the provider loads; `undefined` when the catalog doesn't describe it, so paths into it can't be checked. */
  readonly schema: ContextSchema | undefined;
}

/** What a context provider loads. */
export interface ContextSchema {
  /** The context provider's name. */
  readonly name: string;
  readonly label: string | undefined;
  readonly description: string | undefined;
  /** Whether it's a list; `fields` then describe one item, and rule paths can't read them. */
  readonly isCollection: boolean;
  readonly fields: readonly Field[];
}

export interface EventSubject {
  readonly identity: Reference;
  /** The context provider that loads the subject when a scheduled action is due; `undefined` when it isn't loaded. */
  readonly provider: string | undefined;
}

/** How an event refers to an entity: one path of the event's subject, or several under names. */
export type Reference = string | { readonly [part: string]: string };

export interface CatalogVariable {
  /** The name after the `$`. */
  readonly name: string;
  readonly label: string | undefined;
  readonly description: string | undefined;
  /** Whether `changed` can be used on its paths. */
  readonly hasPreviousState: boolean;
  /** The fields its paths read; `undefined` when they're the event's own. */
  readonly fields: readonly Field[] | undefined;
}

export interface CatalogOperator {
  readonly name: string;
  readonly label: string | undefined;
  readonly description: string | undefined;
  readonly minOperands: number;
  /** `undefined` when there's no limit. */
  readonly maxOperands: number | undefined;
}

export interface CatalogAction {
  readonly name: string;
  readonly label: string | undefined;
  readonly description: string | undefined;
  /** `undefined` when the action doesn't describe its parameters; empty when it takes none. */
  readonly parameters: readonly Field[] | undefined;
}

export interface CatalogProblem {
  readonly kind: 'event' | 'context';
  /** The event type or the context provider's name. */
  readonly name: string;
  readonly message: string;
  /** The event's scope, if it has one. */
  readonly scope: string | undefined;
}

/**
 * Reads a catalog document, parsed or as JSON text. Missing sections are empty and unknown members are ignored.
 *
 * @throws {CatalogFormatError} It isn't a catalog document, or its format version is newer than this package reads.
 */
export function readCatalog(document: CatalogDocument | string): Catalog {
  const root: unknown = typeof document === 'string' ? parse(document) : document;
  if (!isObject(root)) throw new CatalogFormatError('A catalog document must be a JSON object.');

  // Documents written before the format was versioned have no version: they're version 1.
  const version = wholeNumber(root, 'formatVersion', 'the catalog document') ?? 1;
  if (version > formatVersion)
    throw new CatalogFormatError(
      `The catalog document has format version ${version}; this version of @ruleloom/catalog reads up to ${formatVersion}.`,
    );

  const contexts = distinct('Context', section(root, 'contexts').map(readContextSchema), (context) => context.name);

  return {
    timeZone: stringOf(root, 'timeZone'),
    events: distinct(
      'Event',
      section(root, 'events').map((event) => readEvent(event, contexts)),
      ({ scope, eventType }) => (scope === undefined ? eventType : `${scope}/${eventType}`),
      eventKey,
    ),
    contexts,
    variables: distinct('Variable', section(root, 'variables').map(readVariable), (variable) => variable.name),
    operators: distinct('Operator', section(root, 'operators').map(readOperator), (operator) => operator.name),
    actions: distinct('Action', section(root, 'actions').map(readAction), (action) => action.name),
    problems: section(root, 'problems').map(readProblem),
  };
}

/** Finds an event by its type and scope, both ignoring case. Without a scope, only events without one match. */
export function findEvent(catalog: Catalog, key: EventKey): CatalogEvent | undefined {
  const wanted = eventKey(key);
  return catalog.events.find((event) => eventKey(event) === wanted);
}

/** Finds an operator, action, variable or context by its name, ignoring case. For fields, use `findField`. */
export function findByName<T extends { readonly name: string }>(entries: readonly T[], name: string): T | undefined {
  return entries.find((entry) => isSameName(entry.name, name));
}

function eventKey({ scope, eventType }: EventKey): string {
  return JSON.stringify([scope?.trim() ? foldCase(scope) : null, foldCase(eventType)]);
}

function readEvent(node: JsonObject, contexts: readonly ContextSchema[]): CatalogEvent {
  const eventType = requiredText(node, 'x-ruleloom-event', 'an event');
  const what = `event '${eventType}'`;

  return {
    eventType,
    scope: optionalText(node, 'x-ruleloom-scope', what),
    label: stringOf(node, 'title'),
    description: stringOf(node, 'description'),
    fields: readFields(node, node),
    contexts: readEventContexts(node, contexts, what),
    subject: readSubject(node, what),
    deprecation: readDeprecation(node),
    incompatibleChanges: readIncompatibleChanges(node),
    source: optionalText(node, 'x-ruleloom-source', what),
    publishedAt: readDateTime(node, 'x-ruleloom-published-at', what),
    removedAt: readDateTime(node, 'x-ruleloom-removed-at', what),
  };
}

function readEventContexts(event: JsonObject, schemas: readonly ContextSchema[], what: string): EventContext[] {
  const nodes = event['x-ruleloom-contexts'] ?? {};
  if (!isObject(nodes)) throw new CatalogFormatError(`The contexts of ${what} must be an object.`);

  const contexts = Object.entries(nodes).map(([name, node]): EventContext => {
    const owner = `context '${name}' of ${what}`;
    if (!isObject(node)) throw new CatalogFormatError(`The ${owner} must be a JSON object.`);

    // Documents written before the provider was always written name the context's own.
    const provider =
      (node['x-ruleloom-provider'] ?? null) === null ? name : requiredText(node, 'x-ruleloom-provider', owner);

    return {
      name,
      label: stringOf(node, 'title'),
      description: stringOf(node, 'description'),
      provider,
      referencedBy: readReference(node['x-ruleloom-referenced-by'], owner),
      schema: findByName(schemas, provider),
    };
  });

  return distinct(`In ${what}, context`, contexts, (context) => context.name);
}

function readSubject(event: JsonObject, what: string): EventSubject | undefined {
  const node = event['x-ruleloom-subject'] ?? null;
  if (node === null) return undefined;
  if (!isObject(node)) throw new CatalogFormatError(`The subject of ${what} must be an object.`);

  const owner = `the subject of ${what}`;
  const identity = readReference(node['x-ruleloom-identity'], owner);
  if (identity === undefined) throw new CatalogFormatError(`'x-ruleloom-identity' of ${owner} is required.`);

  return {
    identity,
    provider:
      (node['x-ruleloom-provider'] ?? null) === null ? undefined : requiredText(node, 'x-ruleloom-provider', owner),
  };
}

function readReference(node: unknown, owner: string): Reference | undefined {
  if (node === undefined || node === null) return undefined;
  if (typeof node === 'string') return node;
  if (isObject(node) && Object.values(node).every((path) => typeof path === 'string'))
    return { ...(node as { [part: string]: string }) };
  throw new CatalogFormatError(`The reference of ${owner} must be a path or an object of paths.`);
}

function readContextSchema(node: JsonObject): ContextSchema {
  const name = requiredText(node, 'x-ruleloom-context', 'a context');
  const isCollection = readTypes(node).includes('array');
  const item = isCollection ? node.items : node;
  if (!isObject(item)) throw new CatalogFormatError(`Context '${name}' is an array without object 'items'.`);

  return {
    name,
    label: stringOf(node, 'title'),
    description: stringOf(node, 'description'),
    isCollection,
    fields: readFields(item, node),
  };
}

function readVariable(node: JsonObject): CatalogVariable {
  const names = readNames(node, 'a variable');
  const hasPreviousState = node.previousState ?? false;
  if (typeof hasPreviousState !== 'boolean')
    throw new CatalogFormatError(`'previousState' of variable '${names.name}' must be true or false.`);

  return { ...names, hasPreviousState, fields: readSchema(node, 'schema', `variable '${names.name}'`) };
}

function readOperator(node: JsonObject): CatalogOperator {
  const names = readNames(node, 'an operator');
  const what = `operator '${names.name}'`;
  return {
    ...names,
    minOperands: wholeNumber(node, 'minOperands', what) ?? 0,
    maxOperands: wholeNumber(node, 'maxOperands', what),
  };
}

function readAction(node: JsonObject): CatalogAction {
  const names = readNames(node, 'an action');
  return { ...names, parameters: readSchema(node, 'parameters', `action '${names.name}'`) };
}

function readProblem(node: JsonObject): CatalogProblem {
  const { kind } = node;
  if (kind !== 'event' && kind !== 'context')
    throw new CatalogFormatError(`A problem's kind must be 'event' or 'context', not '${kind}'.`);

  return {
    kind,
    name: requiredText(node, 'name', 'a problem'),
    message: stringOf(node, 'message') ?? '',
    scope: textOf(node, 'scope'),
  };
}

function readNames(node: JsonObject, what: string) {
  return {
    name: requiredText(node, 'name', what),
    label: stringOf(node, 'label'),
    description: stringOf(node, 'description'),
  };
}

function readSchema(node: JsonObject, member: string, what: string): Field[] | undefined {
  const schema = node[member] ?? null;
  if (schema === null) return undefined;
  if (!isObject(schema)) throw new CatalogFormatError(`The '${member}' of ${what} must be a JSON object.`);
  return readFields(schema, schema);
}

function readDateTime(node: JsonObject, name: string, what: string): string | undefined {
  const value = optionalText(node, name, what);
  if (value !== undefined && Number.isNaN(Date.parse(value)))
    throw new CatalogFormatError(`'${name}' of ${what} must be an ISO 8601 date-time.`);
  return value;
}

function wholeNumber(node: JsonObject, name: string, what: string): number | undefined {
  const value = node[name] ?? undefined;
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isInteger(value))
    throw new CatalogFormatError(`'${name}' of ${what} must be a whole number.`);
  return value;
}

function section(document: JsonObject, name: string): JsonObject[] {
  const items = document[name] ?? [];
  if (!Array.isArray(items)) throw new CatalogFormatError(`'${name}' must be a JSON array.`);

  return items.map((item, index) => {
    if (!isObject(item)) throw new CatalogFormatError(`Item ${index} of '${name}' must be a JSON object.`);
    return item;
  });
}

/** Rejects entries with the same name: finding them by name would be ambiguous. */
function distinct<T>(
  what: string,
  items: T[],
  nameOf: (item: T) => string,
  keyOf = (item: T) => foldCase(nameOf(item)),
) {
  const keys = new Set<string>();
  for (const item of items) {
    const key = keyOf(item);
    if (keys.has(key))
      throw new CatalogFormatError(`${what} '${nameOf(item)}' appears more than once (names ignore case).`);
    keys.add(key);
  }
  return items;
}

function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch (cause) {
    throw new CatalogFormatError("The catalog document isn't valid JSON.", { cause });
  }
}
