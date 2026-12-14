package com.flowmind.backend.dto;

import com.flowmind.backend.model.AiAgent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

public final class AiAgentDtos {
    private AiAgentDtos() {}

    public record AgentRequest(
            @NotBlank(message = "Name is required")
            @Size(max = 80, message = "Name must be at most 80 characters")
            String name,
            @Size(max = 240, message = "Description must be at most 240 characters")
            String description,
            @Size(max = 4000, message = "Instructions must be at most 4000 characters")
            String instructions,
            List<String> enabledTools,
            String status
    ) {}

    public record AgentResponse(
            UUID id,
            String name,
            String description,
            String instructions,
            List<String> enabledTools,
            String status,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        public static AgentResponse from(AiAgent agent) {
            return new AgentResponse(
                    agent.getId(),
                    agent.getName(),
                    agent.getDescription(),
                    agent.getInstructions(),
                    List.copyOf(agent.getEnabledTools()),
                    agent.getStatus().name().toLowerCase(Locale.ROOT),
                    agent.getCreatedAt(),
                    agent.getUpdatedAt()
            );
        }
    }
}
