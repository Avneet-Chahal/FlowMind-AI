package com.flowmind.backend.repository;

import com.flowmind.backend.model.KnowledgeBase;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface KnowledgeBaseRepository extends JpaRepository<KnowledgeBase, UUID> {
    List<KnowledgeBase> findByUserIdOrderByUpdatedAtDesc(UUID userId);
    Optional<KnowledgeBase> findByIdAndUserId(UUID id, UUID userId);
    Optional<KnowledgeBase> findByExternalIdAndUserId(String externalId, UUID userId);
    boolean existsByExternalIdAndUserId(String externalId, UUID userId);
}
