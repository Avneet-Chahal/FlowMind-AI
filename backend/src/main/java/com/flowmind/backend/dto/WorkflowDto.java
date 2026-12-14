
package com.flowmind.backend.dto;

import com.flowmind.backend.model.Workflow;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

public record WorkflowDto(
        UUID id,
        String name,
        String description,
        String status,
        String triggerType,
        String workflowDefinition,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
    public static WorkflowDto from(Workflow workflow) {
        return new WorkflowDto(
                workflow.getId(),
                workflow.getName(),
                workflow.getDescription(),
                workflow.getStatus().name().toLowerCase(Locale.ROOT),
                workflow.getTriggerType(),
                workflow.getWorkflowDefinition(),
                workflow.getCreatedAt(),
                workflow.getUpdatedAt());
    }
}
