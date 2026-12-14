package com.flowmind.backend.repository;

import com.flowmind.backend.model.PlaygroundMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface PlaygroundMessageRepository extends JpaRepository<PlaygroundMessage, UUID> {

    @Query("""
            SELECT message FROM PlaygroundMessage message
            WHERE message.session.id = :sessionId
            ORDER BY message.sequenceNumber
            """)
    List<PlaygroundMessage> findBySessionIdOrderBySequenceNumber(
            @Param("sessionId") UUID sessionId
    );

    @Query("SELECT COUNT(message) FROM PlaygroundMessage message WHERE message.session.id = :sessionId")
    long countBySessionId(@Param("sessionId") UUID sessionId);
}
