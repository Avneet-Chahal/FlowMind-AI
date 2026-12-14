package com.flowmind.backend.controller;

import com.flowmind.backend.dto.ApiResponse;
import com.flowmind.backend.dto.PlaygroundDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.service.PlaygroundService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/playground/sessions")
public class PlaygroundController {

    private static final Logger logger = LoggerFactory.getLogger(PlaygroundController.class);
    private final PlaygroundService playgroundService;

    public PlaygroundController(PlaygroundService playgroundService) {
        this.playgroundService = playgroundService;
    }

    @GetMapping
    public ApiResponse<List<PlaygroundDtos.SessionSummaryDto>> listSessions(
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(playgroundService.listSessions(user.getId()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PlaygroundDtos.SessionDto>> createSession(
            @Valid @RequestBody PlaygroundDtos.CreateSessionRequest request,
            @AuthenticationPrincipal User user
    ) {
        PlaygroundDtos.SessionDto session = playgroundService.createSession(
                user.getId(),
                user,
                request
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(session, "Playground session created"));
    }

    @GetMapping("/{sessionId}")
    public ApiResponse<PlaygroundDtos.SessionDto> getSession(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(playgroundService.getSession(sessionId, user.getId()));
    }

    @PostMapping("/{sessionId}/exchanges")
    public ApiResponse<PlaygroundDtos.ExchangeResponse> saveExchange(
            @PathVariable UUID sessionId,
            @Valid @RequestBody PlaygroundDtos.SaveExchangeRequest request,
            @AuthenticationPrincipal User user,
            HttpServletRequest servletRequest
    ) {
        try {
            return ApiResponse.success(
                    playgroundService.saveExchange(sessionId, user.getId(), request),
                    "Playground exchange saved"
            );
        } catch (RuntimeException exception) {
            logger.error(
                    "Failed to save Playground exchange at POST /api/playground/sessions/{sessionId}/exchanges; requestId="
                            + getRequestId(servletRequest),
                    exception
            );
            throw exception;
        }
    }

    private String getRequestId(HttpServletRequest request) {
        String requestId = request.getRequestId();
        if (requestId == null || requestId.isBlank()) {
            return "unavailable";
        }

        return requestId.length() > 128 ? requestId.substring(0, 128) : requestId;
    }
}
