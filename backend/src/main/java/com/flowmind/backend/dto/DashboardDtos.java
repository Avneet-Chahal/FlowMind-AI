package com.flowmind.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public class DashboardDtos {

    public record OverviewDto(
            int totalWorkflows,
            int activeAgents,
            int successfulExecutions,
            int totalDocuments
    ) {}

    public record WorkflowActivityDto(
            String id,
            String name,
            String status,
            LocalDateTime triggeredAt,
            Long duration,
            int executionCount
    ) {}

    public record ExecutionDataPointDto(
            String date,
            int successful,
            int failed,
            int total
    ) {}

    public record AnalyticsSummaryDto(
            String range,
            long totalExecutions,
            long successfulExecutions,
            long failedExecutions,
            Double successRate,
            Long averageDurationMs,
            long durationSamples,
            List<AnalyticsTimePointDto> timeline,
            List<TriggerDistributionDto> triggerDistribution,
            List<WorkflowRankingDto> topWorkflows
    ) {}

    public record AnalyticsTimePointDto(
            String date,
            long total,
            long successful,
            long failed,
            long other,
            Long averageDurationMs,
            long durationSamples
    ) {}

    public record TriggerDistributionDto(
            String triggerType,
            long executions
    ) {}

    public record WorkflowRankingDto(
            String id,
            String name,
            String triggerType,
            long executions,
            Double successRate,
            Long averageDurationMs
    ) {}

    public record IncidentDto(
            String id,
            String executionId,
            String workflowId,
            String workflowName,
            String nodeId,
            String nodeType,
            String status,
            String severity,
            LocalDateTime timestamp,
            String error
    ) {}

    public record ActivityEventDto(
            String id,
            String type,
            String title,
            String description,
            LocalDateTime timestamp
    ) {}

    public record NodeLogDto(
            String id,
            String level,
            String nodeId,
            String nodeType,
            String message,
            String status,
            LocalDateTime timestamp,
            Object input,
            Object output,
            String error
    ) {}

    public record ExecutionMonitoringDto(
            String id,
            String workflowId,
            String workflowName,
            String status,
            String triggerType,
            LocalDateTime startedAt,
            LocalDateTime finishedAt,
            Long duration,
            Object input,
            Object output,
            String error,
            List<NodeLogDto> logs
    ) {}
}

