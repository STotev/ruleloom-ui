/** The JSON isn't a catalog document this version reads. */
export class CatalogFormatError extends Error {
  override readonly name = 'CatalogFormatError';
}

export type JsonObject = { readonly [name: string]: unknown };

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A string member; `undefined` when it's missing or not a string. */
export function stringOf(node: JsonObject, name: string): string | undefined {
  const value = node[name];
  return typeof value === 'string' ? value : undefined;
}

/** A string member that isn't blank; `undefined` otherwise. */
export function textOf(node: JsonObject, name: string): string | undefined {
  const value = stringOf(node, name);
  return value?.trim() ? value : undefined;
}

/** A member that must be a non-blank string. */
export function requiredText(node: JsonObject, name: string, what: string): string {
  const value = textOf(node, name);
  if (value === undefined) throw new CatalogFormatError(`'${name}' of ${what} must be a non-empty string.`);
  return value;
}

/** Like `requiredText`, but the member can be left out. */
export function optionalText(node: JsonObject, name: string, what: string): string | undefined {
  return Object.hasOwn(node, name) ? requiredText(node, name, what) : undefined;
}
