package com.flowmind.backend.repository;

import com.flowmind.backend.model.UserExecutionPreferences;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserExecutionPreferencesRepository
        extends JpaRepository<UserExecutionPreferences, UUID> {
    Optional<UserExecutionPreferences> findByUserId(UUID userId);
}
