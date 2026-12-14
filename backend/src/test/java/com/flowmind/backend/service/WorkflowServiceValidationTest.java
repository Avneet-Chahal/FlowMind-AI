package com.flowmind.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import com.flowmind.backend.repository.WorkflowRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class WorkflowServiceValidationTest {
    private static final String VALID_DEFINITION = """
            {"nodes":[
              {"id":"trigger","type":"trigger"},
              {"id":"end","type":"end"}
            ],"edges":[{"source":"trigger","target":"end"}]}
            """;

    @Test
    void rejectsMissingOrBlankDefinitionOnCreation() {
        WorkflowRepository workflowRepository = mock(WorkflowRepository.class);
        WorkflowService service = service(workflowRepository, mock(WorkflowExecutionRepository.class));
        User user = User.builder().id(UUID.randomUUID()).build();

        for (String definition : new String[]{null, "", "   "}) {
            assertThrows(
                    BadRequestException.class,
                    () -> service.createWorkflow("name", "", "manual", definition, user)
            );
        }

        verify(workflowRepository, never()).save(any(Workflow.class));
    }

    @Test
    void rejectsBlankDefinitionOnUpdateWithoutMutatingWorkflow() {
        UUID userId = UUID.randomUUID();
        UUID workflowId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .name("Original")
                .workflowDefinition(VALID_DEFINITION)
                .user(User.builder().id(userId).build())
                .build();
        WorkflowRepository workflowRepository = mock(WorkflowRepository.class);
        when(workflowRepository.findByIdAndUserId(workflowId, userId))
                .thenReturn(Optional.of(workflow));
        WorkflowService service = service(workflowRepository, mock(WorkflowExecutionRepository.class));

        for (String definition : new String[]{"", "  "}) {
            assertThrows(
                    BadRequestException.class,
                    () -> service.updateWorkflow(
                            workflowId, userId, "Changed", null, null, definition)
            );
        }

        assertEquals("Original", workflow.getName());
        assertEquals(VALID_DEFINITION, workflow.getWorkflowDefinition());
        verify(workflowRepository, never()).save(any(Workflow.class));
    }

    @Test
    void preservesExistingDefinitionWhenUpdateOmitsDefinition() {
        UUID userId = UUID.randomUUID();
        UUID workflowId = UUID.randomUUID();
        Workflow workflow = Workflow.builder()
                .id(workflowId)
                .name("Original")
                .workflowDefinition(VALID_DEFINITION)
                .user(User.builder().id(userId).build())
                .build();
        WorkflowRepository workflowRepository = mock(WorkflowRepository.class);
        when(workflowRepository.findByIdAndUserId(workflowId, userId))
                .thenReturn(Optional.of(workflow));
        when(workflowRepository.save(any(Workflow.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        WorkflowService service = service(workflowRepository, mock(WorkflowExecutionRepository.class));

        Workflow updated = service.updateWorkflow(
                workflowId, userId, "Changed", null, null, null);

        assertEquals(VALID_DEFINITION, updated.getWorkflowDefinition());
        assertEquals("Changed", updated.getName());
        verify(workflowRepository).save(workflow);
    }

    private WorkflowService service(
            WorkflowRepository workflowRepository,
            WorkflowExecutionRepository executionRepository
    ) {
        return new WorkflowService(
                workflowRepository,
                new WorkflowDefinitionValidator(new ObjectMapper()),
                executionRepository
        );
    }
}
