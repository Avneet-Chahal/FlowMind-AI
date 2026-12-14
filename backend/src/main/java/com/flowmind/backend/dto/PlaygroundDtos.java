package com.flowmind.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class PlaygroundDtos {
    private PlaygroundDtos() {}

    public record CreateSessionRequest(
            @Size(max = 128)
            String knowledgeBaseId
    ) {}

    public record SaveExchangeRequest(
            @NotBlank
            @Size(max = 5000)
            String question,
            @NotBlank
            @Size(max = 50000)
            String answer,
            @Size(max = 20)
            List<Map<String, Object>> sources
    ) {}

    public record MessageDto(
            UUID id,
            String role,
            String content,
            List<Map<String, Object>> sources,
            LocalDateTime createdAt
    ) {}

    public record SessionSummaryDto(
            UUID id,
            String title,
            String knowledgeBaseId,
            int messageCount,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record SessionDto(
            UUID id,
            String title,
            String knowledgeBaseId,
            List<MessageDto> messages,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record ExchangeResponse(
            SessionSummaryDto session,
            List<MessageDto> messages
    ) {}
}
