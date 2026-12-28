import { expect, it } from 'vitest';
import {
  type CatalogDocument,
  findEvent,
  type IndexedRuleValidationResponse,
  type RuleDefinition,
  type RuleValidationResponse,
  readCatalog,
} from '../src/index.ts';
import sample from './fixtures/sample.json' with { type: 'json' };
import validateArray from './fixtures/validate-array.json' with { type: 'json' };
import validateSingle from './fixtures/validate-single.json' with { type: 'json' };

// Checked by `pnpm typecheck`: what RuleLoom really writes fits the types.
sample satisfies CatalogDocument;
validateSingle satisfies RuleValidationResponse;
validateArray satisfies IndexedRuleValidationResponse[];

const rule: RuleDefinition = {
  id: 'payment-reminder',
  name: 'Payment reminder',
  scope: 'orders',
  eventType: 'OrderPlaced',
  priority: 1,
  condition: {
    operator: 'and',
    operands: [
      { operator: 'eq', operands: [{ path: 'Status' }, { value: 'AwaitingPayment' }] },
      { operator: 'not', operands: [{ operator: 'eq', operands: [{ path: '@customer.Tier' }, { value: null }] }] },
    ],
  },
  actions: [
    {
      action: 'send-email',
      condition: { operator: 'gt', operands: [{ path: 'Total' }, { value: 100 }] },
      parameters: { to: { $path: '@customer.Email' }, subject: 'Your payment is due', tags: ['reminder', 1] },
      schedule: { mode: 'Advance', amount: 1, unit: 'Days', referencePath: 'PaymentDueAt' },
    },
    { action: 'loyalty-check', schedule: { mode: 'Immediate' } },
  ],
};

// @ts-expect-error A rule's condition is an operator, not a path.
({ ...rule, condition: { path: 'Active' } }) satisfies RuleDefinition;

// @ts-expect-error A delay needs an amount and a unit.
({ ...rule, actions: [{ action: 'notify', schedule: { mode: 'Delay' } }] }) satisfies RuleDefinition;

it("finds a rule's event from the rule itself", () => {
  expect(findEvent(readCatalog(sample), rule)?.label).toBe('Order placed');
});
