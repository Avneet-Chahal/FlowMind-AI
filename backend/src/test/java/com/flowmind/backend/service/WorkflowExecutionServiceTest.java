package com.flowmind.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.model.WorkflowExecution;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;

import java.net.InetSocketAddress;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class WorkflowExecutionServiceTest {

    @Test
    void documentParserUsesHttp11WithoutUpgradeRequest() throws Exception {
        HttpServer parserServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        AtomicReference<String> requestProtocol = new AtomicReference<>();
        AtomicReference<String> upgradeHeader = new AtomicReference<>();
        parserServer.createContext("/ai/rag/documents/parse", exchange -> {
            requestProtocol.set(exchange.getProtocol());
            upgradeHeader.set(exchange.getRequestHeaders().getFirst("Upgrade"));
            byte[] body = "{\"detail\":\"Authentication required\"}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(401, body.length);
            try (var responseBody = exchange.getResponseBody()) {
                responseBody.write(body);
            }
        });
        parserServer.start();

        try {
            WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
            when(repository.save(any(WorkflowExecution.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));
            WorkflowExecutionService service = new WorkflowExecutionService(
                    repository,
                    new WorkflowDefinitionValidator(new ObjectMapper()),
                    new ObjectMapper(),
                    new UrlSafetyValidator(),
                    "http://127.0.0.1:" + parserServer.getAddress().getPort(),
                    30,
                    120,
                    3,
                    1
            );
            User user = User.builder().id(UUID.randomUUID()).build();
            Workflow workflow = Workflow.builder()
                    .id(UUID.randomUUID())
                    .user(user)
                    .name("Parser HTTP protocol")
                    .workflowDefinition("""
                            {"nodes":[
                              {"id":"trigger","type":"trigger"},
                              {"id":"parse","type":"document_parser","data":{}},
                              {"id":"end","type":"end"}
                            ],"edges":[
                              {"source":"trigger","target":"parse"},
                              {"source":"parse","target":"end"}
                            ]}
                            """)
                    .build();

            var result = service.execute(
                    workflow,
                    user.getId(),
                    Map.of("filename", "document.txt", "contentBase64", "VGVzdCBjb250ZW50"),
                    "manual",
                    "Bearer test-token"
            );

            assertEquals("failed", result.status());
            assertEquals(
                    "Document parser node failed with status 401: Authentication required",
                    result.error()
            );
            assertEquals("HTTP/1.1", requestProtocol.get());
            assertNull(upgradeHeader.get());
        } finally {
            parserServer.stop(0);
        }
    }

    @Test
    void aiAgentUsesHttp11WithExpectedEndpointPayloadAndAuthorization() throws Exception {
        HttpServer aiServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        ObjectMapper objectMapper = new ObjectMapper();
        AtomicReference<String> requestProtocol = new AtomicReference<>();
        AtomicReference<String> upgradeHeader = new AtomicReference<>();
        AtomicReference<String> requestPath = new AtomicReference<>();
        AtomicReference<String> authorization = new AtomicReference<>();
        AtomicReference<String> requestBody = new AtomicReference<>();
        aiServer.createContext("/ai/agents/execute", exchange -> {
            requestProtocol.set(exchange.getProtocol());
            upgradeHeader.set(exchange.getRequestHeaders().getFirst("Upgrade"));
            requestPath.set(exchange.getRequestURI().getPath());
            authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
            requestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] body = "{\"detail\":\"The bearer token is invalid or expired\"}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(401, body.length);
            try (var responseBody = exchange.getResponseBody()) {
                responseBody.write(body);
            }
        });
        aiServer.start();

        try {
            WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
            when(repository.save(any(WorkflowExecution.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));
            WorkflowExecutionService service = new WorkflowExecutionService(
                    repository,
                    new WorkflowDefinitionValidator(objectMapper),
                    objectMapper,
                    new UrlSafetyValidator(),
                    "http://127.0.0.1:" + aiServer.getAddress().getPort(),
                    30,
                    120,
                    3,
                    1
            );
            User user = User.builder().id(UUID.randomUUID()).build();
            Workflow workflow = Workflow.builder()
                    .id(UUID.randomUUID())
                    .user(user)
                    .name("Agent HTTP protocol")
                    .workflowDefinition("""
                            {"nodes":[
                              {"id":"trigger","type":"trigger"},
                              {"id":"agent","type":"ai_agent","data":{
                                "message":"Summarize this document"
                              }},
                              {"id":"end","type":"end"}
                            ],"edges":[
                              {"source":"trigger","target":"agent"},
                              {"source":"agent","target":"end"}
                            ]}
                            """)
                    .build();

            var result = service.execute(
                    workflow,
                    user.getId(),
                    Map.of(),
                    "manual",
                    "Bearer test-token"
            );

            assertEquals("failed", result.status());
            assertEquals(
                    "AI agent node failed with status 401: The Bearer [REDACTED] is invalid or expired",
                    result.error()
            );
            assertEquals("HTTP/1.1", requestProtocol.get());
            assertNull(upgradeHeader.get());
            assertEquals("/ai/agents/execute", requestPath.get());
            assertEquals("Bearer test-token", authorization.get());
            var payload = objectMapper.readTree(requestBody.get());
            assertEquals("Summarize this document", payload.path("message").asText());
            assertEquals("workflow-agent", payload.path("agent_id").asText());
            assertEquals("Workflow Agent", payload.path("agent_name").asText());
            assertTrue(payload.path("enabled_tools").isArray());
            assertTrue(payload.path("history").isArray());
        } finally {
            aiServer.stop(0);
        }
    }

    @Test
    void sanitizesSensitiveValuesFromAiAgentUpstreamErrors() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(400);
        when(response.body()).thenReturn("""
                {"detail":"Rejected message: Summarize confidential notes; Authorization: Bearer test-token; X-API-Key: secret-api-key"}
                """);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1,
                httpClient
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Sanitize agent diagnostics")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"agent","type":"ai_agent","data":{
                            "message":"Summarize confidential notes"
                          }},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"agent"},
                          {"source":"agent","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of(),
                "manual",
                "Bearer test-token"
        );

        assertEquals("failed", result.status());
        assertTrue(result.error().startsWith("AI agent node failed with status 400: "));
        assertEquals(result.error(), result.nodeResults().get(1).error());
        assertFalse(result.error().contains("Summarize confidential notes"));
        assertFalse(result.error().contains("test-token"));
        assertFalse(result.error().contains("secret-api-key"));
        assertTrue(result.error().contains("message: [REDACTED]"));
        assertTrue(result.error().contains("Authorization: [REDACTED]"));
        assertTrue(result.error().contains("X-API-Key: [REDACTED]"));
    }

    @Test
    void executesTriggerConditionActionAndEndInOrder() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );

        User user = User.builder().id(UUID.randomUUID()).name("Test").email("test@example.com").build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Approval")
                .triggerType("manual")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger","data":{}},
                          {"id":"check","type":"condition","data":{"field":"approved","operator":"equals","value":"true"}},
                          {"id":"action","type":"action","data":{"field":"status","value":"done"}},
                          {"id":"end","type":"end","data":{}}
                        ],"edges":[
                          {"source":"trigger","target":"check"},
                          {"source":"check","target":"action","sourceHandle":"true"},
                          {"source":"check","target":"end","sourceHandle":"false"},
                          {"source":"action","target":"end"}
                        ]}
                        """)
                .status(Workflow.Status.ACTIVE)
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of("approved", true),
                "manual",
                "Bearer test-token"
        );

        assertEquals("completed", result.status(), result.error());
        assertEquals(4, result.nodeResults().size());
        assertEquals("trigger", result.nodeResults().get(0).nodeId());
        assertEquals("condition", result.nodeResults().get(1).nodeType());
        assertEquals("action", result.nodeResults().get(2).nodeType());
        assertEquals("end", result.nodeResults().get(3).nodeType());
        verify(repository, atLeastOnce()).save(any(WorkflowExecution.class));
    }

    @Test
    void recordsFailedExecutionForUnsupportedRuntimeNode() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Broken")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"end","type":"end"}
                        ],"edges":[{"source":"trigger","target":"end"}]}
                        """)
                .build();

        var result = service.execute(workflow, user.getId(), Map.of(), "manual", "");

        assertEquals("completed", result.status(), result.error());
        assertEquals(2, result.nodeResults().size());
    }

    @SuppressWarnings("unchecked")
    @Test
    void parsesWorkflowInputAndPassesExtractedDocumentToNextNode() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("""
                {"filename":"guide.txt","text":"Extracted from the uploaded file.",
                 "pages":[{"page":null,"text":"Extracted from the uploaded file."}],"page_count":1}
                """);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1,
                httpClient
        );

        User user = User.builder().id(UUID.randomUUID()).name("Test").email("test@example.com").build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Parse document")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"parse","type":"document_parser","data":{
                            "filenameField":"upload.filename",
                            "contentBase64Field":"upload.contentBase64"
                          }},
                          {"id":"action","type":"action","data":{
                            "field":"summary","value":"{{text}}"
                          }},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"parse"},
                          {"source":"parse","target":"action"},
                          {"source":"action","target":"end"}
                        ]}
                        """)
                .status(Workflow.Status.ACTIVE)
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of("upload", Map.of(
                        "filename", "guide.txt",
                        "contentBase64", "RXh0cmFjdGVkIGZyb20gdGhlIHVwbG9hZGVkIGZpbGUu"
                )),
                "manual",
                "Bearer test-token"
        );

        assertEquals("completed", result.status(), result.error());
        assertEquals(4, result.nodeResults().size());
        assertEquals("document_parser", result.nodeResults().get(1).nodeType());
        assertEquals("Extracted from the uploaded file.",
                ((Map<?, ?>) result.nodeResults().get(1).output()).get("text"));
        assertEquals("Extracted from the uploaded file.",
                ((Map<?, ?>) result.output()).get("summary"));
        assertEquals("completed", result.nodeResults().get(1).status());
        verify(httpClient).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
        verify(repository, atLeastOnce()).save(any(WorkflowExecution.class));
    }

    @Test
    void traversesJavaListsInNestedInputPaths() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Read nested array item")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"action","type":"action","data":{
                            "field":"selectedName","value":"{{records[1].name}}"
                          }},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"action"},
                          {"source":"action","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of("records", List.of(
                        Map.of("name", "First"),
                        Map.of("name", "Second")
                )),
                "manual",
                ""
        );

        assertEquals("completed", result.status(), result.error());
        assertEquals("Second", ((Map<?, ?>) result.output()).get("selectedName"));
    }

    @Test
    void preservesScalarActionContextWhenSettingAnotherField() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Preserve scalar context")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"scalar","type":"action","data":{"output":"initial value"}},
                          {"id":"update","type":"action","data":{"field":"status","value":"done"}},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"scalar"},
                          {"source":"scalar","target":"update"},
                          {"source":"update","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(workflow, user.getId(), Map.of(), "manual", "");

        assertEquals("completed", result.status(), result.error());
        Map<?, ?> output = (Map<?, ?>) result.output();
        assertEquals("initial value", output.get("value"));
        assertEquals("done", output.get("status"));
    }

    @SuppressWarnings("unchecked")
    @Test
    void preservesStructuredAiAgentOutputAndMetadata() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("""
                {
                  "answer":"Grounded answer",
                  "agent_id":"agent-1",
                  "session_id":"session-1",
                  "sources":[{
                    "document_id":"doc-1","document_name":"guide.txt",
                    "chunk_index":2,"page":1,"reference":"Relevant text",
                    "relevance_score":0.91
                  }],
                  "tools_executed":[{"name":"knowledge_search","query":"topic"}],
                  "execution_steps":[
                    {"node":"tool","status":"completed","description":"Searched sources",
                     "tool_name":"knowledge_search"}
                  ],
                  "timestamp":"2026-01-01T00:00:00Z"
                }
                """);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1,
                httpClient
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Keep agent metadata")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"agent","type":"ai_agent","data":{"message":"Find the answer"}},
                          {"id":"action","type":"action","data":{
                            "field":"summary","value":"{{answer}}"
                          }},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"agent"},
                          {"source":"agent","target":"action"},
                          {"source":"action","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(workflow, user.getId(), Map.of(), "manual", "Bearer test-token");

        assertEquals("completed", result.status(), result.error());
        Map<?, ?> output = (Map<?, ?>) result.output();
        assertEquals("Grounded answer", output.get("answer"));
        assertEquals("Grounded answer", output.get("summary"));
        assertEquals("agent-1", output.get("agent_id"));
        assertEquals("doc-1", ((Map<?, ?>) ((List<?>) output.get("sources")).get(0))
                .get("document_id"));
        assertEquals("knowledge_search", ((Map<?, ?>) ((List<?>) output.get("tools_executed")).get(0))
                .get("name"));
        assertEquals("tool", ((Map<?, ?>) ((List<?>) output.get("execution_steps")).get(0))
                .get("node"));
        verify(httpClient).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }

    @Test
    void customerSupportWorkflowPassesWebhookDataAndRoutesNotificationSafely() throws Exception {
        HttpServer aiServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        ObjectMapper objectMapper = new ObjectMapper();
        List<String> agentRequests = new ArrayList<>();
        List<String> answers = List.of(
                """
                {"intent":"replacement_request","issue":"damaged_product","priority":"high",
                 "customer_id":"CUST-001","order_id":"ORD-1024"}
                """.replaceAll("\\s+", " ").trim(),
                """
                {"intent":"delivery_question","issue":"delivery_status","priority":"low",
                 "customer_id":"CUST-001","order_id":"ORD-1024"}
                """.replaceAll("\\s+", " ").trim()
        );
        aiServer.createContext("/ai/agents/execute", exchange -> {
            agentRequests.add(new String(
                    exchange.getRequestBody().readAllBytes(),
                    StandardCharsets.UTF_8
            ));
            byte[] body = objectMapper.writeValueAsBytes(Map.of(
                    "answer",
                    answers.get(agentRequests.size() - 1)
            ));
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            try (var responseBody = exchange.getResponseBody()) {
                responseBody.write(body);
            }
        });
        aiServer.start();

        try {
            WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
            when(repository.save(any(WorkflowExecution.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));
            WorkflowExecutionService service = new WorkflowExecutionService(
                    repository,
                    new WorkflowDefinitionValidator(objectMapper),
                    objectMapper,
                    new UrlSafetyValidator(),
                    "http://127.0.0.1:" + aiServer.getAddress().getPort(),
                    30,
                    120,
                    3,
                    1
            );
            User user = User.builder().id(UUID.randomUUID()).name("Support User").build();
            Workflow workflow = Workflow.builder()
                    .id(UUID.randomUUID())
                    .user(user)
                    .name("Customer Support Automation")
                    .workflowDefinition("""
                            {
                              "nodes": [
                                {"id":"trigger-1","type":"trigger","name":"New Support Request",
                                 "config":{"triggerType":"webhook","method":"POST","path":"/support/new-ticket"}},
                                {"id":"node-2","type":"ai_agent","name":"Analyze Customer Query",
                                 "config":{"task":"Identify customer issue, intent and priority",
                                           "model":"gemini-2.5-flash"}},
                                {"id":"node-3","type":"condition","name":"Check Priority",
                                 "config":{"condition":"priority == high"}},
                                {"id":"node-4","type":"notification","name":"Notify Support Team",
                                 "config":{"channel":"email",
                                           "message":"High priority support ticket received"}},
                                {"id":"node-5","type":"end","name":"Complete Workflow","config":{}}
                              ],
                              "edges": [
                                {"source":"trigger-1","target":"node-2"},
                                {"source":"node-2","target":"node-3"},
                                {"source":"node-3","target":"node-4"},
                                {"source":"node-4","target":"node-5"}
                              ]
                            }
                            """)
                    .build();

            Map<String, Object> damagedProductRequest = Map.of(
                    "customer_id", "CUST-001",
                    "customer_name", "Rahul",
                    "message", "I received a damaged product and want a replacement",
                    "order_id", "ORD-1024"
            );
            var highPriorityResult = service.execute(
                    workflow,
                    user.getId(),
                    damagedProductRequest,
                    "webhook",
                    "Bearer test-token"
            );

            assertEquals("failed", highPriorityResult.status());
            assertEquals("Notification endpoint not configured", highPriorityResult.error());
            assertEquals(4, highPriorityResult.nodeResults().size());
            assertEquals("trigger-1", highPriorityResult.nodeResults().get(0).nodeId());
            assertEquals("completed", highPriorityResult.nodeResults().get(0).status());
            assertEquals(damagedProductRequest, highPriorityResult.nodeResults().get(0).output());

            var agentNode = highPriorityResult.nodeResults().get(1);
            assertEquals("node-2", agentNode.nodeId());
            assertEquals("completed", agentNode.status());
            assertEquals(damagedProductRequest, agentNode.input());
            Map<?, ?> agentOutput = (Map<?, ?>) agentNode.output();
            assertEquals("high", agentOutput.get("priority"));
            assertEquals("damaged_product", agentOutput.get("issue"));
            assertEquals("CUST-001", agentOutput.get("customer_id"));
            assertEquals("ORD-1024", agentOutput.get("order_id"));
            assertEquals("high", ((Map<?, ?>) highPriorityResult.nodeResults().get(2).input())
                    .get("priority"));

            var notificationNode = highPriorityResult.nodeResults().get(3);
            assertEquals("node-4", notificationNode.nodeId());
            assertEquals("notification", notificationNode.nodeType());
            assertEquals("failed", notificationNode.status());
            assertEquals("Notification endpoint not configured", notificationNode.error());

            var aiRequest = objectMapper.readTree(agentRequests.get(0));
            assertEquals(
                    "Identify customer issue, intent and priority",
                    aiRequest.path("message").asText()
            );
            assertTrue(aiRequest.path("instructions").asText().contains("customer_id"));
            assertTrue(aiRequest.path("history").isArray());
            assertEquals(1, aiRequest.path("history").size());
            String inputContext = aiRequest.path("history").get(0).path("content").asText();
            assertTrue(inputContext.contains("CUST-001"));
            assertTrue(inputContext.contains("Rahul"));
            assertTrue(inputContext.contains("damaged product"));
            assertTrue(inputContext.contains("ORD-1024"));

            var lowPriorityResult = service.execute(
                    workflow,
                    user.getId(),
                    Map.of(
                            "customer_id", "CUST-001",
                            "customer_name", "Rahul",
                            "message", "Could you share the delivery status?",
                            "order_id", "ORD-1024"
                    ),
                    "webhook",
                    "Bearer test-token"
            );

            assertEquals("completed", lowPriorityResult.status(), lowPriorityResult.error());
            assertEquals(4, lowPriorityResult.nodeResults().size());
            assertEquals("node-5", lowPriorityResult.nodeResults().get(3).nodeId());
            assertTrue(lowPriorityResult.nodeResults().stream()
                    .noneMatch(node -> "node-4".equals(node.nodeId())));
            assertEquals(2, agentRequests.size());
            verify(repository, atLeastOnce()).save(any(WorkflowExecution.class));
        } finally {
            aiServer.stop(0);
        }
    }

    @Test
    void storesDocumentParserOutputAtConfiguredFieldWithoutDroppingInputContext() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("""
                {"filename":"guide.txt","text":"Parsed content","page_count":1}
                """);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1,
                httpClient
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Keep parser context")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"parse","type":"document_parser","data":{
                            "filenameField":"upload.filename",
                            "contentBase64Field":"upload.contentBase64",
                            "outputField":"parsedDocument"
                          }},
                          {"id":"action","type":"action","data":{
                            "field":"summary","value":"{{parsedDocument.text}}"
                          }},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"parse"},
                          {"source":"parse","target":"action"},
                          {"source":"action","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of(
                        "requestId", "request-1",
                        "upload", Map.of(
                                "filename", "guide.txt",
                                "contentBase64", "RXh0cmFjdGVk"
                        )
                ),
                "manual",
                "Bearer test-token"
        );

        assertEquals("completed", result.status(), result.error());
        Map<?, ?> output = (Map<?, ?>) result.output();
        assertEquals("request-1", output.get("requestId"));
        assertTrue(output.containsKey("upload"));
        assertEquals("Parsed content", ((Map<?, ?>) output.get("parsedDocument")).get("text"));
        assertEquals("Parsed content", output.get("summary"));
        verify(httpClient).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }

    @SuppressWarnings("unchecked")
    @Test
    void persistsDocumentParserFailureOnExecutionAndNodeResult() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(422);
        when(response.body()).thenReturn(
                "{\"detail\":\"Only PDF and TXT documents are supported\"}");
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1,
                httpClient
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Invalid document")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"parse","type":"document_parser","data":{}},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"parse"},
                          {"source":"parse","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of("filename", "broken.pdf", "contentBase64", "bm90IGEgcGRm"),
                "manual",
                "Bearer test-token"
        );

        assertEquals("failed", result.status());
        assertEquals(
                "Document parser node failed with status 422: Only PDF and TXT documents are supported",
                result.error()
        );
        assertEquals("failed", result.nodeResults().get(1).status());
        assertEquals(result.error(), result.nodeResults().get(1).error());
        verify(repository, atLeastOnce()).save(any(WorkflowExecution.class));
    }

    @Test
    void sanitizesSensitiveValuesFromDocumentParserUpstreamErrors() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(400);
        when(response.body()).thenReturn("""
                {"detail":"Rejected content_base64=bm90IGEgcGRm; Authorization: Bearer test-token; X-API-Key: secret-api-key"}
                """);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1,
                httpClient
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Sanitize parser diagnostics")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"parse","type":"document_parser","data":{}},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"parse"},
                          {"source":"parse","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of("filename", "broken.pdf", "contentBase64", "bm90IGEgcGRm"),
                "manual",
                "Bearer test-token"
        );

        assertEquals("failed", result.status());
        assertTrue(result.error().startsWith("Document parser node failed with status 400: "));
        assertEquals(result.error(), result.nodeResults().get(1).error());
        assertFalse(result.error().contains("bm90IGEgcGRm"));
        assertFalse(result.error().contains("test-token"));
        assertFalse(result.error().contains("secret-api-key"));
        assertTrue(result.error().contains("content_base64=[REDACTED]"));
        assertTrue(result.error().contains("Authorization: [REDACTED]"));
        assertTrue(result.error().contains("X-API-Key: [REDACTED]"));
    }

    @Test
    void failsDocumentParserWhenMappedInputIsMissing() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        HttpClient httpClient = mock(HttpClient.class);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1,
                httpClient
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Missing document content")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"parse","type":"document_parser","data":{
                            "filenameField":"upload.filename",
                            "contentBase64Field":"upload.contentBase64"
                          }},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"parse"},
                          {"source":"parse","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of("upload", Map.of("filename", "guide.txt")),
                "manual",
                "Bearer test-token"
        );

        assertEquals("failed", result.status());
        assertEquals(
                "Document parser input requires Base64 document content",
                result.error()
        );
        assertEquals("failed", result.nodeResults().get(1).status());
        verifyNoInteractions(httpClient);
    }

    @Test
    void failsExecutionWhenConditionHasNoMatchingRuntimeRoute() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        ObjectMapper objectMapper = new ObjectMapper();
        WorkflowDefinitionValidator validator = mock(WorkflowDefinitionValidator.class);
        when(validator.parseAndValidate(any())).thenReturn(objectMapper.readTree("""
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"check","type":"condition","data":{"field":"approved"}},
                  {"id":"end","type":"end"}
                ],"edges":[
                  {"source":"trigger","target":"check"},
                  {"source":"check","target":"end","sourceHandle":"true"}
                ]}
                """));
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                validator,
                objectMapper,
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Unmatched condition")
                .workflowDefinition("{}")
                .build();

        var result = service.execute(
                workflow,
                user.getId(),
                Map.of("approved", false),
                "manual",
                ""
        );

        assertEquals("failed", result.status());
        assertEquals("Condition node did not match an outgoing route: check", result.error());
        assertEquals("failed", result.nodeResults().get(1).status());
        assertEquals(result.error(), result.nodeResults().get(1).error());
    }

    @Test
    void failsExecutionWhenNodeStopsBeforeEnd() throws Exception {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        ObjectMapper objectMapper = new ObjectMapper();
        WorkflowDefinitionValidator validator = mock(WorkflowDefinitionValidator.class);
        when(validator.parseAndValidate(any())).thenReturn(objectMapper.readTree("""
                {"nodes":[
                  {"id":"trigger","type":"trigger"},
                  {"id":"action","type":"action","data":{"field":"status","value":"done"}},
                  {"id":"end","type":"end"}
                ],"edges":[{"source":"trigger","target":"action"}]}
                """));
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                validator,
                objectMapper,
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Stopped execution")
                .workflowDefinition("{}")
                .build();

        var result = service.execute(workflow, user.getId(), Map.of(), "manual", "");

        assertEquals("failed", result.status());
        assertEquals("Workflow execution stopped before reaching an end node at: action", result.error());
        assertEquals("failed", result.nodeResults().get(1).status());
        assertEquals(2, result.nodeResults().size());
    }

    @Test
    void failsActionWithNoSupportedConfiguration() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Empty action")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"action","type":"action","data":{}},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"action"},
                          {"source":"action","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(workflow, user.getId(), Map.of(), "manual", "");

        assertEquals("failed", result.status());
        assertEquals("Action node requires a URL, a field/value mapping, or an output", result.error());
        assertTrue(result.nodeResults().isEmpty());
        verify(repository, times(2)).save(any(WorkflowExecution.class));
    }

    @Test
    void failsActionWithUnsupportedConfiguration() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Unsupported action")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"action","type":"action","data":{"operation":"database"}},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"action"},
                          {"source":"action","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(workflow, user.getId(), Map.of(), "manual", "");

        assertEquals("failed", result.status());
        assertEquals("Action node requires a URL, a field/value mapping, or an output", result.error());
        assertTrue(result.nodeResults().isEmpty());
        verify(repository, times(2)).save(any(WorkflowExecution.class));
    }

    @Test
    void failsUnsupportedIntegrationActionWithoutCallingExternalService() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        HttpClient httpClient = mock(HttpClient.class);
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1,
                httpClient
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Unsupported notification")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"notify","type":"action","data":{
                            "integration":"slack",
                            "url":"https://example.com/hooks/notify"
                          }},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"notify"},
                          {"source":"notify","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(workflow, user.getId(), Map.of(), "manual", "");

        assertEquals("failed", result.status());
        assertEquals("Workflow integration and notification actions are not supported", result.error());
        assertEquals("failed", result.nodeResults().get(1).status());
        verifyNoInteractions(httpClient);
    }

    @Test
    void persistsSerializationFailureAsExecutionFailure() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Serialization failure")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"end","type":"end"}
                        ],"edges":[{"source":"trigger","target":"end"}]}
                        """)
                .build();

        var result = service.execute(workflow, user.getId(), new Object(), "manual", "");

        assertEquals("failed", result.status());
        assertEquals("Workflow value could not be serialized", result.error());
        verify(repository, times(2)).save(any(WorkflowExecution.class));
    }

    @Test
    void persistsWorkflowValidationFailuresInExecutionHistory() {
        WorkflowExecutionRepository repository = mock(WorkflowExecutionRepository.class);
        when(repository.save(any(WorkflowExecution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        WorkflowExecutionService service = new WorkflowExecutionService(
                repository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                new ObjectMapper(),
                new UrlSafetyValidator(),
                "http://localhost:8000",
                30,
                120,
                3,
                1
        );
        User user = User.builder().id(UUID.randomUUID()).build();
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .user(user)
                .name("Invalid legacy workflow")
                .workflowDefinition("""
                        {"nodes":[
                          {"id":"trigger","type":"trigger"},
                          {"id":"agent","type":"ai_agent","data":{}},
                          {"id":"end","type":"end"}
                        ],"edges":[
                          {"source":"trigger","target":"agent"},
                          {"source":"agent","target":"end"}
                        ]}
                        """)
                .build();

        var result = service.execute(workflow, user.getId(), Map.of("input", "value"), "manual", "");

        assertEquals("failed", result.status());
        assertEquals("AI agent node requires a non-empty message or prompt", result.error());
        assertTrue(result.nodeResults().isEmpty());
        assertEquals(Map.of("input", "value"), result.input());
        verify(repository, times(2)).save(any(WorkflowExecution.class));
    }
}
