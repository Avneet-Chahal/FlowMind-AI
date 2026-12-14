package com.flowmind.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.dto.KnowledgeDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.KnowledgeBase;
import com.flowmind.backend.model.KnowledgeDocument;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.KnowledgeBaseRepository;
import com.flowmind.backend.repository.KnowledgeDocumentRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class KnowledgeServiceTest {

    @Test
    void createsUserOwnedKnowledgeBase() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).build();
        KnowledgeBaseRepository bases = mock(KnowledgeBaseRepository.class);
        KnowledgeDocumentRepository documents = mock(KnowledgeDocumentRepository.class);
        when(bases.findByExternalIdAndUserId("workspace", userId))
                .thenReturn(Optional.empty());
        when(bases.save(any(KnowledgeBase.class))).thenAnswer(invocation -> {
            KnowledgeBase base = invocation.getArgument(0);
            base.setId(UUID.randomUUID());
            return base;
        });

        KnowledgeService service = new KnowledgeService(
                bases,
                documents,
                new ObjectMapper()
        );
        KnowledgeDtos.KnowledgeBaseResponse result = service.createBase(
                userId,
                user,
                new KnowledgeDtos.KnowledgeBaseRequest("Workspace", "workspace")
        );

        assertEquals("workspace", result.externalId());
        assertEquals("Workspace", result.name());
    }

    @Test
    void createsKnowledgeBaseWithGeneratedExternalIdWhenOmitted() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).build();
        String primaryExternalId = "flowmind-user-" + userId;
        KnowledgeBaseRepository bases = mock(KnowledgeBaseRepository.class);
        when(bases.findByExternalIdAndUserId(primaryExternalId, userId))
                .thenReturn(Optional.of(KnowledgeBase.builder().build()));
        when(bases.save(any(KnowledgeBase.class))).thenAnswer(invocation -> {
            KnowledgeBase base = invocation.getArgument(0);
            base.setId(UUID.randomUUID());
            return base;
        });

        KnowledgeService service = new KnowledgeService(
                bases,
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );
        KnowledgeDtos.KnowledgeBaseResponse result = service.createBase(
                userId,
                user,
                new KnowledgeDtos.KnowledgeBaseRequest("Workspace", null)
        );

        assertEquals("Workspace", result.name());
        assertNotNull(result.externalId());
        assertTrue(result.externalId().matches("[A-Za-z0-9._:-]+"));
        assertNotEquals(primaryExternalId, result.externalId());
        verify(bases).findByExternalIdAndUserId(result.externalId(), userId);
        verify(bases, never()).save(argThat(base ->
                primaryExternalId.equals(base.getExternalId())));
    }

    @Test
    void rejectsDuplicateKnowledgeBaseId() {
        UUID userId = UUID.randomUUID();
        KnowledgeBaseRepository bases = mock(KnowledgeBaseRepository.class);
        when(bases.findByExternalIdAndUserId("workspace", userId))
                .thenReturn(Optional.of(KnowledgeBase.builder().build()));

        KnowledgeService service = new KnowledgeService(
                bases,
                mock(KnowledgeDocumentRepository.class),
                new ObjectMapper()
        );

        assertThrows(BadRequestException.class,
                () -> service.createBase(
                        userId,
                        User.builder().id(userId).build(),
                        new KnowledgeDtos.KnowledgeBaseRequest("Workspace", "workspace")
                ));
    }

    @Test
    void documentOperationsRequireOwnedBaseAndDocument() {
        UUID userId = UUID.randomUUID();
        UUID baseId = UUID.randomUUID();
        UUID documentId = UUID.randomUUID();
        KnowledgeBaseRepository bases = mock(KnowledgeBaseRepository.class);
        KnowledgeDocumentRepository documents =
                mock(KnowledgeDocumentRepository.class);
        when(bases.findByIdAndUserId(baseId, userId))
                .thenReturn(Optional.empty());

        KnowledgeService service = new KnowledgeService(
                bases,
                documents,
                new ObjectMapper()
        );

        assertThrows(ResourceNotFoundException.class,
                () -> service.deleteDocument(
                        baseId,
                        documentId,
                        userId,
                        "Bearer test"
                ));
        verify(documents, never()).findByIdAndKnowledgeBaseId(
                any(), any());
    }
}
