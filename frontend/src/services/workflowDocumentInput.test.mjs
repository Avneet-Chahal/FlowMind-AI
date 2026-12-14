import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addDocumentFilesToWorkflowInput,
  fileToBase64,
  getDocumentParserInputMappings,
  setWorkflowInputPath,
} from './workflowDocumentInput.js';

test('reads configured and default document parser input mappings', () => {
  const mappings = getDocumentParserInputMappings(JSON.stringify({
    nodes: [
      { id: 'default-parser', type: 'document_parser', data: {} },
      {
        id: 'configured-parser',
        type: 'document-parser',
        data: { filenameField: 'uploads[0].filename', contentBase64Field: 'uploads[0].body' },
      },
    ],
  }));

  assert.deepEqual(mappings, [
    { nodeId: 'default-parser', filenameField: 'filename', contentBase64Field: 'contentBase64' },
    {
      nodeId: 'configured-parser',
      filenameField: 'uploads[0].filename',
      contentBase64Field: 'uploads[0].body',
    },
  ]);
});

test('maps document values into nested object and array input paths', () => {
  const input = { requestId: 'req-1' };
  setWorkflowInputPath(input, 'uploads[0].filename', 'guide.txt');
  setWorkflowInputPath(input, 'uploads[0].body', 'RmlsZSBjb250ZW50');

  assert.deepEqual(input, {
    requestId: 'req-1',
    uploads: [{ filename: 'guide.txt', body: 'RmlsZSBjb250ZW50' }],
  });
});

test('rejects invalid parser mappings and conflicting input paths', () => {
  assert.throws(
    () => getDocumentParserInputMappings('{"nodes":[{"id":"parse","type":"document_parser","data":{"filenameField":""}}]}'),
    /invalid filenameField mapping/,
  );
  assert.throws(
    () => setWorkflowInputPath({ upload: 'existing value' }, 'upload.filename', 'guide.txt'),
    /conflicts with existing data/,
  );
});

test('encodes the selected file bytes as Base64', async () => {
  const file = new File([new Uint8Array([0x46, 0x6c, 0x6f, 0x77])], 'guide.txt');
  assert.equal(await fileToBase64(file), 'Rmxvdw==');
});

test('adds the actual selected filename and Base64 content to mapped input paths', async () => {
  const file = new File([new Uint8Array([0x46, 0x6c, 0x6f, 0x77])], 'guide.txt');
  const input = { requestId: 'req-2' };
  await addDocumentFilesToWorkflowInput(
    input,
    [{
      nodeId: 'parser',
      filenameField: 'document.filename',
      contentBase64Field: 'document.contentBase64',
    }],
    { parser: file },
  );

  assert.deepEqual(input, {
    requestId: 'req-2',
    document: { filename: 'guide.txt', contentBase64: 'Rmxvdw==' },
  });
});
