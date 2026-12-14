package com.flowmind.backend.controller;

import com.flowmind.backend.dto.ApiResponse;
import com.flowmind.backend.dto.ExecutionDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.Workflow;
import com.flowmind.backend.service.WorkflowExecutionService;
import com.flowmind.backend.service.WorkflowService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import java.util.Map;

@RestController
@RequestMapping("/workflow-executions")
public class WorkflowExecutionController {

    private final WorkflowExecutionService executionService;
    private final WorkflowService workflowService;

    public WorkflowExecutionController(
            WorkflowExecutionService executionService,
            WorkflowService workflowService
    ) {
        this.executionService = executionService;
        this.workflowService = workflowService;
    }

    @PostMapping("/workflows/{workflowId}")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ResponseEntity<ApiResponse<ExecutionDtos.ExecutionDto>> execute(
            @PathVariable UUID workflowId,
            @RequestBody(required = false) ExecutionDtos.ExecuteRequest request,
            @RequestHeader(name = "Authorization", required = false) String authorization,
            @AuthenticationPrincipal User user
    ) {
        Workflow workflow = workflowService.getWorkflowById(workflowId, user.getId());
        ExecutionDtos.ExecuteRequest safeRequest =
                request == null ? new ExecutionDtos.ExecuteRequest(Map.of(), "manual") : request;
        ExecutionDtos.ExecutionDto execution = executionService.execute(
                workflow,
                user.getId(),
                safeRequest.input(),
                safeRequest.triggerType(),
                authorization == null ? "" : authorization
        );
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success(execution, "Workflow execution completed"));
    }

    @GetMapping
    public ApiResponse<Page<ExecutionDtos.ExecutionDto>> list(
            @RequestParam(required = false) UUID workflowId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal User user
    ) {
        if (workflowId != null) {
            workflowService.getWorkflowById(workflowId, user.getId());
        }
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                safeSize,
                Sort.by(Sort.Direction.DESC, "startedAt")
        );
        return ApiResponse.success(
                executionService.list(user.getId(), workflowId, pageable));
    }

    @GetMapping("/{executionId}")
    public ApiResponse<ExecutionDtos.ExecutionDto> get(
            @PathVariable UUID executionId,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(executionService.get(executionId, user.getId()));
    }

    @PostMapping("/{executionId}/cancel")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ApiResponse<ExecutionDtos.ExecutionDto> cancel(
            @PathVariable UUID executionId,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(
                executionService.cancel(executionId, user.getId()),
                "Workflow execution cancelled");
    }
}
