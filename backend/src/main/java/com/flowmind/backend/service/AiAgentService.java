package com.flowmind.backend.service;

import com.flowmind.backend.dto.AiAgentDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.AiAgent;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.AiAgentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class AiAgentService {

    private static final Set<String> SUPPORTED_TOOLS = Set.of(
            "knowledge_search",
            "document_analysis",
            "workflow_information"
    );

    private final AiAgentRepository agentRepository;

    public AiAgentDtos.AgentResponse create(UUID userId, User user, AiAgentDtos.AgentRequest request) {
        AiAgent agent = AiAgent.builder()
                .user(user)
                .name(normalizeName(request.name()))
                .description(request.description())
                .instructions(request.instructions())
                .enabledTools(normalizeTools(request.enabledTools()))
                .status(parseStatus(request.status()))
                .build();
        return AiAgentDtos.AgentResponse.from(agentRepository.save(agent));
    }

    @Transactional(readOnly = true)
    public List<AiAgentDtos.AgentResponse> list(UUID userId) {
        return agentRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(AiAgentDtos.AgentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AiAgentDtos.AgentResponse get(UUID agentId, UUID userId) {
        return AiAgentDtos.AgentResponse.from(getOwnedAgent(agentId, userId));
    }

    public AiAgentDtos.AgentResponse update(
            UUID agentId,
            UUID userId,
            AiAgentDtos.AgentRequest request
    ) {
        AiAgent agent = getOwnedAgent(agentId, userId);
        agent.setName(normalizeName(request.name()));
        if (request.description() != null) agent.setDescription(request.description());
        if (request.instructions() != null) agent.setInstructions(request.instructions());
        if (request.enabledTools() != null) {
            agent.setEnabledTools(normalizeTools(request.enabledTools()));
        }
        if (request.status() != null) agent.setStatus(parseStatus(request.status()));
        return AiAgentDtos.AgentResponse.from(agentRepository.save(agent));
    }

    public void delete(UUID agentId, UUID userId) {
        agentRepository.delete(getOwnedAgent(agentId, userId));
    }

    private AiAgent getOwnedAgent(UUID agentId, UUID userId) {
        return agentRepository.findByIdAndUserId(agentId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Agent not found or access denied"));
    }

    private String normalizeName(String name) {
        if (name == null || name.isBlank()) {
            throw new BadRequestException("Name is required");
        }
        return name.trim();
    }

    private List<String> normalizeTools(List<String> tools) {
        if (tools == null || tools.isEmpty()) return List.of();
        LinkedHashSet<String> normalized = new LinkedHashSet<>();
        for (String tool : tools) {
            if (tool == null) continue;
            String value = tool.trim().toLowerCase(Locale.ROOT);
            if (!SUPPORTED_TOOLS.contains(value)) {
                throw new BadRequestException("Unsupported agent tool: " + tool);
            }
            normalized.add(value);
        }
        return List.copyOf(normalized);
    }

    private AiAgent.Status parseStatus(String status) {
        if (status == null || status.isBlank()) return AiAgent.Status.ACTIVE;
        try {
            return AiAgent.Status.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid agent status: " + status);
        }
    }
}
