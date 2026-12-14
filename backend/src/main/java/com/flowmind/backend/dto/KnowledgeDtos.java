package com.flowmind.backend.dto;

import com.flowmind.backend.model.KnowledgeBase;
import com.flowmind.backend.model.KnowledgeDocument;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

public final class KnowledgeDtos {
    private KnowledgeDtos() {}

    public record KnowledgeBaseRequest(
            @NotBlank(message = "Name is required")
            @Size(max = 120, message = "Name must be at most 120 characters")
            String name,
            @Size(max = 128, message = "External ID must be at most 128 characters")
            String externalId
    ) {}

    public record KnowledgeBaseResponse(
            UUID id,
            String externalId,
            String name,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        public static KnowledgeBaseResponse from(KnowledgeBase base) {
            return new KnowledgeBaseResponse(
                    base.getId(),
                    base.getExternalId(),
                    base.getName(),
                    base.getCreatedAt(),
                    base.getUpdatedAt()
            );
        }
    }

    public record DocumentResponse(
            UUID id,
            String externalId,
            String filename,
            int chunks,
            String status,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        public static DocumentResponse from(KnowledgeDocument document) {
            return new DocumentResponse(
                    document.getId(),
                    document.getExternalId(),
                    document.getFilename(),
                    document.getChunks(),
                    document.getStatus().name().toLowerCase(Locale.ROOT),
                    document.getCreatedAt(),
                    document.getUpdatedAt()
            );
        }
    }
}
