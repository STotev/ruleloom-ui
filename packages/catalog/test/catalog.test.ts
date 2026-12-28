import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  type CatalogDocument,
  CatalogFormatError,
  findByName,
  findEvent,
  findField,
  readCatalog,
} from '../src/index.ts';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8');
const malformed: { name: string; document: CatalogDocument }[] = JSON.parse(fixture('malformed'));

describe('readCatalog', () => {
  // The expected files hold what RuleLoom's own reader makes of the same documents (see fixtures/README.md).
  it.each(['sample', 'generated', 'hand-written'])('reads the %s document as RuleLoom does', (name) => {
    const catalog = readCatalog(fixture(name));

    // Through JSON, which leaves out undefined members as the expected files do.
    expect(JSON.parse(JSON.stringify(catalog))).toEqual(JSON.parse(fixture(`${name}.expected`)));
  });

  it.each(malformed)('rejects $name, as RuleLoom does', ({ document }) => {
    expect(() => readCatalog(document)).toThrow(CatalogFormatError);
  });

  it('names both versions when the format is newer', () => {
    expect(() => readCatalog({ formatVersion: 2 })).toThrow(/format version 2; .* reads up to 1\./);
  });

  it('reads a document without a version or sections', () => {
    expect(readCatalog({})).toEqual({
      timeZone: undefined,
      events: [],
      contexts: [],
      variables: [],
      operators: [],
      actions: [],
      problems: [],
    });
  });

  it('reads text and a parsed document the same, without changing the document', () => {
    const document = JSON.parse(fixture('hand-written'));
    const catalog = readCatalog(document);

    expect(catalog).toEqual(readCatalog(fixture('hand-written')));
    expect(document).toEqual(JSON.parse(fixture('hand-written')));
  });

  it.each(['', 'nope', '[]', 'null'])('rejects the text %j', (text) => {
    expect(() => readCatalog(text)).toThrow(CatalogFormatError);
  });

  it('keeps the shared sections when the scope filter matches no event', () => {
    const catalog = readCatalog(fixture('sample-unknown-scope'));

    expect(catalog.events).toEqual([]);
    expect(catalog.operators).toHaveLength(9);
    expect(catalog.contexts.map((context) => context.name)).toEqual(['order', 'customer', 'orderHistory']);
  });
});

describe("an event's contexts", () => {
  it('link to what their provider loads', () => {
    const catalog = readCatalog(fixture('sample'));
    const event = findEvent(catalog, { eventType: 'OrderPlaced', scope: 'orders' });

    expect(event?.contexts.map(({ name, label, schema }) => [name, label, schema?.isCollection])).toEqual([
      ['customer', 'Customer', false],
      ['orderHistory', 'Earlier orders', true],
    ]);
    expect(event?.contexts[0]?.schema).toBe(findByName(catalog.contexts, 'customer'));
  });

  it('have no schema when the catalog does not describe the provider', () => {
    const event = findEvent(readCatalog(fixture('generated')), { eventType: 'TicketOpened', scope: 'tickets' });

    expect(event && findByName(event.contexts, 'site')).toMatchObject({ provider: 'crm', schema: undefined });
  });
});

describe('findEvent', () => {
  const catalog = readCatalog(fixture('hand-written'));

  it.each([
    [{ eventType: 'SHIPPED', scope: 'Billing' }, 'billing'],
    [{ eventType: 'shipped', scope: 'orders' }, 'orders'],
    [{ eventType: 'shipped' }, undefined],
    [{ eventType: 'shipped', scope: ' ' }, undefined],
  ])('finds %j', (key, scope) => {
    const event = findEvent(catalog, key);

    expect(event).toBeDefined();
    expect(event?.scope).toBe(scope);
  });

  it('finds nothing in another scope', () => {
    expect(findEvent(catalog, { eventType: 'Shipped', scope: 'stock' })).toBeUndefined();
  });

  it('does not mix up a scope and an event type', () => {
    const slashes = readCatalog({
      events: [{ 'x-ruleloom-event': 'a/b' }, { 'x-ruleloom-event': 'b', 'x-ruleloom-scope': 'a' }],
    });

    expect(findEvent(slashes, { eventType: 'a/b' })?.scope).toBeUndefined();
    expect(findEvent(slashes, { eventType: 'b', scope: 'a' })?.scope).toBe('a');
  });
});

describe('findByName', () => {
  it('ignores case, one character at a time', () => {
    const { operators } = readCatalog({ operators: [{ name: 'größer' }, { name: 'is' }] });

    expect(findByName(operators, 'GRÖßER')?.name).toBe('größer');
    expect(findByName(operators, 'GRÖSSER')).toBeUndefined();
    expect(findByName(operators, 'ıs')).toBeUndefined();
  });
});

describe('findField', () => {
  const fields = findEvent(readCatalog(fixture('hand-written')), { eventType: 'Shipped' })?.fields ?? [];

  it('prefers the exact name', () => {
    expect(findField(fields, 'Status')?.type).toBe('string');
    expect(findField(fields, 'status')?.type).toBe('integer');
  });

  it('finds the only match ignoring case', () => {
    expect(findField(fields, 'EMAIL')?.name).toBe('email');
  });

  it('finds nothing when several names differ only in case', () => {
    expect(findField(fields, 'STATUS')).toBeUndefined();
  });
});
