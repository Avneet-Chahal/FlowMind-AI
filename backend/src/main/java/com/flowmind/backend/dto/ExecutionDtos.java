package com.flowmind.backend.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public final class ExecutionDtos {
    private ExecutionDtos() {}

    public record ExecuteRequest(Object input, String triggerType) {}

    public record NodeResultDto(
            UUID id,
            String nodeId,
            String nodeType,
            int sequence,
            String status,
            LocalDateTime startedAt,
            LocalDateTime finishedAt,
            Object input,
            Object output,
            String error
    ) {}

    public record ExecutionDto(
            UUID id,
            UUID workflowId,
            String workflowName,
            String status,
            String triggerType,
            LocalDateTime startedAt,
            LocalDateTime finishedAt,
            Object input,
            Object output,
            String error,
            List<NodeResultDto> nodeResults
    ) {}
}
