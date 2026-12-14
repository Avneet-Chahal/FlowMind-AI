package com.flowmind.backend.repository;

import com.flowmind.backend.model.AiAgent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AiAgentRepository extends JpaRepository<AiAgent, UUID> {
    List<AiAgent> findByUserIdOrderByUpdatedAtDesc(UUID userId);
    Optional<AiAgent> findByIdAndUserId(UUID agentId, UUID userId);
    long countByUserIdAndStatus(UUID userId, AiAgent.Status status);
}
