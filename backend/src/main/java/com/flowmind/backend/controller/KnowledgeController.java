package com.flowmind.backend.controller;

import com.flowmind.backend.dto.ApiResponse;
import com.flowmind.backend.dto.KnowledgeDtos;
import com.flowmind.backend.model.User;
import com.flowmind.backend.service.KnowledgeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/knowledge-bases")
public class KnowledgeController {

    private final KnowledgeService knowledgeService;

    public KnowledgeController(KnowledgeService knowledgeService) {
        this.knowledgeService = knowledgeService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ResponseEntity<ApiResponse<KnowledgeDtos.KnowledgeBaseResponse>> createBase(
            @Valid @RequestBody KnowledgeDtos.KnowledgeBaseRequest request,
            @AuthenticationPrincipal User user
    ) {
        KnowledgeDtos.KnowledgeBaseResponse base =
                knowledgeService.createBase(user.getId(), user, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(base, "Knowledge base created successfully"));
    }

    @GetMapping
    public ApiResponse<List<KnowledgeDtos.KnowledgeBaseResponse>> listBases(
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(knowledgeService.listBases(user.getId()));
    }

    @GetMapping("/{id}")
    public ApiResponse<KnowledgeDtos.KnowledgeBaseResponse> getBase(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success(knowledgeService.getBase(id, user.getId()));
    }

    @GetMapping("/{baseId}/documents")
    public ApiResponse<List<KnowledgeDtos.DocumentResponse>> listDocuments(
            @PathVariable UUID baseId,
            @RequestHeader(name = "Authorization") String authorization,
            @AuthenticationPrincipal User user
    ) throws Exception {
        return ApiResponse.success(
                knowledgeService.listDocuments(
                        baseId,
                        user.getId(),
                        authorization
                ));
    }

    @DeleteMapping("/{baseId}/documents/{documentId}")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ApiResponse<KnowledgeDtos.DocumentResponse> deleteDocument(
            @PathVariable UUID baseId,
            @PathVariable UUID documentId,
            @RequestHeader(name = "Authorization") String authorization,
            @AuthenticationPrincipal User user
    ) throws Exception {
        return ApiResponse.success(
                knowledgeService.deleteDocument(
                        baseId,
                        documentId,
                        user.getId(),
                        authorization
                ),
                "Document deleted successfully"
        );
    }

    @PostMapping("/{baseId}/documents/{documentId}/reindex")
    @PreAuthorize("hasAnyRole('MEMBER','ADMIN')")
    public ApiResponse<KnowledgeDtos.DocumentResponse> reindexDocument(
            @PathVariable UUID baseId,
            @PathVariable UUID documentId,
            @RequestHeader(name = "Authorization") String authorization,
            @AuthenticationPrincipal User user
    ) throws Exception {
        return ApiResponse.success(
                knowledgeService.reindexDocument(
                        baseId,
                        documentId,
                        user.getId(),
                        authorization
                ),
                "Document reindex completed"
        );
    }
}
