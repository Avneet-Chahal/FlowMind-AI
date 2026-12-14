import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getWorkflowNodeTypeDisplayLabel,
  isSupportedWorkflowNodeType,
  normalizeWorkflowNodeType,
} from './workflowNodeTypes.js';

test('recognizes the backend-supported workflow node types', () => {
  for (const nodeType of [
    'trigger',
    'condition',
    'action',
    'ai_agent',
    'document_parser',
    'end',
  ]) {
    assert.equal(isSupportedWorkflowNodeType(nodeType), true, nodeType);
  }
});

test('does not classify unimplemented frontend node types as supported', () => {
  for (const nodeType of ['llm', 'retrieval', 'transformation']) {
    assert.equal(isSupportedWorkflowNodeType(nodeType), false, nodeType);
  }
});

test('preserves unknown node types instead of mapping them to action', () => {
  assert.equal(normalizeWorkflowNodeType('custom_processor'), 'custom_processor');
  assert.equal(normalizeWorkflowNodeType('AI-AGENT'), 'ai_agent');
});

test('labels unknown node types as unsupported and labels backend types correctly', () => {
  assert.equal(getWorkflowNodeTypeDisplayLabel('document_parser'), 'Document Parser');
  assert.equal(getWorkflowNodeTypeDisplayLabel('legacy_parser'),
    'Unsupported node type: legacy_parser');
});
