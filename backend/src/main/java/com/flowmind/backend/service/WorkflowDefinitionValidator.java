package com.flowmind.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.flowmind.backend.exception.BadRequestException;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.regex.Pattern;

@Component
public class WorkflowDefinitionValidator {
    private final ObjectMapper objectMapper;

    public static final Set<String> SUPPORTED_TYPES =
            Set.of("trigger", "condition", "action", "ai_agent", "ai-agent",
                    "document_parser", "notification", "end");
    private static final Set<String> CONDITION_OPERATORS =
            Set.of("equals", "==", "not_equals", "not-equals", "contains", "exists", "truthy");
    private static final Set<String> HTTP_METHODS =
            Set.of("GET", "POST", "PUT", "PATCH", "DELETE");
    private static final Pattern INPUT_PATH = Pattern.compile(
            "^(?:[^\\s.\\[\\]]+|\\[\\d+\\])(?:\\.(?:[^\\s.\\[\\]]+)|\\[\\d+\\])*$");

    public WorkflowDefinitionValidator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public JsonNode parseAndValidate(String definition) {
        if (definition == null || definition.isBlank()) {
            throw new BadRequestException("Workflow definition is required");
        }
        JsonNode root;
        try {
            root = objectMapper.readTree(definition);
        } catch (JsonProcessingException ex) {
            throw new BadRequestException("Workflow definition is not valid JSON");
        }
        if (!root.isObject()) {
            throw new BadRequestException("Workflow definition must be a JSON object");
        }
        JsonNode nodes = root.get("nodes");
        JsonNode edges = root.get("edges");
        if (nodes == null || !nodes.isArray() || nodes.isEmpty()) {
            throw new BadRequestException("Workflow definition must contain at least one node");
        }
        if (edges != null && !edges.isArray()) {
            throw new BadRequestException("Workflow edges must be an array");
        }
        normalizeLegacyNodeConfiguration(nodes);
        normalizeLegacyNotificationBranch(nodes, edges);

        Map<String, JsonNode> byId = new LinkedHashMap<>();
        int triggerCount = 0;
        int endCount = 0;
        String triggerId = null;
        for (JsonNode node : nodes) {
            String id = text(node.get("id"));
            String type = nodeType(node);
            if (id.isBlank() || type.isBlank()) {
                throw new BadRequestException("Every workflow node requires a non-empty id and type");
            }
            if (byId.putIfAbsent(id, node) != null) {
                throw new BadRequestException("Duplicate workflow node id: " + id);
            }
            if (!SUPPORTED_TYPES.contains(type)) {
                throw new BadRequestException("Unsupported workflow node type: " + type);
            }
            validateNodeConfiguration(node, type);
            if ("trigger".equals(type)) {
                triggerCount++;
                triggerId = id;
            }
            if ("end".equals(type)) endCount++;
        }
        if (triggerCount != 1) {
            throw new BadRequestException("Workflow definition must contain exactly one trigger node");
        }
        if (endCount == 0) {
            throw new BadRequestException("Workflow definition must contain at least one end node");
        }

        Map<String, List<JsonNode>> outgoing = new HashMap<>();
        if (edges != null) {
            for (JsonNode edge : edges) {
                String source = text(edge.get("source"));
                String target = text(edge.get("target"));
                if (!byId.containsKey(source) || !byId.containsKey(target)) {
                    throw new BadRequestException("Workflow edge references an unknown node");
                }
                if (source.equals(target)) {
                    throw new BadRequestException("Workflow edges cannot connect a node to itself");
                }
                if ("condition".equals(nodeType(byId.get(source)))) {
                    validateConditionRouteMarkers(edge);
                }
                outgoing.computeIfAbsent(source, ignored -> new ArrayList<>()).add(edge);
            }
        }

        detectCycle(byId.keySet(), outgoing);
        if (!everyPathReachesEnd(triggerId, byId, outgoing, new HashMap<>())) {
            throw new BadRequestException("Every executable workflow path must reach an end node");
        }
        return root;
    }

    private boolean everyPathReachesEnd(
            String id,
            Map<String, JsonNode> nodes,
            Map<String, List<JsonNode>> outgoing,
            Map<String, Boolean> memo
    ) {
        Boolean known = memo.get(id);
        if (known != null) return known;

        JsonNode node = nodes.get(id);
        String type = nodeType(node);
        if ("end".equals(type)) {
            memo.put(id, true);
            return true;
        }

        List<JsonNode> choices = outgoing.getOrDefault(id, List.of());
        if (choices.isEmpty()) {
            memo.put(id, false);
            return false;
        }

        List<String> nextIds;
        if ("condition".equals(type)) {
            String trueTarget = conditionTarget(choices, "true");
            String falseTarget = conditionTarget(choices, "false");
            if (trueTarget == null || falseTarget == null) {
                memo.put(id, false);
                return false;
            }
            nextIds = List.of(trueTarget, falseTarget);
        } else {
            nextIds = List.of(text(choices.get(0).get("target")));
        }

        boolean reachesEnd = nextIds.stream()
                .allMatch(nextId -> everyPathReachesEnd(nextId, nodes, outgoing, memo));
        memo.put(id, reachesEnd);
        return reachesEnd;
    }

    private String conditionTarget(List<JsonNode> choices, String route) {
        for (JsonNode edge : choices) {
            String handle = text(edge.get("sourceHandle")).toLowerCase(Locale.ROOT);
            String label = text(edge.get("label")).toLowerCase(Locale.ROOT);
            if (handle.equals(route) || label.equals(route)) {
                return text(edge.get("target"));
            }
        }
        return null;
    }

    private void validateConditionRouteMarkers(JsonNode edge) {
        String handle = text(edge.get("sourceHandle")).toLowerCase(Locale.ROOT);
        String label = text(edge.get("label")).toLowerCase(Locale.ROOT);
        boolean handleIsTrue = "true".equals(handle);
        boolean handleIsFalse = "false".equals(handle);
        boolean labelIsTrue = "true".equals(label);
        boolean labelIsFalse = "false".equals(label);
        if ((handleIsTrue || labelIsTrue) && (handleIsFalse || labelIsFalse)) {
            throw new BadRequestException("Condition edge cannot represent both true and false routes");
        }
    }

    private void validateNodeConfiguration(JsonNode node, String type) {
        switch (type) {
            case "condition" -> validateConditionConfiguration(node);
            case "action" -> validateActionConfiguration(node);
            case "ai_agent" -> validateAiAgentConfiguration(node);
            case "document_parser" -> validateDocumentParserConfiguration(node);
            case "notification" -> validateNotificationConfiguration(node);
            default -> {
            }
        }
    }

    private void normalizeLegacyNodeConfiguration(JsonNode nodes) {
        for (JsonNode node : nodes) {
            if (!(node instanceof ObjectNode mutableNode) || mutableNode.has("data")) continue;
            JsonNode config = node.get("config");
            if (config == null || !config.isObject()) continue;

            ObjectNode data = objectMapper.createObjectNode();
            switch (nodeType(node)) {
                case "ai_agent" -> {
                    copyConfigValue(config, data, "message");
                    copyConfigValue(config, data, "prompt");
                    if (!data.has("message") && !data.has("prompt")) {
                        String task = text(config.get("task"));
                        if (!task.isBlank()) data.put("message", task);
                    }
                    if (data.has("message") || data.has("prompt")) {
                        data.put(
                                "instructions",
                                "Analyze the customer request and return only a JSON object "
                                        + "with intent, issue, priority, customer_id, and order_id "
                                        + "where available. Preserve customer and order identifiers."
                        );
                    }
                }
                case "condition" -> {
                    JsonNode expression = config.has("expression")
                            ? config.get("expression")
                            : config.get("condition");
                    if (expression != null) data.set("expression", expression.deepCopy());
                }
                case "notification" -> {
                    copyConfigValue(config, data, "url");
                    copyConfigValue(config, data, "method");
                    copyConfigValue(config, data, "body");
                    if (!data.has("body") && config.has("message")) {
                        ObjectNode body = objectMapper.createObjectNode();
                        body.set("message", config.get("message").deepCopy());
                        data.set("body", body);
                    }
                }
                default -> {
                }
            }
            if (!data.isEmpty() || "notification".equals(nodeType(node))) {
                mutableNode.set("data", data);
            }
        }
    }

    private void copyConfigValue(JsonNode config, ObjectNode data, String field) {
        JsonNode value = config.get(field);
        if (value != null && !value.isNull()) {
            data.set(field, value.deepCopy());
        }
    }

    private void normalizeLegacyNotificationBranch(JsonNode nodes, JsonNode edges) {
        if (!(edges instanceof ArrayNode mutableEdges)) return;

        for (JsonNode node : nodes) {
            if (!"condition".equals(nodeType(node))) continue;
            String conditionId = text(node.get("id"));
            List<JsonNode> choices = new ArrayList<>();
            for (JsonNode edge : mutableEdges) {
                if (conditionId.equals(text(edge.get("source")))) choices.add(edge);
            }
            if (choices.size() != 1) continue;

            JsonNode edge = choices.get(0);
            String targetId = text(edge.get("target"));
            JsonNode target = null;
            for (JsonNode candidate : nodes) {
                if (targetId.equals(text(candidate.get("id")))) {
                    target = candidate;
                    break;
                }
            }
            if (target == null || !"notification".equals(nodeType(target))) continue;
            String route = text(edge.get("sourceHandle")).toLowerCase(Locale.ROOT);
            if (route.isBlank()) route = text(edge.get("label")).toLowerCase(Locale.ROOT);
            if (!route.isBlank() && !"true".equals(route)) continue;
            if (edge instanceof ObjectNode mutableEdge && route.isBlank()) {
                mutableEdge.put("sourceHandle", "true");
            }

            String endId = null;
            for (JsonNode candidate : nodes) {
                if ("end".equals(nodeType(candidate))) {
                    endId = text(candidate.get("id"));
                    break;
                }
            }
            if (endId == null || endId.isBlank()) continue;
            ObjectNode falseEdge = objectMapper.createObjectNode();
            falseEdge.put("source", conditionId);
            falseEdge.put("target", endId);
            falseEdge.put("sourceHandle", "false");
            mutableEdges.add(falseEdge);
        }
    }

    private void validateNotificationConfiguration(JsonNode node) {
        JsonNode data = requireData(node, "Notification");
        if (data.has("url") && !data.path("url").asText().isBlank()) {
            validateActionConfiguration(node);
        } else if (data.has("url") && !data.get("url").isTextual()) {
            throw new BadRequestException("Notification URL must be a string");
        }
    }

    private void validateConditionConfiguration(JsonNode node) {
        JsonNode data = requireData(node, "Condition");
        JsonNode expression = data.get("expression");
        if (expression != null && !expression.isNull()) {
            if (!expression.isTextual() || !isValidConditionExpression(expression.asText())) {
                throw new BadRequestException("Condition expression must be a valid non-empty expression");
            }
            return;
        }

        JsonNode field = data.get("field");
        if (field == null || !field.isTextual() || !isValidInputPath(field.asText())) {
            throw new BadRequestException("Condition node requires a valid field or expression");
        }
        String operator = data.has("operator")
                ? text(data.get("operator")).toLowerCase(Locale.ROOT)
                : "equals";
        if (!data.path("operator").isMissingNode()
                && !data.path("operator").isTextual()) {
            throw new BadRequestException("Condition operator must be a string");
        }
        if (!CONDITION_OPERATORS.contains(operator)) {
            throw new BadRequestException("Unsupported condition operator: " + operator);
        }
        if (Set.of("equals", "==", "not_equals", "not-equals", "contains").contains(operator)) {
            JsonNode value = data.get("value");
            if (value == null || value.isNull() || value.isContainerNode()) {
                throw new BadRequestException("Condition operator requires a scalar value");
            }
        }
    }

    private boolean isValidConditionExpression(String expression) {
        String trimmed = expression.trim();
        if (trimmed.isEmpty()) return false;
        for (String operator : List.of("==", "!=", "contains")) {
            int index = trimmed.indexOf(operator);
            if (index >= 0) {
                String field = trimmed.substring(0, index).trim();
                String expected = trimmed.substring(index + operator.length()).trim();
                return isValidInputPath(field) && !expected.isEmpty();
            }
        }
        return isValidInputPath(trimmed);
    }

    private void validateActionConfiguration(JsonNode node) {
        JsonNode data = requireData(node, "Action");
        if (data.has("url")) {
            JsonNode url = data.get("url");
            if (!url.isTextual() || url.asText().isBlank()) {
                throw new BadRequestException("Action URL must be a non-empty string");
            }
            String method = data.path("method").asText("POST").toUpperCase(Locale.ROOT);
            if (!HTTP_METHODS.contains(method)) {
                throw new BadRequestException("Unsupported action HTTP method: " + method);
            }
            return;
        }

        JsonNode field = data.get("field");
        if (field != null && !field.isNull() && !field.isTextual()) {
            throw new BadRequestException("Action field must be a string");
        }
        if (field != null && field.isTextual() && !field.asText().isBlank()) {
            if (!data.has("value")) {
                throw new BadRequestException("Action field mapping requires a value");
            }
            JsonNode value = data.get("value");
            if (value.isNull() || value.isContainerNode()) {
                throw new BadRequestException("Action field mapping value must be a scalar");
            }
            return;
        }
        if (!data.has("output")) {
            throw new BadRequestException(
                    "Action node requires a URL, a field/value mapping, or an output");
        }
    }

    private void validateAiAgentConfiguration(JsonNode node) {
        JsonNode data = requireData(node, "AI agent");
        JsonNode message = data.get("message");
        if (message == null || message.isNull()) message = data.get("prompt");
        if (message == null || !message.isTextual() || message.asText().isBlank()) {
            throw new BadRequestException("AI agent node requires a non-empty message or prompt");
        }
    }

    private void validateDocumentParserConfiguration(JsonNode node) {
        JsonNode data = requireData(node, "Document parser");
        String filenameField = configuredInputField(data, "filenameField", "filename");
        String contentField = configuredInputField(data, "contentBase64Field", "contentBase64");
        if (filenameField.equals(contentField)) {
            throw new BadRequestException(
                    "Document parser filename and Base64 content mappings must be different");
        }
        if (data.has("outputField")) {
            JsonNode outputField = data.get("outputField");
            if (!outputField.isTextual() || outputField.asText().isBlank()) {
                throw new BadRequestException(
                        "Document parser outputField must be a non-empty string");
            }
        }
    }

    private String configuredInputField(JsonNode data, String name, String defaultValue) {
        if (!data.has(name)) return defaultValue;
        JsonNode field = data.get(name);
        if (!field.isTextual() || !isValidInputPath(field.asText())) {
            throw new BadRequestException(
                    "Document parser " + name + " must be a valid input path");
        }
        return field.asText();
    }

    private JsonNode requireData(JsonNode node, String nodeName) {
        JsonNode data = node.get("data");
        if (data == null || !data.isObject()) {
            throw new BadRequestException(nodeName + " node requires a data object");
        }
        return data;
    }

    private boolean isValidInputPath(String path) {
        return path != null && INPUT_PATH.matcher(path).matches();
    }

    private String nodeType(JsonNode node) {
        JsonNode type = node.has("type") ? node.get("type") : node.get("nodeType");
        return type == null
                ? ""
                : type.asText("").toLowerCase(Locale.ROOT).replace("-", "_");
    }

    private void detectCycle(Set<String> ids, Map<String, List<JsonNode>> outgoing) {
        Set<String> visiting = new HashSet<>();
        Set<String> visited = new HashSet<>();
        for (String id : ids) {
            if (!visited.contains(id) && hasCycle(id, outgoing, visiting, visited)) {
                throw new BadRequestException("Workflow definition contains a cycle");
            }
        }
    }

    private boolean hasCycle(
            String id,
            Map<String, List<JsonNode>> outgoing,
            Set<String> visiting,
            Set<String> visited
    ) {
        visiting.add(id);
        for (JsonNode edge : outgoing.getOrDefault(id, List.of())) {
            String target = text(edge.get("target"));
            if (visiting.contains(target) || (!visited.contains(target) && hasCycle(target, outgoing, visiting, visited))) {
                return true;
            }
        }
        visiting.remove(id);
        visited.add(id);
        return false;
    }

    private String text(JsonNode node) {
        return node == null || node.isNull() ? "" : node.asText("");
    }
}
