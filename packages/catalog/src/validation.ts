/** What `POST {prefix}/validate` returns for one rule. */
export interface RuleValidationResponse {
  /** The rule's id; left out when the rule couldn't be parsed. */
  readonly id?: string;
  /** Whether the rule could be parsed. One that couldn't has one error and wasn't checked against the catalog. */
  readonly parsed: boolean;
  /** Whether there are no errors; warnings don't make a rule invalid. */
  readonly isValid: boolean;
  readonly errors: readonly RuleValidationError[];
  readonly warnings: readonly RuleValidationError[];
}

/** One rule's result when an array of rules was posted: the endpoint then returns an array of these, in order. */
export interface IndexedRuleValidationResponse extends RuleValidationResponse {
  /** The rule's index in the posted array. */
  readonly index: number;
}

/** One problem, an error or a warning. */
export interface RuleValidationError {
  /** The JSONPath of the problem in its rule, e.g. `$.condition.operands[1]`; also for a rule of an array. */
  readonly path: string;
  readonly message: string;
}
