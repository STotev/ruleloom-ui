/**
 * The catalog document as RuleLoom writes it (format version 1), served at `GET {prefix}/catalog`. Every section is
 * optional. Read it with `readCatalog` rather than using its JSON Schemas directly.
 */
export interface CatalogDocument {
  readonly formatVersion?: number;
  readonly timeZone?: string;
  readonly events?: readonly EventDocument[];
  readonly contexts?: readonly ContextDocument[];
  readonly variables?: readonly VariableDocument[];
  readonly operators?: readonly OperatorDocument[];
  readonly actions?: readonly ActionDocument[];
  readonly problems?: readonly ProblemDocument[];
}

interface DeprecationKeywords {
  readonly deprecated?: boolean;
  readonly 'x-ruleloom-deprecation-reason'?: string;
}

/** The subset of JSON Schema 2020-12 that RuleLoom writes and reads. */
interface SchemaDocument {
  readonly $schema?: string;
  readonly $ref?: string;
  readonly title?: string;
  readonly description?: string;
  readonly type?: string | readonly string[];
  readonly format?: string;
  readonly enum?: readonly unknown[];
  readonly properties?: { readonly [name: string]: FieldDocument };
  readonly required?: readonly string[];
  readonly items?: FieldDocument;
  readonly anyOf?: readonly SchemaDocument[];
}

/** `true` is any value. */
type FieldDocument = true | (SchemaDocument & DeprecationKeywords & { readonly 'x-ruleloom-replaced-by'?: string });

/** One path of the subject, or named paths. */
type ReferenceDocument = string | { readonly [part: string]: string };

interface EventDocument extends SchemaDocument, DeprecationKeywords {
  readonly 'x-ruleloom-event': string;
  readonly 'x-ruleloom-scope'?: string;
  readonly 'x-ruleloom-source'?: string;
  readonly 'x-ruleloom-published-at'?: string;
  readonly 'x-ruleloom-removed-at'?: string;
  readonly 'x-ruleloom-incompatible-changes'?: readonly {
    readonly path: string;
    readonly from: string;
    readonly to?: string;
    readonly replacedBy?: string;
    readonly source: string;
    readonly changedAt: string;
  }[];
  readonly 'x-ruleloom-contexts'?: {
    readonly [name: string]: {
      readonly title?: string;
      readonly description?: string;
      readonly 'x-ruleloom-provider'?: string;
      readonly 'x-ruleloom-referenced-by'?: ReferenceDocument;
    };
  };
  readonly 'x-ruleloom-subject'?: {
    readonly 'x-ruleloom-identity': ReferenceDocument;
    readonly 'x-ruleloom-provider'?: string;
  };
}

interface ContextDocument extends SchemaDocument {
  readonly 'x-ruleloom-context': string;
}

interface NamedDocument {
  readonly name: string;
  readonly label?: string;
  readonly description?: string;
}

interface VariableDocument extends NamedDocument {
  readonly previousState?: boolean;
  readonly schema?: SchemaDocument;
}

interface OperatorDocument extends NamedDocument {
  readonly minOperands?: number;
  readonly maxOperands?: number;
}

interface ActionDocument extends NamedDocument {
  readonly parameters?: SchemaDocument;
}

interface ProblemDocument {
  readonly kind: 'event' | 'context';
  readonly name: string;
  readonly message?: string;
  readonly scope?: string;
}
