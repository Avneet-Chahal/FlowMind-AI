import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getExecutionFailureMessage,
  isTriggerTypeAvailable,
} from './workflowExecutionOutcome.js';

test('does not report a completed execution as a failure', () => {
  assert.equal(getExecutionFailureMessage('COMPLETED', null, 'Approval'), null);
});

test('uses the backend error for an unsuccessful execution', () => {
  assert.equal(
    getExecutionFailureMessage('FAILED', 'Condition node did not match a route', 'Approval'),
    'Condition node did not match a route',
  );
});

test('provides a status-based message when the backend has no error', () => {
  assert.equal(
    getExecutionFailureMessage('CANCELLED', null, 'Approval'),
    'Workflow "Approval" ended with status cancelled.',
  );
});

test('only enables manual workflow execution', () => {
  assert.equal(isTriggerTypeAvailable('manual'), true);
  assert.equal(isTriggerTypeAvailable('webhook'), false);
  assert.equal(isTriggerTypeAvailable('schedule'), false);
});
