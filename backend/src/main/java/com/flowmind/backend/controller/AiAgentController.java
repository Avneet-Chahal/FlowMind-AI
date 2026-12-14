package com.flowmind.backend.controller;

import com.flowmind.backend.dto.AiAgentDtos;
import com.flowmind.backend.dto.ApiResponse;
import com.flowmind.backend.model.User;
import com.flowmind.backend.service.AiAgentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/agents")
public class AiAgentController {

    private final AiAgentService agentService;

    public AiAgentController(AiAgentService agentService) {
        this.agentService = agentService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ResponseEntity<ApiResponse<AiAgentDtos.AgentResponse>> create(
            @Valid @RequestBody AiAgentDtos.AgentRequest request,
            @AuthenticationPrincipal User user
    ) {
        AiAgentDtos.AgentResponse agent =
                agentService.create(user.getId(), user, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(agent, "Agent created successfully"));
    }

    @GetMapping
    public ApiResponse<List<AiAgentDtos.AgentResponse>> list(
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(agentService.list(user.getId()));
    }

    @GetMapping("/{id}")
    public ApiResponse<AiAgentDtos.AgentResponse> get(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(agentService.get(id, user.getId()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ApiResponse<AiAgentDtos.AgentResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody AiAgentDtos.AgentRequest request,
            @AuthenticationPrincipal User user
    ) {
        AiAgentDtos.AgentResponse agent =
                agentService.update(id, user.getId(), request);
        return ApiResponse.success(agent, "Agent updated successfully");
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ApiResponse<Void> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user
    ) {
        agentService.delete(id, user.getId());
        return ApiResponse.success(null, "Agent deleted successfully");
    }
}
