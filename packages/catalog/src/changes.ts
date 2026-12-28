import { type FieldType, isFieldType } from './fields.ts';
import { isObject, type JsonObject, textOf } from './json.ts';
import { foldCase } from './names.ts';

/**
 * A field that a producer removed or gave a type existing rules may not work with, and that isn't back yet. It only
 * informs: it doesn't make a rule invalid by itself.
 */
export interface IncompatibleChange {
  /** The field's path, e.g. `customer.tier`; `lines[].sku` for the items of a list. */
  readonly path: string;
  /** The type before the first incompatible change. */
  readonly from: FieldType;
  /** The type now; `undefined` when the field was removed. */
  readonly to: FieldType | undefined;
  /** The path of the field to use instead, if one was named. */
  readonly replacedBy: string | undefined;
  /** Who published the change. */
  readonly source: string;
  /** An ISO 8601 date-time. */
  readonly changedAt: string;
}

/** The changes RuleLoom reports. Entries that can't be read are ignored, as RuleLoom does. */
export function readIncompatibleChanges(event: JsonObject): IncompatibleChange[] {
  const entries = event['x-ruleloom-incompatible-changes'];
  if (!Array.isArray(entries)) return [];

  const changes = new Map<string, IncompatibleChange>();
  for (const entry of entries) {
    const change = isObject(entry) ? readChange(entry) : undefined;
    if (change && !changes.has(change.path)) changes.set(change.path, change);
  }

  const recorded = [...changes.values()];
  return recorded.filter((change) => !recorded.some((above) => explains(above, change)));
}

function readChange(entry: JsonObject): IncompatibleChange | undefined {
  const { path, from, to, source, changedAt } = entry;

  if (typeof path !== 'string' || path === '' || typeof source !== 'string' || source === '') return undefined;
  if (!isFieldType(from) || (to !== undefined && !isFieldType(to))) return undefined;
  if (typeof changedAt !== 'string' || Number.isNaN(Date.parse(changedAt))) return undefined;

  return { path, from, to, replacedBy: textOf(entry, 'replacedBy'), source, changedAt };
}

/**
 * Whether `change` is inside a field that is gone, or no longer the object or list it was in, so that field's own change
 * explains it. It doesn't explain a replacement elsewhere.
 */
function explains(above: IncompatibleChange, change: IncompatibleChange): boolean {
  if (change.path.length <= above.path.length || !isAtOrInside(change.path, above.path)) return false;

  const container = change.path[above.path.length] === '.' ? 'object' : 'array';
  return above.to !== container && (!change.replacedBy || isAtOrInside(change.replacedBy, above.path));
}

function isAtOrInside(path: string, above: string): boolean {
  const next = path[above.length];
  return (
    foldCase(path.slice(0, above.length)) === foldCase(above) && (next === undefined || next === '.' || next === '[')
  );
}
