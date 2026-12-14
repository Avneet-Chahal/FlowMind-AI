const supportedNodeTypes = new Set([
  'trigger',
  'condition',
  'action',
  'ai_agent',
  'document_parser',
  'end',
]);

const nodeTypeLabels = {
  trigger: 'Trigger',
  condition: 'Condition',
  action: 'Action',
  ai_agent: 'AI Agent',
  document_parser: 'Document Parser',
  end: 'End',
};

export function normalizeWorkflowNodeType(nodeType) {
  if (typeof nodeType !== 'string') return '';

  const normalizedType = nodeType.toLowerCase();
  if (normalizedType === 'ai-agent') return 'ai_agent';
  return supportedNodeTypes.has(normalizedType) ? normalizedType : nodeType;
}

export function isSupportedWorkflowNodeType(nodeType) {
  return typeof nodeType === 'string'
    && supportedNodeTypes.has(normalizeWorkflowNodeType(nodeType));
}

export function getWorkflowNodeTypeDisplayLabel(nodeType) {
  const normalizedType = normalizeWorkflowNodeType(nodeType);
  return nodeTypeLabels[normalizedType]
    || `Unsupported node type: ${nodeType || '(missing)'}`;
}
