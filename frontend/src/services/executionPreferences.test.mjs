import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createExecutionPreferencesPayload,
  EXECUTION_TIMEOUT_OPTIONS,
} from './executionPreferences.js';

test('builds a typed API payload from the selected retry and timeout settings', () => {
  assert.deepEqual(createExecutionPreferencesPayload(false, '120'), {
    autoRetry: false,
    defaultTimeoutSeconds: 120,
  });
});

test('accepts only timeout options supported by the backend', () => {
  assert.deepEqual(EXECUTION_TIMEOUT_OPTIONS, [30, 60, 120, 300]);
  assert.throws(() => createExecutionPreferencesPayload(true, '90'), /supported execution timeout/);
});
