package com.flowmind.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import com.flowmind.backend.repository.WorkflowRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class WorkflowServiceDeletionTest {

    @Test
    void archivesInsteadOfDeletingWorkflowWithHistory() {
        UUID userId = UUID.randomUUID();
        UUID workflowId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .name("Historical workflow")
                .status(Workflow.Status.ACTIVE)
                .user(User.builder().id(userId).build())
                .build();

        WorkflowRepository workflowRepository = mock(WorkflowRepository.class);
        WorkflowExecutionRepository executionRepository = mock(WorkflowExecutionRepository.class);
        when(workflowRepository.findByIdAndUserId(workflowId, userId))
                .thenReturn(Optional.of(workflow));
        when(executionRepository.existsByWorkflowId(workflowId)).thenReturn(true);

        WorkflowService service = new WorkflowService(
                workflowRepository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                executionRepository
        );

        service.deleteWorkflow(workflowId, userId);

        assertEquals(Workflow.Status.ARCHIVED, workflow.getStatus());
        verify(workflowRepository).save(workflow);
        verify(workflowRepository, never()).delete(any());
    }

    @Test
    void deletesUnusedWorkflow() {
        UUID userId = UUID.randomUUID();
        UUID workflowId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .name("Unused workflow")
                .status(Workflow.Status.DRAFT)
                .user(User.builder().id(userId).build())
                .build();

        WorkflowRepository workflowRepository = mock(WorkflowRepository.class);
        WorkflowExecutionRepository executionRepository = mock(WorkflowExecutionRepository.class);
        when(workflowRepository.findByIdAndUserId(workflowId, userId))
                .thenReturn(Optional.of(workflow));
        when(executionRepository.existsByWorkflowId(workflowId)).thenReturn(false);

        WorkflowService service = new WorkflowService(
                workflowRepository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                executionRepository
        );

        service.deleteWorkflow(workflowId, userId);

        verify(workflowRepository).delete(workflow);
        verify(workflowRepository, never()).save(any());
    }
}
