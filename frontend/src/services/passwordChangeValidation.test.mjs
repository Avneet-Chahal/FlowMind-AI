import assert from 'node:assert/strict';
import test from 'node:test';

import { getPasswordChangeValidationError } from './passwordChangeValidation.js';

test('requires a current password', () => {
  assert.equal(
    getPasswordChangeValidationError('', 'long-new-password', 'long-new-password'),
    'Please enter your current password.',
  );
});

test('enforces the backend new-password length bounds', () => {
  assert.equal(
    getPasswordChangeValidationError('current', 'short', 'short'),
    'New password must be at least 8 characters long.',
  );
  assert.equal(
    getPasswordChangeValidationError('current', 'x'.repeat(129), 'x'.repeat(129)),
    'New password cannot exceed 128 characters.',
  );
});

test('requires matching confirmation and a different password', () => {
  assert.equal(
    getPasswordChangeValidationError('current-password', 'new-password', 'other-password'),
    'New passwords do not match.',
  );
  assert.equal(
    getPasswordChangeValidationError('same-password', 'same-password', 'same-password'),
    'New password must be different from the current password.',
  );
});

test('accepts a valid password change', () => {
  assert.equal(
    getPasswordChangeValidationError('current-password', 'new-password', 'new-password'),
    null,
  );
});
