package com.flowmind.backend.service;

import com.flowmind.backend.dto.AiAgentDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.AiAgent;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.AiAgentRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AiAgentServiceTest {

    @Test
    void createsAgentForAuthenticatedUser() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).build();
        AiAgentRepository repository = mock(AiAgentRepository.class);
        when(repository.save(any(AiAgent.class))).thenAnswer(invocation -> {
            AiAgent agent = invocation.getArgument(0);
            agent.setId(UUID.randomUUID());
            agent.setCreatedAt(LocalDateTime.parse("2026-11-24T00:00:00"));
            agent.setUpdatedAt(LocalDateTime.parse("2026-11-24T00:00:00"));
            return agent;
        });

        AiAgentService service = new AiAgentService(repository);
        AiAgentDtos.AgentResponse result = service.create(
                userId,
                user,
                new AiAgentDtos.AgentRequest(
                        "Research agent",
                        "Researches documents",
                        "Use sources",
                        List.of("knowledge_search", "document_analysis"),
                        "active"
                )
        );

        assertEquals("Research agent", result.name());
        assertEquals("active", result.status());
        assertEquals(List.of("knowledge_search", "document_analysis"),
                result.enabledTools());
    }

    @Test
    void rejectsUnsupportedTool() {
        AiAgentService service = new AiAgentService(mock(AiAgentRepository.class));
        assertThrows(BadRequestException.class,
                () -> service.create(
                        UUID.randomUUID(),
                        User.builder().id(UUID.randomUUID()).build(),
                        new AiAgentDtos.AgentRequest(
                                "Agent",
                                null,
                                null,
                                List.of("execute_workflow"),
                                "active"
                        )
                ));
    }

    @Test
    void getAndUpdateEnforceOwnership() {
        UUID userId = UUID.randomUUID();
        UUID agentId = UUID.randomUUID();
        AiAgentRepository repository = mock(AiAgentRepository.class);
        AiAgent agent = AiAgent.builder()
                .id(agentId)
                .user(User.builder().id(userId).build())
                .name("Old name")
                .enabledTools(List.of("workflow_information"))
                .status(AiAgent.Status.ACTIVE)
                .createdAt(LocalDateTime.parse("2026-11-24T00:00:00"))
                .updatedAt(LocalDateTime.parse("2026-11-24T00:00:00"))
                .build();
        when(repository.findByIdAndUserId(agentId, userId))
                .thenReturn(Optional.of(agent));
        when(repository.save(any(AiAgent.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        AiAgentService service = new AiAgentService(repository);
        AiAgentDtos.AgentResponse updated = service.update(
                agentId,
                userId,
                new AiAgentDtos.AgentRequest(
                        "New name",
                        "Updated",
                        "Updated instructions",
                        List.of("workflow_information"),
                        "inactive"
                )
        );

        assertEquals("New name", updated.name());
        assertEquals("inactive", updated.status());

        when(repository.findByIdAndUserId(agentId, UUID.randomUUID()))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
                () -> service.get(agentId, UUID.randomUUID()));
    }

    @Test
    void deleteUsesOwnedAgentOnly() {
        UUID userId = UUID.randomUUID();
        UUID agentId = UUID.randomUUID();
        AiAgentRepository repository = mock(AiAgentRepository.class);
        AiAgent agent = AiAgent.builder()
                .id(agentId)
                .user(User.builder().id(userId).build())
                .name("Agent")
                .build();
        when(repository.findByIdAndUserId(agentId, userId))
                .thenReturn(Optional.of(agent));

        AiAgentService service = new AiAgentService(repository);
        service.delete(agentId, userId);

        verify(repository).delete(agent);
    }
}
