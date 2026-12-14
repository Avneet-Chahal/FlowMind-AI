export interface DocumentParserInputMapping {
  nodeId: string;
  filenameField: string;
  contentBase64Field: string;
}

export declare function addDocumentFilesToWorkflowInput(
  input: Record<string, unknown>,
  mappings: DocumentParserInputMapping[],
  files: Record<string, File>,
): Promise<Record<string, unknown>>;

export declare function getDocumentParserInputMappings(
  workflowDefinition: string | null | undefined,
): DocumentParserInputMapping[];

export declare function setWorkflowInputPath(
  input: Record<string, unknown>,
  path: string,
  value: unknown,
): Record<string, unknown>;

export declare function fileToBase64(file: File): Promise<string>;
