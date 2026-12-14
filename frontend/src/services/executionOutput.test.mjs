import assert from 'node:assert/strict';
import test from 'node:test';

import { preserveExecutionOutput } from './executionOutput.js';

test('preserves primitive and structured top-level execution outputs', () => {
  for (const output of ['done', 0, false, ['item'], { result: 'ok' }]) {
    assert.deepEqual(preserveExecutionOutput(output), output);
  }
});

test('normalizes absent execution output to null', () => {
  assert.equal(preserveExecutionOutput(null), null);
  assert.equal(preserveExecutionOutput(undefined), null);
});
