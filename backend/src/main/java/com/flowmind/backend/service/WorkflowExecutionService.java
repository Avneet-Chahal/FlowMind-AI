package com.flowmind.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.flowmind.backend.dto.ExecutionDtos;
import com.flowmind.backend.dto.ExecutionPreferencesDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.*;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.io.IOException;
import java.net.http.HttpTimeoutException;
import java.util.regex.Pattern;

@Service
public class WorkflowExecutionService {
    private static final Logger logger = LoggerFactory.getLogger(WorkflowExecutionService.class);
    private static final int MAX_UPSTREAM_ERROR_DETAIL_LENGTH = 512;
    private static final Pattern BEARER_VALUE =
            Pattern.compile("(?i)\\bBearer\\s+[^\\s,;\"'<>]+");
    private static final Pattern SENSITIVE_FIELD_VALUE = Pattern.compile(
            "(?i)(\"?(?:authorization|proxy-authorization|cookie|set-cookie|x-api-key|"
                    + "api[_-]?key|access[_-]?token|refresh[_-]?token|token|content[_-]?base64)"
                    + "\"?\\s*[:=]\\s*)(?:\"[^\"]*\"|'[^']*'|[^\\r\\n,;}]+)"
    );
    private static final Pattern LONG_BASE64_VALUE =
            Pattern.compile("(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{32,}={0,2}(?![A-Za-z0-9+/=])");

    private static final Set<String> UNSUPPORTED_INTEGRATION_ACTIONS = Set.of(
            "notification",
            "send_notification",
            "send_email",
            "slack",
            "github",
            "sendgrid",
            "pagerduty",
            "openai",
            "anthropic",
            "aws",
            "postgresql",
            "redis",
            "chromadb",
            "gemini",
            "google_gemini"
    );
    private static final Set<String> UNSUPPORTED_INTEGRATION_FIELDS = Set.of(
            "integration",
            "integrationId",
            "provider",
            "connector",
            "notification",
            "notificationType",
            "notification_type",
            "integration_id"
    );

    private final WorkflowExecutionRepository executionRepository;
    private final WorkflowDefinitionValidator validator;
    private final UserExecutionPreferencesService preferencesService;
    private final ObjectMapper objectMapper;
    private final String aiServiceBaseUrl;
    private final HttpClient httpClient;
    private final HttpClient aiServiceHttpClient;
    private final UrlSafetyValidator urlSafetyValidator;
    private final Duration actionTimeout;
    private final Duration aiTimeout;
    private final int maxRetries;
    private final long retryDelayMillis;
    private final Set<UUID> cancelledExecutions = ConcurrentHashMap.newKeySet();

    @Autowired
    public WorkflowExecutionService(
            WorkflowExecutionRepository executionRepository,
            WorkflowDefinitionValidator validator,
            ObjectMapper objectMapper,
            UrlSafetyValidator urlSafetyValidator,
            UserExecutionPreferencesService preferencesService,
            @Value("${app.ai-service.base-url:http://localhost:8000}") String aiServiceBaseUrl,
            @Value("${app.execution.action-timeout-seconds:30}") long actionTimeoutSeconds,
            @Value("${app.execution.ai-timeout-seconds:120}") long aiTimeoutSeconds,
            @Value("${app.execution.max-retries:3}") int maxRetries,
            @Value("${app.execution.retry-delay-millis:500}") long retryDelayMillis
    ) {
        this(
                executionRepository,
                validator,
                objectMapper,
                urlSafetyValidator,
                preferencesService,
                aiServiceBaseUrl,
                actionTimeoutSeconds,
                aiTimeoutSeconds,
                maxRetries,
                retryDelayMillis,
                null
        );
    }

    public WorkflowExecutionService(
            WorkflowExecutionRepository executionRepository,
            WorkflowDefinitionValidator validator,
            ObjectMapper objectMapper,
            UrlSafetyValidator urlSafetyValidator,
            String aiServiceBaseUrl,
            long actionTimeoutSeconds,
            long aiTimeoutSeconds,
            int maxRetries,
            long retryDelayMillis
    ) {
        this(
                executionRepository,
                validator,
                objectMapper,
                urlSafetyValidator,
                null,
                aiServiceBaseUrl,
                actionTimeoutSeconds,
                aiTimeoutSeconds,
                maxRetries,
                retryDelayMillis,
                null
        );
    }

    public WorkflowExecutionService(
            WorkflowExecutionRepository executionRepository,
            WorkflowDefinitionValidator validator,
            ObjectMapper objectMapper,
            UrlSafetyValidator urlSafetyValidator,
            String aiServiceBaseUrl,
            long actionTimeoutSeconds,
            long aiTimeoutSeconds,
            int maxRetries,
            long retryDelayMillis,
            HttpClient httpClient
    ) {
        this(
                executionRepository,
                validator,
                objectMapper,
                urlSafetyValidator,
                null,
                aiServiceBaseUrl,
                actionTimeoutSeconds,
                aiTimeoutSeconds,
                maxRetries,
                retryDelayMillis,
                httpClient
        );
    }

    WorkflowExecutionService(
            WorkflowExecutionRepository executionRepository,
            WorkflowDefinitionValidator validator,
            ObjectMapper objectMapper,
            UrlSafetyValidator urlSafetyValidator,
            UserExecutionPreferencesService preferencesService,
            String aiServiceBaseUrl,
            long actionTimeoutSeconds,
            long aiTimeoutSeconds,
            int maxRetries,
            long retryDelayMillis,
            HttpClient httpClient
    ) {
        this.executionRepository = executionRepository;
        this.validator = validator;
        this.preferencesService = preferencesService;
        this.objectMapper = objectMapper;
        this.urlSafetyValidator = urlSafetyValidator;
        this.actionTimeout = Duration.ofSeconds(Math.max(1, actionTimeoutSeconds));
        this.aiTimeout = Duration.ofSeconds(Math.max(1, aiTimeoutSeconds));
        this.maxRetries = Math.max(0, Math.min(maxRetries, 3));
        this.retryDelayMillis = Math.max(0, retryDelayMillis);
        this.aiServiceBaseUrl = aiServiceBaseUrl.replaceAll("/$", "");
        if (httpClient == null) {
            this.httpClient = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(Math.min(10, this.actionTimeout.getSeconds())))
                    .followRedirects(HttpClient.Redirect.NEVER)
                    .build();
            this.aiServiceHttpClient = HttpClient.newBuilder()
                    .version(HttpClient.Version.HTTP_1_1)
                    .connectTimeout(Duration.ofSeconds(Math.min(10, this.actionTimeout.getSeconds())))
                    .followRedirects(HttpClient.Redirect.NEVER)
                    .build();
        } else {
            this.httpClient = httpClient;
            this.aiServiceHttpClient = httpClient;
        }
    }

    @Transactional
    public ExecutionDtos.ExecutionDto execute(
            Workflow workflow,
            UUID userId,
            Object input,
            String triggerType,
            String authorization
    ) {
        if (workflow.getUser() == null || !userId.equals(workflow.getUser().getId())) {
            throw new ResourceNotFoundException("Workflow not found or access denied");
        }
        WorkflowExecution execution = WorkflowExecution.builder()
                .workflow(workflow)
                .user(workflow.getUser())
                .status(WorkflowExecution.Status.RUNNING)
                .triggerType(triggerType == null || triggerType.isBlank()
                        ? workflow.getTriggerType()
                        : triggerType)
                .startedAt(LocalDateTime.now())
                .build();
        executionRepository.save(execution);

        try {
            ExecutionOptions options = executionOptions(userId);
            execution.setInput(writeJson(input));
            JsonNode definition = validator.parseAndValidate(workflow.getWorkflowDefinition());
            if (execution.getStatus() == WorkflowExecution.Status.CANCELLED ||
                    (execution.getId() != null && cancelledExecutions.contains(execution.getId()))) {
                throw new CancellationException("Execution was cancelled");
            }
            String output = executeGraph(definition, execution, input, authorization, options);
            execution.setStatus(WorkflowExecution.Status.COMPLETED);
            execution.setOutput(output);
            execution.setFinishedAt(LocalDateTime.now());
        } catch (CancellationException ex) {
            execution.setStatus(WorkflowExecution.Status.CANCELLED);
            execution.setFinishedAt(LocalDateTime.now());
        } catch (Exception ex) {
            execution.setStatus(WorkflowExecution.Status.FAILED);
            execution.setError(redactError(ex));
            execution.setFinishedAt(LocalDateTime.now());
        }
        executionRepository.save(execution);
        return toDto(execution);
    }

    @Transactional(readOnly = true)
    public ExecutionDtos.ExecutionDto get(UUID executionId, UUID userId) {
        WorkflowExecution execution = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Execution not found or access denied"));
        return toDto(execution);
    }

    @Transactional(readOnly = true)
    public Page<ExecutionDtos.ExecutionDto> list(UUID userId, UUID workflowId, Pageable pageable) {
        Page<WorkflowExecution> executions = workflowId == null
                ? executionRepository.findByUserId(userId, pageable)
                : executionRepository.findByUserIdAndWorkflowId(userId, workflowId, pageable);
        return executions.map(this::toDto);
    }

    @Transactional
    public ExecutionDtos.ExecutionDto cancel(UUID executionId, UUID userId) {
        WorkflowExecution execution = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Execution not found or access denied"));
        if (execution.getStatus() != WorkflowExecution.Status.RUNNING) {
            throw new BadRequestException("Only running executions can be cancelled");
        }
        execution.setStatus(WorkflowExecution.Status.CANCELLED);
        execution.setFinishedAt(LocalDateTime.now());
        cancelledExecutions.add(executionId);
        for (WorkflowNodeResult nodeResult : execution.getNodeResults()) {
            if (nodeResult.getStatus() == WorkflowNodeResult.Status.RUNNING) {
                nodeResult.setStatus(WorkflowNodeResult.Status.SKIPPED);
                nodeResult.setFinishedAt(LocalDateTime.now());
            }
        }
        executionRepository.save(execution);
        return toDto(execution);
    }

    private String executeGraph(
            JsonNode definition,
            WorkflowExecution execution,
            Object initialInput,
            String authorization,
            ExecutionOptions options
    ) throws Exception {
        JsonNode nodes = definition.get("nodes");
        JsonNode edges = definition.get("edges");

        Map<String, JsonNode> nodesById = new LinkedHashMap<>();
        for (JsonNode node : nodes) {
            String id = node.has("id") ? node.get("id").asText() : "";
            nodesById.put(id, node);
        }

        Map<String, List<Edge>> outgoing = new HashMap<>();
        if (edges != null) {
            for (JsonNode edge : edges) {
                outgoing.computeIfAbsent(edge.path("source").asText(), ignored -> new ArrayList<>())
                        .add(new Edge(
                                edge.path("target").asText(),
                                edge.path("sourceHandle").asText(),
                                edge.path("label").asText()));
            }
        }

        String currentId = nodesById.entrySet().stream()
                .filter(entry -> nodeType(entry.getValue()).equals("trigger"))
                .findFirst()
                .map(Map.Entry::getKey)
                .orElseThrow(() -> new BadRequestException("Workflow trigger node was not found"));

        Object context = initialInput == null ? Map.of() : initialInput;
        Set<String> visited = new HashSet<>();
        int sequence = 0;
        boolean reachedEnd = false;
        while (currentId != null) {
            ensureWithinExecutionTimeout(options);
            if ((execution.getId() != null && cancelledExecutions.contains(execution.getId())) ||
                    execution.getStatus() == WorkflowExecution.Status.CANCELLED) {
                throw new CancellationException("Execution was cancelled");
            }
            if (!visited.add(currentId)) {
                throw new BadRequestException("Workflow graph contains a cycle");
            }
            JsonNode node = nodesById.get(currentId);
            String type = nodeType(node);
            Object nodeInput = context;
            WorkflowNodeResult result = WorkflowNodeResult.builder()
                    .execution(execution)
                    .nodeId(currentId)
                    .nodeType(type)
                    .sequenceIndex(sequence++)
                    .status(WorkflowNodeResult.Status.RUNNING)
                    .startedAt(LocalDateTime.now())
                    .input(writeJson(nodeInput))
                    .build();
            execution.getNodeResults().add(result);

            try {
                NodeOutcome outcome;
                if ("trigger".equals(type)) {
                    outcome = new NodeOutcome(context, null);
                } else if ("condition".equals(type)) {
                    boolean matched = evaluateCondition(node, context);
                    outcome = new NodeOutcome(context, matched ? "true" : "false");
                } else if ("action".equals(type)) {
                    outcome = new NodeOutcome(executeAction(node, context, authorization, options), null);
                } else if ("ai_agent".equals(type) || "ai-agent".equals(type)) {
                    outcome = new NodeOutcome(executeAiAgent(node, context, authorization, options), null);
                } else if ("notification".equals(type)) {
                    outcome = new NodeOutcome(
                            executeNotification(node, context, authorization, options),
                            null
                    );
                } else if ("document_parser".equals(type)) {
                    outcome = new NodeOutcome(
                            executeDocumentParser(node, context, authorization, options),
                            null
                    );
                } else if ("end".equals(type)) {
                    ensureWithinExecutionTimeout(options);
                    outcome = new NodeOutcome(context, null);
                    result.setStatus(WorkflowNodeResult.Status.COMPLETED);
                    result.setOutput(writeJson(outcome.output));
                    result.setFinishedAt(LocalDateTime.now());
                    context = outcome.output;
                    reachedEnd = true;
                    break;
                } else {
                    throw new BadRequestException("Unsupported workflow node type: " + type);
                }

                ensureWithinExecutionTimeout(options);
                List<Edge> choices = outgoing.getOrDefault(currentId, List.of());
                String nextId = selectNextNode(
                        choices,
                        type,
                        outcome.route,
                        nodesById
                );
                if (nextId == null) {
                    if ("condition".equals(type)) {
                        throw new BadRequestException(
                                "Condition node did not match an outgoing route: " + currentId);
                    }
                    throw new BadRequestException(
                            "Workflow execution stopped before reaching an end node at: " + currentId);
                }

                context = outcome.output;
                result.setStatus(WorkflowNodeResult.Status.COMPLETED);
                result.setOutput(writeJson(context));
                result.setFinishedAt(LocalDateTime.now());
                currentId = nextId;
            } catch (CancellationException ex) {
                result.setStatus(WorkflowNodeResult.Status.SKIPPED);
                result.setFinishedAt(LocalDateTime.now());
                throw ex;
            } catch (Exception ex) {
                Exception failure = executionFailure(options, ex);
                result.setStatus(WorkflowNodeResult.Status.FAILED);
                result.setError(redactError(failure));
                result.setFinishedAt(LocalDateTime.now());
                throw failure;
            }
        }
        if (!reachedEnd) {
            throw new BadRequestException("Workflow execution stopped before reaching an end node");
        }
        ensureWithinExecutionTimeout(options);
        return writeJson(context);
    }

    private String selectNextNode(
            List<Edge> choices,
            String sourceType,
            String route,
            Map<String, JsonNode> nodesById
    ) {
        if (!"condition".equals(sourceType)) {
            for (Edge edge : choices) {
                if (nodesById.containsKey(edge.target)) return edge.target;
            }
            return null;
        }
        for (Edge edge : choices) {
            String handle = edge.sourceHandle.toLowerCase(Locale.ROOT);
            String label = edge.label.toLowerCase(Locale.ROOT);
            if (handle.equals(route) || label.equals(route)) return edge.target;
        }
        return null;
    }

    private boolean evaluateCondition(JsonNode node, Object context) {
        JsonNode data = node.get("data");
        if (data == null) return false;
        JsonNode expression = data.get("expression");
        if (expression != null && expression.isTextual()) {
            return evaluateSimpleExpression(expression.asText(), context);
        }
        JsonNode field = data.get("field");
        if (field == null) return false;
        Object value = readPath(context, field.asText());
        String operator = data.path("operator").asText("equals");
        String expected = data.path("value").asText("");
        return switch (operator.toLowerCase(Locale.ROOT)) {
            case "not_equals", "not-equals" -> value != null && !expected.equals(String.valueOf(value));
            case "contains" -> value != null && String.valueOf(value).contains(expected);
            case "exists" -> value != null;
            case "equals", "==" -> value != null && expected.equals(String.valueOf(value));
            case "truthy" -> value instanceof Boolean bool ? bool : value != null;
            default -> false;
        };
    }

    private boolean evaluateSimpleExpression(String expression, Object context) {
        String trimmed = expression.trim();
        int index = -1;
        String operator = null;
        for (String candidate : List.of("==", "!=", "contains")) {
            int found = trimmed.indexOf(candidate);
            if (found >= 0) {
                index = found;
                operator = candidate.trim();
                break;
            }
        }
        if (index < 0) {
            Object value = readPath(context, trimmed);
            return value instanceof Boolean bool ? bool : value != null;
        }
        String field = trimmed.substring(0, index).trim();
        String expected = trimmed.substring(index + operator.length()).trim().replace("\"", "").replace("'", "");
        Object value = readPath(context, field);
        if ("!=".equals(operator)) return value != null && !expected.equals(String.valueOf(value));
        if ("contains".equals(operator)) return value != null && String.valueOf(value).contains(expected);
        return value != null && expected.equals(String.valueOf(value));
    }

    private Object readPath(Object context, String path) {
        if (path == null || path.isBlank()) return null;
        Object current = context;
        for (String segment : path.replace("[", ".").replace("]", "").split("\\.")) {
            if (segment.isBlank()) continue;
            if (current == null) return null;
            if (current instanceof Map<?, ?> map) {
                current = map.get(segment);
            } else if (current instanceof List<?> list) {
                try {
                    int index = Integer.parseInt(segment);
                    current = index >= 0 && index < list.size() ? list.get(index) : null;
                } catch (NumberFormatException ex) {
                    return null;
                }
            } else if (current instanceof JsonNode node) {
                if (node.isObject()) current = node.get(segment);
                else if (node.isArray()) {
                    try { current = node.get(Integer.parseInt(segment)); }
                    catch (NumberFormatException ex) { return null; }
                }
            } else {
                return null;
            }
        }
        if (current instanceof JsonNode node) {
            if (node.isTextual()) return node.asText();
            if (node.isBoolean()) return node.asBoolean();
            if (node.isNumber()) return node.numberValue();
        }
        return current;
    }

    private Object executeAction(
            JsonNode node,
            Object context,
            String authorization,
            ExecutionOptions options
    ) throws Exception {
        JsonNode data = node.get("data");
        if (data == null || !data.isObject()) {
            throw new BadRequestException("Action node is missing valid data");
        }
        rejectUnsupportedIntegrationAction(data);
        if (data.has("url")) {
            JsonNode urlNode = data.get("url");
            if (!urlNode.isTextual() || urlNode.asText().isBlank()) {
                throw new BadRequestException("Action URL must be a non-empty string");
            }
            return executeHttpAction(data, context, authorization, options);
        }
        JsonNode fieldNode = data.get("field");
        if (fieldNode != null && !fieldNode.isNull() && !fieldNode.isTextual()) {
            throw new BadRequestException("Action field must be a string");
        }
        if (fieldNode != null && fieldNode.isTextual() && !fieldNode.asText().isBlank()) {
            if (!data.has("value")) {
                throw new BadRequestException("Action field mapping requires a value");
            }
            JsonNode valueNode = data.get("value");
            if (valueNode.isNull() || valueNode.isContainerNode()) {
                throw new BadRequestException("Action field mapping value must be a scalar");
            }
            Map<String, Object> next = asMutableMap(context);
            next.put(fieldNode.asText(), interpolate(valueNode.asText(), context));
            return next;
        }
        if (data.has("output")) return data.get("output");
        throw new BadRequestException("Action node requires a URL, a field/value mapping, or an output");
    }

    private Object executeNotification(
            JsonNode node,
            Object context,
            String authorization,
            ExecutionOptions options
    ) throws Exception {
        JsonNode data = node.get("data");
        if (data == null || !data.isObject()) {
            throw new BadRequestException("Notification node requires a data object");
        }
        JsonNode url = data.get("url");
        if (url == null || !url.isTextual() || url.asText().isBlank()) {
            throw new BadRequestException("Notification endpoint not configured");
        }
        return executeHttpAction(data, context, authorization, options);
    }

    private void rejectUnsupportedIntegrationAction(JsonNode data) {
        for (String field : UNSUPPORTED_INTEGRATION_FIELDS) {
            if (data.has(field)) {
                throw new BadRequestException(
                        "Workflow integration and notification actions are not supported");
            }
        }
        for (String field : List.of("type", "action", "operation", "actionType", "action_type")) {
            String selector = data.path(field).asText("")
                    .trim()
                    .toLowerCase(Locale.ROOT)
                    .replace('-', '_')
                    .replace(' ', '_');
            if (UNSUPPORTED_INTEGRATION_ACTIONS.contains(selector)
                    || selector.contains("notification")
                    || selector.contains("integration")) {
                throw new BadRequestException(
                        "Workflow integration and notification actions are not supported");
            }
        }
    }

    private Object executeHttpAction(
            JsonNode data,
            Object context,
            String authorization,
            ExecutionOptions options
    ) throws Exception {
        String method = data.path("method").asText("POST").toUpperCase(Locale.ROOT);
        if (!Set.of("GET", "POST", "PUT", "PATCH", "DELETE").contains(method)) {
            throw new BadRequestException("Unsupported action HTTP method: " + method);
        }
        URI uri = URI.create(interpolate(data.get("url").asText(), context));
        urlSafetyValidator.validateExternalUrl(uri);
        if (data.has("headers") && data.get("headers").isObject()) {
            for (var entry : data.get("headers").properties()) {
                String name = entry.getKey().toLowerCase(Locale.ROOT);
                if (Set.of("authorization", "proxy-authorization", "cookie", "host").contains(name)) {
                    throw new BadRequestException("Action headers may not set sensitive or host headers");
                }
            }
        }
        JsonNode body = data.get("body");
        String bodyJson = body == null
                ? "{}"
                : interpolate(objectMapper.writeValueAsString(body), context);

        HttpResponse<String> response = null;
        URI current = uri;
        for (int redirectCount = 0; redirectCount <= 5; redirectCount++) {
            urlSafetyValidator.validateExternalUrl(current);
            HttpRequest.Builder builder = HttpRequest.newBuilder(current)
                    .timeout(effectiveTimeout(actionTimeout, options))
                    .header("Accept", "application/json");
            if (data.has("headers") && data.get("headers").isObject()) {
                data.get("headers").fields().forEachRemaining(entry ->
                        builder.header(entry.getKey(), interpolate(entry.getValue().asText(), context)));
            }
            HttpRequest request = switch (method) {
                case "POST" -> builder.POST(HttpRequest.BodyPublishers.ofString(bodyJson)).build();
                case "PUT" -> builder.PUT(HttpRequest.BodyPublishers.ofString(bodyJson)).build();
                case "PATCH" -> builder.method("PATCH", HttpRequest.BodyPublishers.ofString(bodyJson)).build();
                case "DELETE" -> builder.DELETE().build();
                default -> builder.GET().build();
            };
            response = sendWithRetries(request, options);
            int code = response.statusCode();
            if (code >= 300 && code < 400) {
                String location = response.headers().firstValue("Location").orElse("");
                if (location.isBlank()) {
                    throw new BadRequestException("HTTP action returned a redirect without a Location header");
                }
                if (redirectCount == 5) {
                    throw new BadRequestException("HTTP action exceeded the redirect limit");
                }
                current = current.resolve(location);
                continue;
            }
            if (code < 200 || code >= 300) {
                throw new BadRequestException("HTTP action failed with status " + code);
            }
            break;
        }
        if (response.body().isBlank()) return Map.of();
        try {
            return objectMapper.readValue(response.body(), Object.class);
        } catch (JsonProcessingException ex) {
            return response.body();
        }
    }

    private Object executeAiAgent(
            JsonNode node,
            Object context,
            String authorization,
            ExecutionOptions options
    ) throws Exception {
        JsonNode data = node.get("data");
        if (data == null) throw new BadRequestException("AI agent node is missing data");
        String message = interpolate(
                data.path("message").asText(data.path("prompt").asText("")),
                context
        );
        if (message.isBlank()) throw new BadRequestException("AI agent node requires a message or prompt");

        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("message", message);
        payload.put("agent_id", data.path("agentId").asText("workflow-agent"));
        payload.put("agent_name", data.path("agentName").asText("Workflow Agent"));
        payload.put("session_id", data.path("sessionId").asText(UUID.randomUUID().toString()));
        if (data.has("instructions")) payload.put("instructions", data.get("instructions").asText());
        if (data.has("knowledgeBaseId")) payload.put("knowledge_base_id", data.get("knowledgeBaseId").asText());
        payload.putArray("enabled_tools");
        if (data.has("enabledTools") && data.get("enabledTools").isArray()) {
            for (JsonNode tool : data.get("enabledTools")) {
                payload.withArray("enabled_tools").add(tool.asText());
            }
        }
        payload.withArray("history")
                .addObject()
                .put("role", "user")
                .put("content", "Workflow input data:\n" + writeJson(context));

        String payloadJson = objectMapper.writeValueAsString(payload);
        HttpRequest request = HttpRequest.newBuilder(
                        URI.create(aiServiceBaseUrl + "/ai/agents/execute"))
                .timeout(effectiveTimeout(aiTimeout, options))
                .header("Authorization", authorization)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payloadJson))
                .build();
        HttpResponse<String> response = aiServiceHttpClient.send(
                request,
                HttpResponse.BodyHandlers.ofString()
        );
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            String safeDetail = sanitizeUpstreamErrorDetail(
                    response.body(),
                    authorization,
                    message,
                    payload.path("instructions").asText(null),
                    payloadJson
            );
            int status = response.statusCode();
            if (safeDetail.isBlank()) {
                logger.warn(
                        "AI agent node {} upstream request failed with status {}",
                        node.path("id").asText(),
                        status
                );
                throw new BadRequestException("AI agent node failed with status " + status);
            }
            logger.warn(
                    "AI agent node {} upstream request failed with status {}: {}",
                    node.path("id").asText(),
                    status,
                    safeDetail
            );
            throw new BadRequestException(
                    "AI agent node failed with status " + status + ": " + safeDetail
            );
        }
        JsonNode result = objectMapper.readTree(response.body());
        if (!result.isObject() || !result.path("answer").isTextual()) {
            throw new BadRequestException("AI agent node returned an invalid response");
        }
        try {
            JsonNode structuredOutput = objectMapper.readTree(result.path("answer").asText());
            if (structuredOutput != null && structuredOutput.isObject()) {
                ObjectNode mergedOutput = result.deepCopy();
                structuredOutput.fields().forEachRemaining(field ->
                        mergedOutput.set(field.getKey(), field.getValue()));
                return mergedOutput;
            }
        } catch (JsonProcessingException ignored) {
            // Plain-text answers retain the existing response envelope.
        }
        return result;
    }

    private Object executeDocumentParser(
            JsonNode node,
            Object context,
            String authorization,
            ExecutionOptions options
    ) throws Exception {
        JsonNode data = node.get("data");
        if (data == null) throw new BadRequestException("Document parser node is missing data");

        String filenameField = data.path("filenameField").asText("filename");
        String contentField = data.path("contentBase64Field").asText("contentBase64");
        Object filename = readPath(context, filenameField);
        Object contentBase64 = readPath(context, contentField);
        if (!(filename instanceof String filenameValue) || filenameValue.isBlank()) {
            throw new BadRequestException("Document parser input requires a filename");
        }
        if (!(contentBase64 instanceof String contentValue) || contentValue.isBlank()) {
            throw new BadRequestException("Document parser input requires Base64 document content");
        }
        String outputField = null;
        if (data.has("outputField")) {
            JsonNode configuredOutputField = data.get("outputField");
            if (!configuredOutputField.isTextual() || configuredOutputField.asText().isBlank()) {
                throw new BadRequestException("Document parser outputField must be a non-empty string");
            }
            outputField = configuredOutputField.asText();
        }

        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("filename", filenameValue);
        payload.put("content_base64", contentValue);
        HttpRequest request = HttpRequest.newBuilder(URI.create(aiServiceBaseUrl + "/ai/rag/documents/parse"))
                .timeout(effectiveTimeout(aiTimeout, options))
                .header("Authorization", authorization)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();
        HttpResponse<String> response = aiServiceHttpClient.send(
                request,
                HttpResponse.BodyHandlers.ofString()
        );
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            String safeDetail = sanitizeUpstreamErrorDetail(
                    response.body(),
                    authorization,
                    contentValue
            );
            int status = response.statusCode();
            if (safeDetail.isBlank()) {
                logger.warn(
                        "Document parser node {} upstream request failed with status {}",
                        node.path("id").asText(),
                        status
                );
                throw new BadRequestException("Document parser node failed with status " + status);
            }
            logger.warn(
                    "Document parser node {} upstream request failed with status {}: {}",
                    node.path("id").asText(),
                    status,
                    safeDetail
            );
            throw new BadRequestException(
                    "Document parser node failed with status " + status + ": " + safeDetail
            );
        }
        Object parsedDocument = objectMapper.readValue(response.body(), Object.class);
        Map<String, Object> next = asMutableMap(context);
        if (outputField != null) {
            next.put(outputField, parsedDocument);
        } else if (parsedDocument instanceof Map<?, ?> parsedFields) {
            parsedFields.forEach((key, value) -> next.put(String.valueOf(key), value));
        } else {
            throw new BadRequestException("Document parser returned an unsupported response");
        }
        return next;
    }

    private Map<String, Object> asMutableMap(Object context) {
        if (context instanceof Map<?, ?> map) {
            Map<String, Object> copy = new LinkedHashMap<>();
            map.forEach((key, value) -> copy.put(String.valueOf(key), value));
            return copy;
        }
        if (context instanceof JsonNode node && node.isObject()) {
            Map<String, Object> copy = new LinkedHashMap<>();
            node.fields().forEachRemaining(entry -> copy.put(entry.getKey(), entry.getValue()));
            return copy;
        }
        Map<String, Object> copy = new LinkedHashMap<>();
        if (context != null) copy.put("value", context);
        return copy;
    }

    HttpResponse<String> sendWithRetries(HttpRequest request) throws Exception {
        int timeoutSeconds = UserExecutionPreferencesService.DEFAULT_TIMEOUT_SECONDS;
        return sendWithRetries(
                request,
                new ExecutionOptions(
                        maxRetries,
                        timeoutSeconds,
                        System.nanoTime() + Duration.ofSeconds(timeoutSeconds).toNanos()
                )
        );
    }

    private HttpResponse<String> sendWithRetries(
            HttpRequest request,
            ExecutionOptions options
    ) throws Exception {
        int attempts = 0;
        Exception lastFailure = null;
        while (attempts <= options.maxRetries()) {
            ensureWithinExecutionTimeout(options);
            attempts++;
            try {
                HttpResponse<String> response = httpClient.send(
                        request,
                        HttpResponse.BodyHandlers.ofString()
                );
                int status = response.statusCode();
                if (status == 408 || status == 429 || status >= 500) {
                    lastFailure = new BadRequestException(
                            "HTTP action is retryable and failed with status " + status);
                    if (attempts > options.maxRetries()) break;
                    waitBeforeRetry(options, retryDelayMillis * attempts);
                    continue;
                }
                return response;
            } catch (HttpTimeoutException | java.net.ConnectException ex) {
                lastFailure = ex;
                if (attempts > options.maxRetries()) break;
                waitBeforeRetry(options, retryDelayMillis * attempts);
            } catch (IOException ex) {
                lastFailure = ex;
                if (attempts > options.maxRetries()) break;
                waitBeforeRetry(options, retryDelayMillis * attempts);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw ex;
            }
        }
        ensureWithinExecutionTimeout(options);
        if (lastFailure instanceof BadRequestException badRequest) throw badRequest;
        throw new BadRequestException(
                "HTTP action failed after " + attempts + " attempts",
                lastFailure
        );
    }

    private ExecutionOptions executionOptions(UUID userId) {
        ExecutionPreferencesDtos.PreferencesResponse preferences = preferencesService == null
                ? new ExecutionPreferencesDtos.PreferencesResponse(
                        UserExecutionPreferencesService.DEFAULT_AUTO_RETRY,
                        UserExecutionPreferencesService.DEFAULT_TIMEOUT_SECONDS
                )
                : preferencesService.get(userId);
        return new ExecutionOptions(
                preferences.autoRetry() ? maxRetries : 0,
                preferences.defaultTimeoutSeconds(),
                System.nanoTime() + Duration.ofSeconds(preferences.defaultTimeoutSeconds()).toNanos()
        );
    }

    private Duration effectiveTimeout(Duration configuredTimeout, ExecutionOptions options) {
        Duration remaining = remainingExecutionTime(options);
        return remaining.compareTo(configuredTimeout) < 0 ? remaining : configuredTimeout;
    }

    private Duration remainingExecutionTime(ExecutionOptions options) {
        long remainingNanos = options.deadlineNanos() - System.nanoTime();
        if (remainingNanos <= 0) {
            throw executionTimeout(options);
        }
        return Duration.ofNanos(remainingNanos);
    }

    private void ensureWithinExecutionTimeout(ExecutionOptions options) {
        remainingExecutionTime(options);
    }

    private Exception executionFailure(ExecutionOptions options, Exception failure) {
        try {
            ensureWithinExecutionTimeout(options);
            return failure;
        } catch (BadRequestException timeout) {
            return timeout;
        }
    }

    private void waitBeforeRetry(ExecutionOptions options, long requestedDelayMillis)
            throws InterruptedException {
        long remainingMillis = remainingExecutionTime(options).toMillis();
        long delayMillis = Math.min(requestedDelayMillis, remainingMillis);
        if (delayMillis > 0) {
            Thread.sleep(delayMillis);
        }
        ensureWithinExecutionTimeout(options);
    }

    private BadRequestException executionTimeout(ExecutionOptions options) {
        return new BadRequestException(
                "Workflow execution exceeded its configured timeout of "
                        + options.timeoutSeconds() + " seconds"
        );
    }

    private String interpolate(String template, Object context) {
        if (template == null) return "";
        String result = template;
        java.util.regex.Matcher matcher =
                java.util.regex.Pattern.compile("\\{\\{\\s*([^}]+)\\s*\\}\\}").matcher(template);
        StringBuffer replacement = new StringBuffer();
        while (matcher.find()) {
            Object value = readPath(context, matcher.group(1).trim());
            matcher.appendReplacement(replacement,
                    java.util.regex.Matcher.quoteReplacement(value == null ? "" : String.valueOf(value)));
        }
        matcher.appendTail(replacement);
        return replacement.toString();
    }

    private String nodeType(JsonNode node) {
        JsonNode type = node.has("type") ? node.get("type") : node.get("nodeType");
        return type == null ? "" : type.asText("").toLowerCase(Locale.ROOT).replace("-", "_");
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            throw new BadRequestException("Workflow value could not be serialized", ex);
        }
    }

    private String redactError(Exception ex) {
        String message = ex.getMessage();
        if (message == null || message.isBlank()) return ex.getClass().getSimpleName();
        return message.replaceAll("(?i)(bearer\\s+[A-Za-z0-9._-]+)", "Bearer [REDACTED]");
    }

    private String sanitizeUpstreamErrorDetail(
            String responseBody,
            String authorization,
            String... sensitiveValues
    ) {
        if (responseBody == null || responseBody.isBlank()) return "";

        String detail = responseBody;
        try {
            JsonNode response = objectMapper.readTree(responseBody);
            JsonNode detailNode = response != null && response.isObject()
                    ? response.get("detail")
                    : null;
            if (detailNode != null && !detailNode.isNull()) {
                detail = detailNode.isTextual() ? detailNode.asText() : detailNode.toString();
            }
        } catch (JsonProcessingException ignored) {
            // Non-JSON upstream error bodies are sanitized as plain text below.
        }

        if (sensitiveValues != null) {
            for (String sensitiveValue : sensitiveValues) {
                if (sensitiveValue != null && !sensitiveValue.isBlank()) {
                    detail = detail.replace(sensitiveValue, "[REDACTED]");
                }
            }
        }
        if (authorization != null && !authorization.isBlank()) {
            detail = detail.replace(authorization, "[REDACTED]");
            String credential = authorization.replaceFirst("(?i)^Bearer\\s+", "");
            if (!credential.isBlank()) detail = detail.replace(credential, "[REDACTED]");
        }
        detail = SENSITIVE_FIELD_VALUE.matcher(detail).replaceAll("$1[REDACTED]");
        detail = BEARER_VALUE.matcher(detail).replaceAll("Bearer [REDACTED]");
        detail = LONG_BASE64_VALUE.matcher(detail).replaceAll("[REDACTED]");
        detail = detail.replaceAll("[\\p{Cntrl}]", " ").replaceAll("\\s+", " ").trim();
        if (detail.length() > MAX_UPSTREAM_ERROR_DETAIL_LENGTH) {
            detail = detail.substring(0, MAX_UPSTREAM_ERROR_DETAIL_LENGTH) + "...";
        }
        return detail;
    }

    private ExecutionDtos.ExecutionDto toDto(WorkflowExecution execution) {
        List<ExecutionDtos.NodeResultDto> nodeResults = execution.getNodeResults().stream()
                .map(node -> new ExecutionDtos.NodeResultDto(
                        node.getId(),
                        node.getNodeId(),
                        node.getNodeType(),
                        node.getSequenceIndex(),
                        node.getStatus().name().toLowerCase(Locale.ROOT),
                        node.getStartedAt(),
                        node.getFinishedAt(),
                        readJson(node.getInput()),
                        readJson(node.getOutput()),
                        node.getError()
                ))
                .toList();
        return new ExecutionDtos.ExecutionDto(
                execution.getId(),
                execution.getWorkflow().getId(),
                execution.getWorkflow().getName(),
                execution.getStatus().name().toLowerCase(Locale.ROOT),
                execution.getTriggerType(),
                execution.getStartedAt(),
                execution.getFinishedAt(),
                readJson(execution.getInput()),
                readJson(execution.getOutput()),
                execution.getError(),
                nodeResults
        );
    }

    private Object readJson(String json) {
        if (json == null || json.isBlank()) return null;
        try {
            return objectMapper.readValue(json, Object.class);
        } catch (JsonProcessingException ex) {
            return json;
        }
    }

    private record Edge(String target, String sourceHandle, String label) {}
    private record NodeOutcome(Object output, String route) {}
    private record ExecutionOptions(
            int maxRetries,
            int timeoutSeconds,
            long deadlineNanos
    ) {}
}
