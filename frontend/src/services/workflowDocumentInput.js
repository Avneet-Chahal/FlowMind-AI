const inputPathPattern = /^(?:[^.\s\x5B\x5D]+|\x5B\d+\x5D)(?:\.(?:[^.\s\x5B\x5D]+)|\x5B\d+\x5D)*$/;

function pathTokens(path) {
  if (typeof path !== 'string' || !inputPathPattern.test(path)) {
    throw new Error(`Invalid document input path: ${String(path)}`);
  }
  return Array.from(path.matchAll(/\[(\d+)\]|([^.[\]]+)/g), (match) => ({
    key: match[1] ?? match[2],
    isIndex: match[1] !== undefined,
  }));
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function configuredInputPath(data, field, fallback, nodeId) {
  const value = Object.prototype.hasOwnProperty.call(data, field) ? data[field] : fallback;
  try {
    pathTokens(value);
  } catch {
    throw new Error(`Document parser node "${nodeId}" has an invalid ${field} mapping.`);
  }
  return value;
}

export function getDocumentParserInputMappings(workflowDefinition) {
  if (!workflowDefinition) return [];

  let definition;
  try {
    definition = JSON.parse(workflowDefinition);
  } catch {
    throw new Error('Workflow definition is not valid JSON.');
  }
  if (!definition || typeof definition !== 'object' || !Array.isArray(definition.nodes)) {
    throw new Error('Workflow definition must contain a nodes array.');
  }

  return definition.nodes
    .filter((node) => {
      const type = typeof node?.type === 'string'
        ? node.type
        : typeof node?.nodeType === 'string'
          ? node.nodeType
          : '';
      return type.toLowerCase().replaceAll('-', '_') === 'document_parser';
    })
    .map((node) => {
      const nodeId = typeof node.id === 'string' && node.id
        ? node.id
        : 'unnamed document parser';
      const data = node.data;
      if (!isRecord(data)) {
        throw new Error(`Document parser node "${nodeId}" requires a data object.`);
      }

      const filenameField = configuredInputPath(data, 'filenameField', 'filename', nodeId);
      const contentBase64Field = configuredInputPath(
        data,
        'contentBase64Field',
        'contentBase64',
        nodeId,
      );
      if (filenameField === contentBase64Field) {
        throw new Error(
          `Document parser node "${nodeId}" must use different filename and Base64 input mappings.`,
        );
      }
      return { nodeId, filenameField, contentBase64Field };
    });
}

export function setWorkflowInputPath(input, path, value) {
  const tokens = pathTokens(path);
  let current = input;

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    const isLast = index === tokens.length - 1;
    if (Array.isArray(current)) {
      if (!/^\d+$/.test(token.key)) {
        throw new Error(`Input path conflicts with an array at "${token.key}".`);
      }
      const arrayIndex = Number(token.key);
      if (arrayIndex > current.length) {
        throw new Error(`Input path skips an array index at "${token.key}".`);
      }
      if (isLast) {
        current[arrayIndex] = value;
        return input;
      }
      let next = current[arrayIndex];
      if (next === undefined) {
        next = tokens[index + 1].isIndex ? [] : {};
        current[arrayIndex] = next;
      }
      if (tokens[index + 1].isIndex ? !Array.isArray(next) : !isRecord(next)) {
        throw new Error(`Input path conflicts with existing data at "${token.key}".`);
      }
      current = next;
      continue;
    }

    if (!isRecord(current)) {
      throw new Error(`Input path conflicts with existing data at "${token.key}".`);
    }
    if (isLast) {
      current[token.key] = value;
      return input;
    }
    let next = current[token.key];
    if (next === undefined) {
      next = tokens[index + 1].isIndex ? [] : {};
      current[token.key] = next;
    }
    if (tokens[index + 1].isIndex ? !Array.isArray(next) : !isRecord(next)) {
      throw new Error(`Input path conflicts with existing data at "${token.key}".`);
    }
    current = next;
  }

  return input;
}

export async function addDocumentFilesToWorkflowInput(input, mappings, files) {
  const mappedPaths = new Set();
  for (const mapping of mappings) {
    const file = files[mapping.nodeId];
    if (!file) {
      throw new Error(`Select a document for document parser "${mapping.nodeId}".`);
    }

    for (const path of [mapping.filenameField, mapping.contentBase64Field]) {
      if (mappedPaths.has(path)) {
        throw new Error(`Multiple document parser nodes use the input path "${path}".`);
      }
      mappedPaths.add(path);
    }
    setWorkflowInputPath(input, mapping.filenameField, file.name);
    setWorkflowInputPath(input, mapping.contentBase64Field, await fileToBase64(file));
  }
  return input;
}

export async function fileToBase64(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length === 0) throw new Error('The selected document is empty.');

  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}
