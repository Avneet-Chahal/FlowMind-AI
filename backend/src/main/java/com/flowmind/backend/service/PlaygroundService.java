package com.flowmind.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.flowmind.backend.dto.PlaygroundDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.KnowledgeBase;
import com.flowmind.backend.model.PlaygroundMessage;
import com.flowmind.backend.model.PlaygroundSession;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.KnowledgeBaseRepository;
import com.flowmind.backend.repository.PlaygroundMessageRepository;
import com.flowmind.backend.repository.PlaygroundSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PlaygroundService {

    private final PlaygroundSessionRepository sessionRepository;
    private final PlaygroundMessageRepository messageRepository;
    private final KnowledgeBaseRepository knowledgeBaseRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<PlaygroundDtos.SessionSummaryDto> listSessions(UUID userId) {
        return sessionRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(session -> toSummary(
                        session,
                        Math.toIntExact(messageRepository.countBySessionId(session.getId()))
                ))
                .toList();
    }

    @Transactional
    public PlaygroundDtos.SessionDto createSession(
            UUID userId,
            User user,
            PlaygroundDtos.CreateSessionRequest request
    ) {
        String knowledgeBaseId = normalizeKnowledgeBaseId(request.knowledgeBaseId());
        validateKnowledgeBaseOwnership(knowledgeBaseId, userId);
        PlaygroundSession session = sessionRepository.save(PlaygroundSession.builder()
                .user(user)
                .knowledgeBaseId(knowledgeBaseId)
                .build());
        return toSession(session, List.of());
    }

    @Transactional(readOnly = true)
    public PlaygroundDtos.SessionDto getSession(UUID sessionId, UUID userId) {
        PlaygroundSession session = getOwnedSession(sessionId, userId);
        return toSession(session, loadMessages(sessionId));
    }

    @Transactional
    public PlaygroundDtos.ExchangeResponse saveExchange(
            UUID sessionId,
            UUID userId,
            PlaygroundDtos.SaveExchangeRequest request
    ) {
        PlaygroundSession session = sessionRepository
                .findOwnedSessionForUpdate(sessionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Playground session not found or access denied"));

        long existingMessages = messageRepository.countBySessionId(sessionId);
        if (existingMessages == 0) {
            session.setTitle(createTitle(request.question()));
        }
        session.setUpdatedAt(LocalDateTime.now());

        String sourcesJson = serializeSources(request.sources());
        PlaygroundMessage userMessage = PlaygroundMessage.builder()
                .session(session)
                .role(PlaygroundMessage.Role.USER)
                .content(request.question().trim())
                .sequenceNumber(Math.toIntExact(existingMessages))
                .build();
        PlaygroundMessage assistantMessage = PlaygroundMessage.builder()
                .session(session)
                .role(PlaygroundMessage.Role.ASSISTANT)
                .content(request.answer().trim())
                .sourcesJson(sourcesJson)
                .sequenceNumber(Math.toIntExact(existingMessages + 1))
                .build();
        List<PlaygroundMessage> savedMessages =
                messageRepository.saveAllAndFlush(List.of(userMessage, assistantMessage));

        return new PlaygroundDtos.ExchangeResponse(
                toSummary(session, Math.toIntExact(existingMessages + savedMessages.size())),
                savedMessages.stream().map(this::toMessage).toList()
        );
    }

    private PlaygroundSession getOwnedSession(UUID sessionId, UUID userId) {
        return sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Playground session not found or access denied"));
    }

    private List<PlaygroundDtos.MessageDto> loadMessages(UUID sessionId) {
        return messageRepository.findBySessionIdOrderBySequenceNumber(sessionId).stream()
                .map(this::toMessage)
                .toList();
    }

    private PlaygroundDtos.SessionSummaryDto toSummary(
            PlaygroundSession session,
            int messageCount
    ) {
        return new PlaygroundDtos.SessionSummaryDto(
                session.getId(),
                session.getTitle(),
                session.getKnowledgeBaseId(),
                messageCount,
                session.getCreatedAt(),
                session.getUpdatedAt()
        );
    }

    private PlaygroundDtos.SessionDto toSession(
            PlaygroundSession session,
            List<PlaygroundDtos.MessageDto> messages
    ) {
        return new PlaygroundDtos.SessionDto(
                session.getId(),
                session.getTitle(),
                session.getKnowledgeBaseId(),
                messages,
                session.getCreatedAt(),
                session.getUpdatedAt()
        );
    }

    private PlaygroundDtos.MessageDto toMessage(PlaygroundMessage message) {
        try {
            List<Map<String, Object>> sources = objectMapper.readValue(
                    message.getSourcesJson(),
                    new TypeReference<>() {}
            );
            return new PlaygroundDtos.MessageDto(
                    message.getId(),
                    message.getRole().name().toLowerCase(Locale.ROOT),
                    message.getContent(),
                    sources,
                    message.getCreatedAt()
            );
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException(
                    "Stored Playground message sources are invalid JSON",
                    exception
            );
        }
    }

    private String serializeSources(List<Map<String, Object>> sources) {
        return objectMapper.valueToTree(sources == null ? List.of() : sources).toString();
    }

    private String createTitle(String question) {
        String title = question.trim();
        return title.length() > 120 ? title.substring(0, 117) + "..." : title;
    }

    private String normalizeKnowledgeBaseId(String knowledgeBaseId) {
        return knowledgeBaseId == null || knowledgeBaseId.isBlank()
                ? null
                : knowledgeBaseId.trim();
    }

    private void validateKnowledgeBaseOwnership(String knowledgeBaseId, UUID userId) {
        if (knowledgeBaseId == null) return;
        String defaultKnowledgeBaseId = "flowmind-user-" + userId.toString().toLowerCase(Locale.ROOT);
        boolean owned = knowledgeBaseRepository.existsByExternalIdAndUserId(
                knowledgeBaseId,
                userId
        );
        if (!owned && !knowledgeBaseId.equals(defaultKnowledgeBaseId)) {
            throw new BadRequestException("Knowledge base not found or access denied");
        }
    }
}
