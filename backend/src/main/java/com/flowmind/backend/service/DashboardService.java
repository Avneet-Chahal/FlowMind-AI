package com.flowmind.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.dto.DashboardDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.AiAgent;
import com.flowmind.backend.model.WorkflowExecution;
import com.flowmind.backend.model.WorkflowNodeResult;
import com.flowmind.backend.repository.AiAgentRepository;
import com.flowmind.backend.repository.KnowledgeDocumentRepository;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import com.flowmind.backend.repository.WorkflowRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Provides dashboard data from persisted workflow, agent, execution, and knowledge records. */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final DateTimeFormatter ANALYTICS_HOUR_FORMATTER =
            DateTimeFormatter.ofPattern("HH:mm");

    private final WorkflowRepository workflowRepository;
    private final WorkflowExecutionRepository executionRepository;
    private final AiAgentRepository aiAgentRepository;
    private final KnowledgeDocumentRepository knowledgeDocumentRepository;
    private final ObjectMapper objectMapper;

    public DashboardDtos.OverviewDto getOverview(UUID userId) {
        long totalWorkflows = workflowRepository.countByUserId(userId);
        long successfulExecutions = executionRepository.countByUserIdAndStatus(
                userId, WorkflowExecution.Status.COMPLETED);
        long activeAgents = aiAgentRepository.countByUserIdAndStatus(
                userId, AiAgent.Status.ACTIVE);
        long totalDocuments =
                knowledgeDocumentRepository.countDistinctLogicalDocumentsByUserId(userId);
        return new DashboardDtos.OverviewDto(
                (int) totalWorkflows,
                (int) activeAgents,
                (int) successfulExecutions,
                (int) totalDocuments
        );
    }

    public List<DashboardDtos.WorkflowActivityDto> getRecentWorkflows(UUID userId) {
        Map<UUID, List<WorkflowExecution>> executionsByWorkflow = new LinkedHashMap<>();
        for (WorkflowExecution execution : executionRepository.findByUserIdOrderByStartedAtDesc(userId)) {
            executionsByWorkflow
                    .computeIfAbsent(execution.getWorkflow().getId(), ignored -> new java.util.ArrayList<>())
                    .add(execution);
        }
        return executionsByWorkflow.entrySet().stream()
                .map(entry -> {
                    List<WorkflowExecution> executions = entry.getValue();
                    WorkflowExecution latest = executions.get(0);
                    return new DashboardDtos.WorkflowActivityDto(
                            latest.getWorkflow().getId().toString(),
                            latest.getWorkflow().getName(),
                            latest.getStatus().name().toLowerCase(Locale.ROOT),
                            latest.getStartedAt(),
                            durationMillis(latest),
                            executions.size()
                    );
                })
                .limit(10)
                .toList();
    }

    public List<DashboardDtos.ExecutionDataPointDto> getExecutionAnalytics(UUID userId) {
        return getExecutionAnalytics(userId, "30d");
    }

    public List<DashboardDtos.ExecutionDataPointDto> getExecutionAnalytics(
            UUID userId,
            String range
    ) {
        int days = switch (range == null ? "" : range) {
            case "7d" -> 7;
            case "30d" -> 30;
            case "90d" -> 90;
            default -> throw new BadRequestException(
                    "Unsupported execution analytics range. Use 7d, 30d, or 90d"
            );
        };
        LocalDate today = LocalDate.now();
        LocalDate firstDay = today.minusDays(days - 1L);
        LocalDate dayAfterToday = today.plusDays(1);
        LocalDateTime from = firstDay.atStartOfDay();
        LocalDateTime before = dayAfterToday.atStartOfDay();
        Map<LocalDate, int[]> byDate = new LinkedHashMap<>();
        for (int offset = days - 1; offset >= 0; offset--) {
            byDate.put(today.minusDays(offset), new int[]{0, 0});
        }
        for (WorkflowExecution execution : executionRepository
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        userId,
                        from,
                        before
                )) {
            LocalDate date = execution.getStartedAt().toLocalDate();
            int[] counts = byDate.get(date);
            if (counts == null) continue;
            if (execution.getStatus() == WorkflowExecution.Status.COMPLETED) counts[0]++;
            if (execution.getStatus() == WorkflowExecution.Status.FAILED) counts[1]++;
        }
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE;
        return byDate.entrySet().stream()
                .map(entry -> {
                    int[] counts = entry.getValue();
                    int successful = counts[0];
                    int failed = counts[1];
                    return new DashboardDtos.ExecutionDataPointDto(
                            entry.getKey().format(formatter),
                            successful,
                            failed,
                            successful + failed
                    );
                })
                .toList();
    }

    public DashboardDtos.AnalyticsSummaryDto getAnalyticsSummary(UUID userId, String range) {
        AnalyticsWindow window = analyticsWindow(range);
        List<WorkflowExecution> executions = executionRepository
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtAsc(
                        userId,
                        window.from(),
                        window.to()
                );

        Map<String, AnalyticsBucket> timeline = createTimeline(window);
        Map<String, Long> triggerCounts = new HashMap<>();
        Map<UUID, WorkflowAnalytics> workflowAnalytics = new HashMap<>();
        AnalyticsBucket overall = new AnalyticsBucket();

        for (WorkflowExecution execution : executions) {
            overall.add(execution);
            String triggerType = normalizeTriggerType(execution.getTriggerType());
            triggerCounts.merge(triggerType, 1L, Long::sum);

            String bucketKey = timelineKey(execution.getStartedAt(), window);
            AnalyticsBucket bucket = timeline.get(bucketKey);
            if (bucket != null) {
                bucket.add(execution);
            }

            workflowAnalytics.computeIfAbsent(
                    execution.getWorkflow().getId(),
                    ignored -> new WorkflowAnalytics(
                            execution.getWorkflow().getId(),
                            execution.getWorkflow().getName()
                    )
            ).add(execution, triggerType);
        }

        List<DashboardDtos.AnalyticsTimePointDto> timelineDtos = timeline.entrySet().stream()
                .map(entry -> entry.getValue().toDto(entry.getKey()))
                .toList();
        List<DashboardDtos.TriggerDistributionDto> triggerDtos = triggerCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .map(entry -> new DashboardDtos.TriggerDistributionDto(
                        entry.getKey(),
                        entry.getValue()
                ))
                .toList();
        List<DashboardDtos.WorkflowRankingDto> workflowDtos = workflowAnalytics.values().stream()
                .sorted(Comparator.comparingLong(WorkflowAnalytics::executions).reversed()
                        .thenComparing(
                                WorkflowAnalytics::name,
                                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)
                        )
                        .thenComparing(WorkflowAnalytics::id))
                .limit(5)
                .map(WorkflowAnalytics::toDto)
                .toList();

        return new DashboardDtos.AnalyticsSummaryDto(
                window.range(),
                overall.total,
                overall.successful,
                overall.failed,
                successRate(overall.successful, overall.failed),
                overall.averageDurationMs(),
                overall.durationSamples,
                timelineDtos,
                triggerDtos,
                workflowDtos
        );
    }

    public List<DashboardDtos.ActivityEventDto> getRecentActivity(UUID userId) {
        return executionRepository.findByUserIdOrderByStartedAtDesc(userId).stream()
                .limit(20)
                .map(execution -> new DashboardDtos.ActivityEventDto(
                        execution.getId().toString(),
                        "workflow_" + execution.getStatus().name().toLowerCase(Locale.ROOT),
                        execution.getWorkflow().getName(),
                        executionDescription(execution),
                        execution.getStartedAt()
                ))
                .toList();
    }

    public List<DashboardDtos.IncidentDto> getRecentIncidents(UUID userId) {
        return executionRepository.findFailureCandidatesByUserId(
                        userId,
                        WorkflowExecution.Status.FAILED,
                        WorkflowNodeResult.Status.FAILED
                ).stream()
                .flatMap(execution -> {
                    List<WorkflowNodeResult> failedNodes = execution.getNodeResults().stream()
                            .filter(node -> node.getStatus() == WorkflowNodeResult.Status.FAILED)
                            .toList();
                    if (!failedNodes.isEmpty()) {
                        return failedNodes.stream().map(node -> toNodeIncident(execution, node));
                    }
                    if (execution.getStatus() == WorkflowExecution.Status.FAILED) {
                        return java.util.stream.Stream.of(toExecutionIncident(execution));
                    }
                    return java.util.stream.Stream.empty();
                })
                .sorted(Comparator.comparing(DashboardDtos.IncidentDto::timestamp).reversed()
                        .thenComparing(DashboardDtos.IncidentDto::id))
                .toList();
    }

    public DashboardDtos.ExecutionMonitoringDto getExecution(UUID executionId, UUID userId) {
        WorkflowExecution execution = executionRepository.findByIdAndUserId(executionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Execution not found or access denied"));
        List<DashboardDtos.NodeLogDto> logs = execution.getNodeResults().stream()
                .sorted(java.util.Comparator.comparingInt(WorkflowNodeResult::getSequenceIndex))
                .map(node -> new DashboardDtos.NodeLogDto(
                        node.getId() == null ? null : node.getId().toString(),
                        node.getStatus() == WorkflowNodeResult.Status.FAILED
                                ? "error"
                                : node.getStatus() == WorkflowNodeResult.Status.RUNNING
                                        ? "info"
                                        : "info",
                        node.getNodeId(),
                        node.getNodeType(),
                        nodeLogMessage(node),
                        node.getStatus().name().toLowerCase(Locale.ROOT),
                        node.getFinishedAt() != null ? node.getFinishedAt() : node.getStartedAt(),
                        readJson(node.getInput()),
                        readJson(node.getOutput()),
                        node.getError()
                ))
                .toList();
        return new DashboardDtos.ExecutionMonitoringDto(
                execution.getId().toString(),
                execution.getWorkflow().getId().toString(),
                execution.getWorkflow().getName(),
                execution.getStatus().name().toLowerCase(Locale.ROOT),
                execution.getTriggerType(),
                execution.getStartedAt(),
                execution.getFinishedAt(),
                durationMillis(execution),
                readJson(execution.getInput()),
                readJson(execution.getOutput()),
                execution.getError(),
                logs
        );
    }

    private DashboardDtos.IncidentDto toNodeIncident(
            WorkflowExecution execution,
            WorkflowNodeResult node
    ) {
        return new DashboardDtos.IncidentDto(
                node.getId().toString(),
                execution.getId().toString(),
                execution.getWorkflow().getId().toString(),
                execution.getWorkflow().getName(),
                node.getNodeId(),
                node.getNodeType(),
                node.getStatus().name().toLowerCase(Locale.ROOT),
                null,
                node.getFinishedAt() != null ? node.getFinishedAt() : node.getStartedAt(),
                node.getError() != null ? node.getError() : execution.getError()
        );
    }

    private DashboardDtos.IncidentDto toExecutionIncident(WorkflowExecution execution) {
        return new DashboardDtos.IncidentDto(
                "execution:" + execution.getId(),
                execution.getId().toString(),
                execution.getWorkflow().getId().toString(),
                execution.getWorkflow().getName(),
                null,
                null,
                execution.getStatus().name().toLowerCase(Locale.ROOT),
                null,
                execution.getFinishedAt() != null
                        ? execution.getFinishedAt()
                        : execution.getStartedAt(),
                execution.getError()
        );
    }

    private Long durationMillis(WorkflowExecution execution) {
        LocalDateTime end = execution.getFinishedAt();
        if (end == null) end = execution.getStatus() == WorkflowExecution.Status.RUNNING
                ? LocalDateTime.now()
                : execution.getStartedAt();
        return Duration.between(execution.getStartedAt(), end).toMillis();
    }

    private AnalyticsWindow analyticsWindow(String range) {
        LocalDateTime now = LocalDateTime.now();
        if ("24h".equals(range)) {
            return new AnalyticsWindow(range, now.minusHours(24), now, true, 24);
        }

        int days = switch (range == null ? "" : range) {
            case "7d" -> 7;
            case "30d" -> 30;
            case "90d" -> 90;
            default -> throw new BadRequestException(
                    "Unsupported analytics range. Use 24h, 7d, 30d, or 90d"
            );
        };
        LocalDateTime from = now.minusDays(days);
        int bucketCount = Math.toIntExact(
                ChronoUnit.DAYS.between(from.toLocalDate(), now.minusNanos(1).toLocalDate()) + 1
        );
        return new AnalyticsWindow(
                range,
                from,
                now,
                false,
                bucketCount
        );
    }

    private Map<String, AnalyticsBucket> createTimeline(AnalyticsWindow window) {
        Map<String, AnalyticsBucket> timeline = new LinkedHashMap<>();
        for (int index = 0; index < window.bucketCount(); index++) {
            String label = window.hourly()
                    ? window.from().plusHours(index).format(ANALYTICS_HOUR_FORMATTER)
                    : window.from().toLocalDate().plusDays(index)
                            .format(DateTimeFormatter.ISO_LOCAL_DATE);
            timeline.put(label, new AnalyticsBucket());
        }
        return timeline;
    }

    private String timelineKey(LocalDateTime startedAt, AnalyticsWindow window) {
        if (window.hourly()) {
            long bucketIndex = Duration.between(window.from(), startedAt).toHours();
            if (bucketIndex < 0 || bucketIndex >= window.bucketCount()) return "";
            return window.from().plusHours(bucketIndex).format(ANALYTICS_HOUR_FORMATTER);
        }
        return startedAt.toLocalDate().format(DateTimeFormatter.ISO_LOCAL_DATE);
    }

    private String normalizeTriggerType(String triggerType) {
        if (triggerType == null || triggerType.isBlank()) return "unknown";
        return triggerType.trim().toLowerCase(Locale.ROOT);
    }

    private static Double successRate(long successful, long failed) {
        long finishedOutcomes = successful + failed;
        if (finishedOutcomes == 0) return null;
        return (double) successful / finishedOutcomes * 100;
    }

    private Long finishedDurationMillis(WorkflowExecution execution) {
        if (execution.getFinishedAt() == null) return null;
        long duration = Duration.between(execution.getStartedAt(), execution.getFinishedAt()).toMillis();
        return duration >= 0 ? duration : null;
    }

    private record AnalyticsWindow(
            String range,
            LocalDateTime from,
            LocalDateTime to,
            boolean hourly,
            int bucketCount
    ) {}

    private final class AnalyticsBucket {
        private long total;
        private long successful;
        private long failed;
        private long durationSum;
        private long durationSamples;

        private void add(WorkflowExecution execution) {
            total++;
            if (execution.getStatus() == WorkflowExecution.Status.COMPLETED) successful++;
            if (execution.getStatus() == WorkflowExecution.Status.FAILED) failed++;
            Long duration = finishedDurationMillis(execution);
            if (duration != null) {
                durationSum += duration;
                durationSamples++;
            }
        }

        private Long averageDurationMs() {
            if (durationSamples == 0) return null;
            return Math.round((double) durationSum / durationSamples);
        }

        private DashboardDtos.AnalyticsTimePointDto toDto(String date) {
            return new DashboardDtos.AnalyticsTimePointDto(
                    date,
                    total,
                    successful,
                    failed,
                    total - successful - failed,
                    averageDurationMs(),
                    durationSamples
            );
        }
    }

    private final class WorkflowAnalytics {
        private final UUID id;
        private final String name;
        private final Set<String> triggerTypes = new LinkedHashSet<>();
        private long executions;
        private long successful;
        private long failed;
        private long durationSum;
        private long durationSamples;

        private WorkflowAnalytics(UUID id, String name) {
            this.id = id;
            this.name = name;
        }

        private void add(WorkflowExecution execution, String triggerType) {
            executions++;
            triggerTypes.add(triggerType);
            if (execution.getStatus() == WorkflowExecution.Status.COMPLETED) successful++;
            if (execution.getStatus() == WorkflowExecution.Status.FAILED) failed++;
            Long duration = finishedDurationMillis(execution);
            if (duration != null) {
                durationSum += duration;
                durationSamples++;
            }
        }

        private long executions() {
            return executions;
        }

        private String name() {
            return name;
        }

        private UUID id() {
            return id;
        }

        private DashboardDtos.WorkflowRankingDto toDto() {
            String triggerType = triggerTypes.size() == 1
                    ? triggerTypes.iterator().next()
                    : triggerTypes.size() > 1 ? "mixed" : "unknown";
            Long averageDuration = durationSamples == 0
                    ? null
                    : Math.round((double) durationSum / durationSamples);
            return new DashboardDtos.WorkflowRankingDto(
                    id.toString(),
                    name,
                    triggerType,
                    executions,
                    successRate(successful, failed),
                    averageDuration
            );
        }
    }

    private String executionDescription(WorkflowExecution execution) {
        if (execution.getStatus() == WorkflowExecution.Status.FAILED) {
            return execution.getError() == null
                    ? "Workflow execution failed"
                    : execution.getError();
        }
        return "Workflow " + execution.getStatus().name().toLowerCase(Locale.ROOT);
    }

    private String nodeLogMessage(WorkflowNodeResult node) {
        if (node.getStatus() == WorkflowNodeResult.Status.FAILED) {
            return node.getError() == null
                    ? "Node execution failed"
                    : node.getError();
        }
        return "Node " + node.getStatus().name().toLowerCase(Locale.ROOT);
    }

    private Object readJson(String json) {
        if (json == null || json.isBlank()) return null;
        try {
            return objectMapper.readValue(json, Object.class);
        } catch (JsonProcessingException ex) {
            return json;
        }
    }
}

