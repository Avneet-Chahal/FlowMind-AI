package com.flowmind.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.exception.BadRequestException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class WorkflowDefinitionValidatorTest {
    private final WorkflowDefinitionValidator validator =
            new WorkflowDefinitionValidator(new ObjectMapper());

    @Test
    void acceptsSupportedGraph() {
        String definition = """
                {
                  "nodes": [
                    {"id":"trigger","type":"trigger","data":{}},
                    {"id":"check","type":"condition","data":{"field":"approved","operator":"equals","value":"true"}},
                    {"id":"action","type":"action","data":{"field":"status","value":"done"}},
                    {"id":"end","type":"end","data":{}}
                  ],
                  "edges": [
                    {"source":"trigger","target":"check"},
                    {"source":"check","target":"action","sourceHandle":"true"},
                    {"source":"check","target":"end","sourceHandle":"false"},
                    {"source":"action","target":"end"}
                  ]
                }
                """;

        assertDoesNotThrow(() -> validator.parseAndValidate(definition));
    }

    @Test
    void acceptsDocumentParserNode() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"parse","type":"document_parser","data":{}},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"parse"},
                  {"source":"parse","target":"end"}
                ]}
                """;

        assertDoesNotThrow(() -> validator.parseAndValidate(definition));
    }

    @Test
    void acceptsEveryCanonicalBackendNodeType() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"condition","type":"condition","data":{
                    "field":"approved","operator":"equals","value":true
                  }},
                  {"id":"action","type":"action","data":{"field":"status","value":"done"}},
                  {"id":"agent","type":"ai_agent","data":{"message":"Summarize"}},
                  {"id":"parser","type":"document_parser","data":{}},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"condition"},
                  {"source":"condition","target":"action","sourceHandle":"true"},
                  {"source":"condition","target":"action","sourceHandle":"false"},
                  {"source":"action","target":"agent"},
                  {"source":"agent","target":"parser"},
                  {"source":"parser","target":"end"}
                ]}
                """;

        assertDoesNotThrow(() -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsLegacyFrontendOnlyNodeTypes() {
        for (String type : List.of("llm", "retrieval", "transformation")) {
            String definition = """
                    {"nodes":[
                      {"id":"trigger","type":"trigger"},
                      {"id":"unsupported","type":"%s"},
                      {"id":"end","type":"end"}
                    ],"edges":[
                      {"source":"trigger","target":"unsupported"},
                      {"source":"unsupported","target":"end"}
                    ]}
                    """.formatted(type);

            assertThrows(
                    BadRequestException.class,
                    () -> validator.parseAndValidate(definition),
                    type
            );
        }
    }

    @Test
    void rejectsCycle() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"action","type":"action","data":{"field":"status","value":"done"}},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"action"},
                  {"source":"action","target":"trigger"},
                  {"source":"action","target":"end"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsUnknownNodeType() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"unknown","type":"database"},
                  {"id":"end","type":"end"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsMissingEnd() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"action","type":"action","data":{"field":"status","value":"done"}}
                ],"edges":[{"source":"trigger","target":"action"}]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsExecutablePathThatStopsBeforeEnd() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"action","type":"action","data":{"field":"status","value":"done"}},
                  {"id":"end","type":"end"}
                ],"edges":[{"source":"trigger","target":"action"}]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsConditionWithUnmatchedOutcome() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"check","type":"condition","data":{
                    "field":"approved","operator":"equals","value":true
                  }},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"check"},
                  {"source":"check","target":"end","sourceHandle":"true"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsConditionBranchThatDoesNotReachEnd() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"check","type":"condition","data":{
                    "field":"approved","operator":"equals","value":true
                  }},
                  {"id":"action","type":"action","data":{"field":"status","value":"done"}},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"check"},
                  {"source":"check","target":"end","sourceHandle":"true"},
                  {"source":"check","target":"action","sourceHandle":"false"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsBlankOrEmptyWorkflowDefinitions() {
        for (String definition : List.of("", "   ", "{}", "{\"nodes\":[]}")) {
            assertThrows(
                    BadRequestException.class,
                    () -> validator.parseAndValidate(definition),
                    String.valueOf(definition)
            );
        }
        assertThrows(BadRequestException.class, () -> validator.parseAndValidate(null));
    }

    @Test
    void rejectsActionWithoutSupportedConfiguration() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"action","type":"action","data":{}},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"action"},
                  {"source":"action","target":"end"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsAiAgentWithoutMessageOrPrompt() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"agent","type":"ai_agent","data":{}},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"agent"},
                  {"source":"agent","target":"end"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsConditionWithoutValueOrBothRoutes() {
        String missingValue = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"check","type":"condition","data":{"field":"approved"}},
                  {"id":"yes","type":"end"},
                  {"id":"no","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"check"},
                  {"source":"check","target":"yes","sourceHandle":"true"},
                  {"source":"check","target":"no","sourceHandle":"false"}
                ]}
                """;
        String missingRoute = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"check","type":"condition","data":{
                    "field":"approved","operator":"equals","value":true
                  }},
                  {"id":"yes","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"check"},
                  {"source":"check","target":"yes"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(missingValue));
        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(missingRoute));
    }

    @Test
    void doesNotAllowOneConditionEdgeToRepresentBothRoutes() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"check","type":"condition","data":{
                    "field":"approved","operator":"equals","value":true
                  }},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"check"},
                  {"source":"check","target":"end","sourceHandle":"true","label":"false"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }

    @Test
    void rejectsInvalidDocumentParserInputMappings() {
        String definition = """
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"parse","type":"document_parser","data":{
                    "filenameField":"upload.file",
                    "contentBase64Field":"upload.file"
                  }},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"parse"},
                  {"source":"parse","target":"end"}
                ]}
                """;

        assertThrows(BadRequestException.class,
                () -> validator.parseAndValidate(definition));
    }
}
