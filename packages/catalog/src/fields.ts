import { CatalogFormatError, isObject, type JsonObject, stringOf, textOf } from './json.ts';
import { isSameName } from './names.ts';

const fieldTypes = [
  'string',
  'integer',
  'number',
  'boolean',
  'dateTime',
  'date',
  'enum',
  'object',
  'array',
  'any',
] as const;

/**
 * The kind of value a field holds. `string` includes formats other than dates, `date` is a day without a time, and `any`
 * is a value the schema doesn't describe.
 */
export type FieldType = (typeof fieldTypes)[number];

export function isFieldType(value: unknown): value is FieldType {
  return (fieldTypes as readonly unknown[]).includes(value);
}

/** A field of an event's subject, a context or a variable, or an action's parameter. */
export interface Field {
  /** The JSON name; paths match it ignoring case. Empty for the items of a list. */
  readonly name: string;
  readonly type: FieldType;
  /** Whether the value can be `null`. */
  readonly nullable: boolean;
  /** Whether it must be present. */
  readonly required: boolean;
  readonly label: string | undefined;
  readonly description: string | undefined;
  /** Set when the field is going away: rules can still use it, with a warning. */
  readonly deprecation: FieldDeprecation | undefined;
  /** The allowed values of an `enum`; empty for other types. `null` isn't listed, see `nullable`. */
  readonly enumValues: readonly string[];
  /** The nested fields of an `object`. Empty when they aren't known: a dictionary, or a type that contains itself. */
  readonly fields: readonly Field[];
  /** Describes one item of an `array`; `undefined` for other types, and when a type contains itself. */
  readonly items: Field | undefined;
}

/** That something still works but is going away. */
export interface Deprecation {
  readonly reason: string | undefined;
}

export interface FieldDeprecation extends Deprecation {
  /** The path of the field to use instead, from the root of the same schema. */
  readonly replacedBy: string | undefined;
}

/**
 * Finds a field by name like RuleLoom's paths do: an exact match wins, otherwise the only match ignoring case.
 * `undefined` when there is none, or several that differ only in case.
 */
export function findField(fields: readonly Field[], name: string): Field | undefined {
  const exact = fields.find((field) => field.name === name);
  if (exact) return exact;

  const matches = fields.filter((field) => isSameName(field.name, name));
  return matches.length === 1 ? matches[0] : undefined;
}

export function readDeprecation(node: JsonObject): Deprecation | undefined {
  // Other tools write this standard keyword too, so any other value than `true` means it isn't deprecated.
  return node.deprecated === true ? { reason: textOf(node, 'x-ruleloom-deprecation-reason') } : undefined;
}

/** The fields of an object schema; `root` is the document its `$ref`s point into. */
export function readFields(schema: JsonObject, root: JsonObject): Field[] {
  const required = schema.required ?? [];
  if (!Array.isArray(required) || !required.every((name) => typeof name === 'string'))
    throw new CatalogFormatError("'required' must be an array of names.");

  const properties = schema.properties ?? {};
  if (!isObject(properties)) throw new CatalogFormatError("'properties' must be an object.");

  return Object.entries(properties).map(([name, node]) => readField(name, node, required.includes(name), root));
}

function readField(name: string, node: unknown, required: boolean, root: JsonObject): Field {
  const field = node === true ? {} : node;
  if (!isObject(field)) throw new CatalogFormatError(`Field '${name}' must be a JSON object or true.`);

  // RuleLoom only leaves a `$ref` where a type contains itself: it's described by its target, without its fields.
  const isRepeated = (field.$ref ?? null) !== null;
  const described = isRepeated ? resolve(field.$ref, root, name) : field;

  const types = readTypes(described);
  const allowed: unknown[] = Array.isArray(described.enum) ? described.enum : [];
  const enumValues = allowed.filter((value) => value !== null).map(enumText);
  const type = enumValues.length > 0 ? 'enum' : fieldType(types, stringOf(described, 'format'), name);
  const deprecation = readDeprecation(field);

  return {
    name,
    type,
    nullable: type === 'any' || types.includes('null') || allowed.includes(null),
    required,
    label: stringOf(field, 'title'),
    description: stringOf(field, 'description'),
    deprecation: deprecation && { ...deprecation, replacedBy: textOf(field, 'x-ruleloom-replaced-by') },
    enumValues,
    fields: type === 'object' && !isRepeated ? readFields(described, root) : [],
    items: type === 'array' && !isRepeated ? readField('', described.items ?? true, false, root) : undefined,
  };
}

function enumText(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function resolve(reference: unknown, root: JsonObject, name: string): JsonObject {
  let target: unknown;
  if (typeof reference === 'string' && reference.startsWith('#')) {
    target = root;
    for (const segment of reference.slice(1).split('/').filter(Boolean)) {
      const key = segment.replaceAll('~1', '/').replaceAll('~0', '~');
      target = isObject(target) && Object.hasOwn(target, key) ? target[key] : undefined;
    }
  }

  if (!isObject(target))
    throw new CatalogFormatError(`Field '${name}' has a '$ref' that doesn't point inside the document.`);
  return target;
}

/** The first type that isn't null; a number that may also be a string is one that's written as a string. */
function fieldType(types: readonly string[], format: string | undefined, name: string): FieldType {
  const candidates = types.filter((type) => type !== 'null');

  if (candidates.includes('integer') || candidates.includes('number')) {
    if (candidates.includes('string')) return 'string';
    return candidates.includes('integer') ? 'integer' : 'number';
  }

  const [first] = candidates;
  switch (first) {
    case undefined:
      return 'any';
    case 'string':
      return format === 'date-time' ? 'dateTime' : format === 'date' ? 'date' : 'string';
    case 'object':
    case 'boolean':
    case 'array':
      return first;
    default:
      throw new CatalogFormatError(`Field '${name}' has an unknown type '${first}'.`);
  }
}

/** A schema's JSON types; without `type`, those of its `anyOf` branches. */
export function readTypes(node: JsonObject): readonly string[] {
  const type = node.type ?? null;
  if (type === null) return Array.isArray(node.anyOf) ? node.anyOf.filter(isObject).flatMap(readTypes) : [];

  const types: unknown[] = Array.isArray(type) ? type : [type];
  if (!types.every((name) => typeof name === 'string'))
    throw new CatalogFormatError("'type' must be a string or an array of strings.");
  return types;
}
