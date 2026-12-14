package com.flowmind.backend.repository;

import com.flowmind.backend.model.KnowledgeDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface KnowledgeDocumentRepository
        extends JpaRepository<KnowledgeDocument, UUID> {
    @Query(value = """
            SELECT COUNT(DISTINCT (document.knowledge_base_id, document.external_id))
            FROM knowledge_documents document
            JOIN knowledge_bases kb ON kb.id = document.knowledge_base_id
            WHERE kb.user_id = :userId
              AND document.status = 'INDEXED'
            """, nativeQuery = true)
    long countDistinctLogicalDocumentsByUserId(@Param("userId") UUID userId);

    List<KnowledgeDocument> findByKnowledgeBaseIdOrderByUpdatedAtDesc(UUID knowledgeBaseId);
    Optional<KnowledgeDocument> findByIdAndKnowledgeBaseId(UUID id, UUID knowledgeBaseId);
    Optional<KnowledgeDocument> findByExternalIdAndKnowledgeBaseId(
            String externalId,
            UUID knowledgeBaseId
    );
}
