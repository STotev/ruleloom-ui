/**
 * A key that is equal for names RuleLoom treats as equal (.NET's `OrdinalIgnoreCase`): each character is uppercased on its
 * own, never into several (`ß`) and never from outside ASCII into it (`ı`).
 */
export function foldCase(name: string): string {
  let folded = '';
  for (const character of name) {
    const upper = character.toUpperCase();
    folded += upper.length === character.length && (upper > '\x7f' || character <= '\x7f') ? upper : character;
  }
  return folded;
}

export function isSameName(a: string, b: string): boolean {
  return foldCase(a) === foldCase(b);
}
