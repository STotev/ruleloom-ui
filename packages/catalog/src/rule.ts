/** Any JSON value. */
export type JsonValue =
  string | number | boolean | null | readonly JsonValue[] | { readonly [name: string]: JsonValue };

/** A rule as JSON: a named condition on one event type, with the actions to take when the condition holds. */
export interface RuleDefinition {
  /** Identifies the rule in results and scheduled actions; keep it stable. */
  readonly id: string;
  readonly name: string;
  /** Matched ignoring case. */
  readonly eventType: string;
  /** The service or module whose events the rule is for; leave it out for events without a scope. */
  readonly scope?: string;
  /** A whole number; rules with a higher priority run first. 0 when left out. */
  readonly priority?: number;
  /** A rule's condition is always an operator; paths and values are its operands. */
  readonly condition: OperatorCondition;
  readonly actions?: readonly ActionDefinition[];
}

/** A node of a condition tree: exactly one of `operator`, `path` or `value`. */
export type ConditionNode = OperatorCondition | PathOperand | ValueOperand;

export interface OperatorCondition {
  /** An operator's name, matched ignoring case. */
  readonly operator: string;
  readonly operands?: readonly ConditionNode[];
}

export interface PathOperand {
  /** Where the value is read, e.g. `Total`, `$previous.Status` or `@customer.Tier`. */
  readonly path: string;
}

export interface ValueOperand {
  readonly value: JsonValue;
}

export interface ActionDefinition {
  /** An action's name, matched ignoring case. */
  readonly action: string;
  /** Checked after the rule's own condition. */
  readonly condition?: OperatorCondition;
  readonly parameters?: { readonly [name: string]: ParameterValue };
  /** Without one, the action runs immediately. */
  readonly schedule?: ActionSchedule;
}

/** What a rule gives an action: a value, or a path read when the action runs. */
export type ParameterValue = JsonValue | PathParameter;

/** A path as a parameter's whole value. It can't have other keys, or sit inside a value. */
export interface PathParameter {
  readonly $path: string;
}

/** When an action runs. */
export type ActionSchedule =
  | { readonly mode?: 'Immediate' }
  | {
      /** `Delay` runs the action after the reference, `Advance` before it. */
      readonly mode: 'Delay' | 'Advance';
      /** A whole number of units. */
      readonly amount: number;
      readonly unit: ScheduleUnit;
      /** A path to the date or date-time to count from; now when left out. */
      readonly referencePath?: string;
    };

/** `Days` are calendar days in the catalog's time zone; the others are elapsed time. */
export type ScheduleUnit = 'Seconds' | 'Minutes' | 'Hours' | 'Days';
