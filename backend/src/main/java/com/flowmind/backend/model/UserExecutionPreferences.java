package com.flowmind.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "user_execution_preferences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserExecutionPreferences {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "auto_retry_enabled", nullable = false)
    @Builder.Default
    private boolean autoRetryEnabled = true;

    @Column(name = "default_timeout_seconds", nullable = false)
    @Builder.Default
    private int defaultTimeoutSeconds = 60;
}
