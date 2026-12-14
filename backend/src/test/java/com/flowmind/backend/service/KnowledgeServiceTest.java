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

import com.sun.net.httpserver.HttpServer;

import java.lang.reflect.Field;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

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

    @Test
    void documentListingKeepsPersistedMetadataWhenVectorStoreListIsEmpty() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID baseId = UUID.randomUUID();
        KnowledgeBase base = KnowledgeBase.builder()
                .id(baseId)
                .user(User.builder().id(userId).build())
                .externalId("it-operations")
                .name("IT Operations & Security Knowledge Base")
                .build();
        LocalDateTime created = LocalDateTime.parse("2026-11-15T10:00:00");
        KnowledgeDocument persistedDocument = KnowledgeDocument.builder()
                .id(UUID.randomUUID())
                .knowledgeBase(base)
                .externalId("existing-document-id")
                .filename("IT_Operations_Security_Policy.txt")
                .chunks(4)
                .status(KnowledgeDocument.Status.INDEXED)
                .createdAt(created)
                .updatedAt(created)
                .build();
        KnowledgeDocument deletedDocument = KnowledgeDocument.builder()
                .id(UUID.randomUUID())
                .knowledgeBase(base)
                .externalId("deleted-document-id")
                .filename("old-policy.txt")
                .chunks(0)
                .status(KnowledgeDocument.Status.DELETED)
                .createdAt(created)
                .updatedAt(created)
                .build();

        AtomicReference<String> requestedQuery = new AtomicReference<>();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/ai/rag/documents", exchange -> {
            requestedQuery.set(exchange.getRequestURI().getRawQuery());
            byte[] body = "[]".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        try {
            KnowledgeBaseRepository bases = mock(KnowledgeBaseRepository.class);
            KnowledgeDocumentRepository documents =
                    mock(KnowledgeDocumentRepository.class);
            when(bases.findByIdAndUserId(baseId, userId)).thenReturn(Optional.of(base));
            when(documents.findByKnowledgeBaseIdOrderByUpdatedAtDesc(baseId))
                    .thenReturn(List.of(persistedDocument, deletedDocument));

            KnowledgeService service = new KnowledgeService(
                    bases,
                    documents,
                    new ObjectMapper()
            );
            Field aiServiceBaseUrl = KnowledgeService.class.getDeclaredField("aiServiceBaseUrl");
            aiServiceBaseUrl.setAccessible(true);
            aiServiceBaseUrl.set(
                    service,
                    "http://127.0.0.1:" + server.getAddress().getPort()
            );

            List<KnowledgeDtos.DocumentResponse> result = service.listDocuments(
                    baseId,
                    userId,
                    "Bearer test"
            );

            assertEquals("knowledge_base_id=it-operations", requestedQuery.get());
            assertEquals(1, result.size());
            assertEquals(persistedDocument.getId(), result.get(0).id());
            assertEquals("IT_Operations_Security_Policy.txt", result.get(0).filename());
            assertEquals(4, result.get(0).chunks());
            assertEquals("indexed", result.get(0).status());
            verify(bases).findByIdAndUserId(baseId, userId);
            verify(documents).findByKnowledgeBaseIdOrderByUpdatedAtDesc(baseId);
        } finally {
            server.stop(0);
        }
    }
}
