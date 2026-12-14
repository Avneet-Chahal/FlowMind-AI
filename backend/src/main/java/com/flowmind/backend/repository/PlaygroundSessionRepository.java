package com.flowmind.backend.repository;

import com.flowmind.backend.model.PlaygroundSession;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlaygroundSessionRepository extends JpaRepository<PlaygroundSession, UUID> {

    List<PlaygroundSession> findByUserIdOrderByUpdatedAtDesc(UUID userId);

    Optional<PlaygroundSession> findByIdAndUserId(UUID id, UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT session FROM PlaygroundSession session
            WHERE session.id = :sessionId AND session.user.id = :userId
            """)
    Optional<PlaygroundSession> findOwnedSessionForUpdate(
            @Param("sessionId") UUID sessionId,
            @Param("userId") UUID userId
    );
}
