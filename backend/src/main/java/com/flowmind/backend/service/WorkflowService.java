
package com.flowmind.backend.service;

import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.repository.WorkflowRepository;
import com.flowmind.backend.repository.WorkflowExecutionRepository;
import com.flowmind.backend.exception.BadRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class WorkflowService {

    private final WorkflowRepository workflowRepository;
    private final WorkflowDefinitionValidator workflowDefinitionValidator;
    private final WorkflowExecutionRepository workflowExecutionRepository;

    // Create a new workflow
    public Workflow createWorkflow(
            String name,
            String description,
            String triggerType,
            String workflowDefinition,
            User user) {
        workflowDefinitionValidator.parseAndValidate(workflowDefinition);
        Workflow workflow = Workflow.builder()
                .name(name)
                .description(description)
                .triggerType(triggerType)
                .workflowDefinition(workflowDefinition)
                .status(Workflow.Status.DRAFT)
                .user(user)
                .build();

        return workflowRepository.save(workflow);
    }

    // Get all workflows belonging to the logged-in user
    @Transactional(readOnly = true)
    public List<Workflow> getAllWorkflows(UUID userId) {
        return workflowRepository.findByUserId(userId);
    }

    // Get a particular workflow
    @Transactional(readOnly = true)
    public Workflow getWorkflowById(UUID workflowId, UUID userId) {
        return workflowRepository
                .findByIdAndUserId(workflowId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Workflow not found or access denied"));
    }

    // Update workflow details
    public Workflow updateWorkflow(
            UUID workflowId,
            UUID userId,
            String name,
            String description,
            String triggerType,
            String workflowDefinition) {
        Workflow workflow = getWorkflowById(workflowId, userId);

        if (workflowDefinition != null) {
            workflowDefinitionValidator.parseAndValidate(workflowDefinition);
        }

        if (name != null && !name.isBlank()) {
            workflow.setName(name);
        }

        if (description != null) {
            workflow.setDescription(description);
        }

        if (triggerType != null) {
            workflow.setTriggerType(triggerType);
        }

        if (workflowDefinition != null) {
            workflow.setWorkflowDefinition(workflowDefinition);
        }

        return workflowRepository.save(workflow);
    }

    // Delete workflow
    public void deleteWorkflow(UUID workflowId, UUID userId) {
        Workflow workflow = getWorkflowById(workflowId, userId);
        if (workflowExecutionRepository.existsByWorkflowId(workflowId)) {
            workflow.setStatus(Workflow.Status.ARCHIVED);
            workflowRepository.save(workflow);
            return;
        }
        workflowRepository.delete(workflow);
    }

    // Change workflow status
    public Workflow updateWorkflowStatus(
            UUID workflowId,
            UUID userId,
            Workflow.Status status) {
        Workflow workflow = getWorkflowById(workflowId, userId);
        workflow.setStatus(status);

        return workflowRepository.save(workflow);
    }

    // Count all workflows
    @Transactional(readOnly = true)
    public long countWorkflows(UUID userId) {
        return workflowRepository.countByUserId(userId);
    }
}
