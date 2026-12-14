package com.flowmind.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.dto.KnowledgeDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.KnowledgeBase;
import com.flowmind.backend.model.KnowledgeDocument;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.KnowledgeBaseRepository;
import com.flowmind.backend.repository.KnowledgeDocumentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class KnowledgeService {

    private final KnowledgeBaseRepository knowledgeBaseRepository;
    private final KnowledgeDocumentRepository knowledgeDocumentRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.ai-service.base-url:http://localhost:8000}")
    private String aiServiceBaseUrl;

    private HttpClient httpClient() {
        return HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @Transactional
    public KnowledgeDtos.KnowledgeBaseResponse createBase(
            UUID userId,
            User user,
            KnowledgeDtos.KnowledgeBaseRequest request
    ) {
        String externalId = request.externalId();
        if (externalId == null || externalId.isBlank()) {
            externalId = UUID.randomUUID().toString();
        }
        if (!externalId.matches("[A-Za-z0-9._:-]+") || externalId.length() > 128) {
            throw new BadRequestException("External knowledge-base ID is invalid");
        }
        if (knowledgeBaseRepository.findByExternalIdAndUserId(externalId, userId).isPresent()) {
            throw new BadRequestException("A knowledge base with this ID already exists");
        }
        KnowledgeBase base = KnowledgeBase.builder()
                .user(user)
                .name(request.name().trim())
                .externalId(externalId)
                .build();
        return KnowledgeDtos.KnowledgeBaseResponse.from(
                knowledgeBaseRepository.save(base));
    }

    @Transactional(readOnly = true)
    public List<KnowledgeDtos.KnowledgeBaseResponse> listBases(UUID userId) {
        return knowledgeBaseRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(KnowledgeDtos.KnowledgeBaseResponse::from)
                .toList();
    }

    @Transactional
    public KnowledgeDtos.KnowledgeBaseResponse getBase(UUID baseId, UUID userId) {
        KnowledgeBase base = getOwnedBase(baseId, userId);
        return KnowledgeDtos.KnowledgeBaseResponse.from(base);
    }

    @Transactional
    public List<KnowledgeDtos.DocumentResponse> listDocuments(
            UUID baseId,
            UUID userId,
            String authorization
    ) throws Exception {
        KnowledgeBase base = getOwnedBase(baseId, userId);
        HttpRequest request = HttpRequest.newBuilder(
                        URI.create(aiServiceBaseUrl.replaceAll("/$", "")
                                + "/ai/rag/documents?knowledge_base_id="
                                + base.getExternalId()))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", authorization)
                .header("Accept", "application/json")
                .GET()
                .build();
        HttpResponse<String> response = httpClient().send(
                request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new BadRequestException(
                    "Knowledge service document list failed with status "
                            + response.statusCode());
        }
        List<JsonNode> summaries = objectMapper.readValue(
                response.body(),
                new TypeReference<List<JsonNode>>() {}
        );
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        for (JsonNode summary : summaries) {
            String externalId = summary.path("document_id").asText();
            if (externalId.isBlank()) continue;
            seen.add(externalId);
            KnowledgeDocument document =
                    knowledgeDocumentRepository
                            .findByExternalIdAndKnowledgeBaseId(externalId, base.getId())
                            .orElseGet(() -> KnowledgeDocument.builder()
                                    .knowledgeBase(base)
                                    .externalId(externalId)
                                    .build());
            document.setFilename(summary.path("filename").asText("document"));
            document.setChunks(summary.path("chunks").asInt(0));
            document.setStatus(KnowledgeDocument.Status.INDEXED);
            knowledgeDocumentRepository.save(document);
        }
        return knowledgeDocumentRepository
                .findByKnowledgeBaseIdOrderByUpdatedAtDesc(base.getId()).stream()
                .filter(document -> seen.contains(document.getExternalId()))
                .map(KnowledgeDtos.DocumentResponse::from)
                .toList();
    }

    @Transactional
    public KnowledgeDtos.DocumentResponse deleteDocument(
            UUID baseId,
            UUID documentId,
            UUID userId,
            String authorization
    ) throws Exception {
        KnowledgeBase base = getOwnedBase(baseId, userId);
        KnowledgeDocument document = getOwnedDocument(base.getId(), documentId);

        HttpRequest request = HttpRequest.newBuilder(
                        URI.create(aiServiceBaseUrl.replaceAll("/$", "")
                                + "/ai/rag/documents/" + document.getExternalId()
                                + "?knowledge_base_id=" + base.getExternalId()))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", authorization)
                .header("Accept", "application/json")
                .DELETE()
                .build();
        HttpResponse<String> response = httpClient().send(
                request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new BadRequestException(
                    "Knowledge service document deletion failed with status "
                            + response.statusCode());
        }
        document.setStatus(KnowledgeDocument.Status.DELETED);
        document.setChunks(0);
        knowledgeDocumentRepository.save(document);
        return KnowledgeDtos.DocumentResponse.from(document);
    }

    @Transactional
    public KnowledgeDtos.DocumentResponse reindexDocument(
            UUID baseId,
            UUID documentId,
            UUID userId,
            String authorization
    ) throws Exception {
        KnowledgeBase base = getOwnedBase(baseId, userId);
        KnowledgeDocument document = getOwnedDocument(base.getId(), documentId);
        document.setStatus(KnowledgeDocument.Status.INDEXING);
        knowledgeDocumentRepository.save(document);

        HttpRequest request = HttpRequest.newBuilder(
                        URI.create(aiServiceBaseUrl.replaceAll("/$", "")
                                + "/ai/rag/documents/" + document.getExternalId()
                                + "/reindex?knowledge_base_id=" + base.getExternalId()))
                .timeout(Duration.ofSeconds(120))
                .header("Authorization", authorization)
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.noBody())
                .build();
        HttpResponse<String> response = httpClient().send(
                request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            document.setStatus(KnowledgeDocument.Status.ERROR);
            knowledgeDocumentRepository.save(document);
            throw new BadRequestException(
                    "Knowledge service reindex failed with status "
                            + response.statusCode());
        }
        JsonNode result = objectMapper.readTree(response.body());
        document.setChunks(result.path("chunks").asInt(document.getChunks()));
        document.setStatus(KnowledgeDocument.Status.INDEXED);
        knowledgeDocumentRepository.save(document);
        return KnowledgeDtos.DocumentResponse.from(document);
    }

    private KnowledgeBase getOwnedBase(UUID baseId, UUID userId) {
        return knowledgeBaseRepository.findByIdAndUserId(baseId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Knowledge base not found or access denied"));
    }

    private KnowledgeDocument getOwnedDocument(UUID baseId, UUID documentId) {
        return knowledgeDocumentRepository
                .findByIdAndKnowledgeBaseId(documentId, baseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Document not found or access denied"));
    }
}
