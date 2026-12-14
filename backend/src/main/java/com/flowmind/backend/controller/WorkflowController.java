
package com.flowmind.backend.controller;

import com.flowmind.backend.dto.ApiResponse;
import com.flowmind.backend.dto.ExecutionDtos;
import com.flowmind.backend.dto.WorkflowDto;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.service.WorkflowService;
import com.flowmind.backend.service.WorkflowExecutionService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/workflows")
public class WorkflowController {

    private final WorkflowService workflowService;
    private final WorkflowExecutionService workflowExecutionService;

    public WorkflowController(
            WorkflowService workflowService,
            WorkflowExecutionService workflowExecutionService
    ) {
        this.workflowService = workflowService;
        this.workflowExecutionService = workflowExecutionService;
    }

    private UUID getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        User user = (User) auth.getPrincipal();
        return user.getId();
    }

    // Create workflow
    @PostMapping
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowDto>> createWorkflow(
            @RequestBody Map<String, String> request) {

        User user = (User) SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getPrincipal();

        Workflow workflow = workflowService.createWorkflow(
                request.get("name"),
                request.get("description"),
                request.get("triggerType"),
                request.get("workflowDefinition"),
                user);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(WorkflowDto.from(workflow),
                        "Workflow created successfully"));
    }

    // Get all workflows
    @GetMapping
    public ResponseEntity<ApiResponse<List<WorkflowDto>>> getAllWorkflows() {

        List<WorkflowDto> workflows = workflowService.getAllWorkflows(getCurrentUserId())
                .stream()
                .map(WorkflowDto::from)
                .collect(Collectors.toList());

        return ResponseEntity.ok(
                ApiResponse.success(workflows));
    }

    // Get workflow by ID
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<WorkflowDto>> getWorkflow(
            @PathVariable UUID id) {

        Workflow workflow = workflowService.getWorkflowById(
                id, getCurrentUserId());

        return ResponseEntity.ok(ApiResponse.success(WorkflowDto.from(workflow)));
    }

    // Update workflow
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowDto>> updateWorkflow(
            @PathVariable UUID id,
            @RequestBody Map<String, String> request) {

        Workflow workflow = workflowService.updateWorkflow(
                id,
                getCurrentUserId(),
                request.get("name"),
                request.get("description"),
                request.get("triggerType"),
                request.get("workflowDefinition"));

        return ResponseEntity.ok(
                ApiResponse.success(WorkflowDto.from(workflow),
                        "Workflow updated successfully"));
    }

    // Delete workflow
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteWorkflow(
            @PathVariable UUID id) {

        workflowService.deleteWorkflow(id, getCurrentUserId());

        return ResponseEntity.ok(
                ApiResponse.success(null,
                        "Workflow deleted successfully"));
    }

    // Update workflow status
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowDto>> updateStatus(
            @PathVariable UUID id,
            @RequestBody Map<String, String> request) {

        String requestedStatus = request.get("status");
        if (requestedStatus == null || requestedStatus.isBlank()) {
            throw new BadRequestException("Workflow status is required");
        }
        Workflow.Status status;
        try {
            status = Workflow.Status.valueOf(requestedStatus.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid workflow status: " + requestedStatus);
        }

        Workflow workflow = workflowService.updateWorkflowStatus(
                id, getCurrentUserId(), status);

        return ResponseEntity.ok(
                ApiResponse.success(WorkflowDto.from(workflow),
                        "Workflow status updated successfully"));
    }

    @PostMapping("/{id}/execute")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ResponseEntity<ApiResponse<ExecutionDtos.ExecutionDto>> executeWorkflow(
            @PathVariable UUID id,
            @RequestBody(required = false) ExecutionDtos.ExecuteRequest request,
            @RequestHeader(name = "Authorization", required = false) String authorization,
            @AuthenticationPrincipal User user
    ) {
        Workflow workflow = workflowService.getWorkflowById(id, user.getId());
        ExecutionDtos.ExecuteRequest safeRequest =
                request == null
                        ? new ExecutionDtos.ExecuteRequest(Map.of(), "manual")
                        : request;

        ExecutionDtos.ExecutionDto execution = workflowExecutionService.execute(
                workflow,
                user.getId(),
                safeRequest.input(),
                safeRequest.triggerType(),
                authorization == null ? "" : authorization
        );
        String message = switch (execution.status()) {
            case "completed" -> "Workflow execution completed";
            case "failed" -> "Workflow execution failed";
            case "cancelled" -> "Workflow execution cancelled";
            default -> "Workflow execution status: " + execution.status();
        };
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success(execution, message));
    }
}
