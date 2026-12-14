package com.flowmind.backend.dto;

import com.flowmind.backend.model.Workflow;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WorkflowDtoTest {

    @Test
    void workflowDtoContainsOnlySafeWorkflowFieldsAndUsesFrontendStatusShape() {
        LocalDateTime createdAt = LocalDateTime.parse("2026-01-02T03:04:05");
        LocalDateTime updatedAt = LocalDateTime.parse("2026-02-03T04:05:06");
        Workflow workflow = Workflow.builder()
                .id(UUID.randomUUID())
                .name("Weekly report")
                .status(Workflow.Status.ACTIVE)
                .triggerType("manual")
                .workflowDefinition("{\"nodes\":[]}")
                .createdAt(createdAt)
                .updatedAt(updatedAt)
                .build();

        WorkflowDto response = WorkflowDto.from(workflow);

        assertEquals("active", response.status());
        assertEquals(createdAt, response.createdAt());
        assertEquals(updatedAt, response.updatedAt());
        assertTrue(java.util.Arrays.stream(WorkflowDto.class.getRecordComponents())
                .noneMatch(component -> component.getType().getSimpleName().equals("User")));
        assertFalse(java.util.Arrays.stream(WorkflowDto.class.getRecordComponents())
                .anyMatch(component -> component.getName().equals("password")));
    }
}
