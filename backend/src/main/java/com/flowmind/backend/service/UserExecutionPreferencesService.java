package com.flowmind.backend.service;

import com.flowmind.backend.dto.ExecutionPreferencesDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.exception.ResourceNotFoundException;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.UserExecutionPreferences;
import com.flowmind.backend.repository.UserExecutionPreferencesRepository;
import com.flowmind.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserExecutionPreferencesService {

    public static final boolean DEFAULT_AUTO_RETRY = true;
    public static final int DEFAULT_TIMEOUT_SECONDS = 60;
    private static final Set<Integer> SUPPORTED_TIMEOUTS = Set.of(30, 60, 120, 300);

    private final UserExecutionPreferencesRepository preferencesRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public ExecutionPreferencesDtos.PreferencesResponse get(UUID userId) {
        return preferencesRepository.findByUserId(userId)
                .map(this::toResponse)
                .orElseGet(() -> new ExecutionPreferencesDtos.PreferencesResponse(
                        DEFAULT_AUTO_RETRY,
                        DEFAULT_TIMEOUT_SECONDS
                ));
    }

    @Transactional
    public ExecutionPreferencesDtos.PreferencesResponse update(
            UUID userId,
            ExecutionPreferencesDtos.UpdatePreferencesRequest request
    ) {
        if (!SUPPORTED_TIMEOUTS.contains(request.defaultTimeoutSeconds())) {
            throw new BadRequestException("Unsupported execution timeout");
        }
        UserExecutionPreferences preferences = preferencesRepository.findByUserId(userId)
                .orElseGet(() -> newPreferencesForUser(userId));
        preferences.setAutoRetryEnabled(request.autoRetry());
        preferences.setDefaultTimeoutSeconds(request.defaultTimeoutSeconds());
        return toResponse(preferencesRepository.save(preferences));
    }

    private UserExecutionPreferences newPreferencesForUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        return UserExecutionPreferences.builder()
                .user(user)
                .build();
    }

    private ExecutionPreferencesDtos.PreferencesResponse toResponse(
            UserExecutionPreferences preferences
    ) {
        return new ExecutionPreferencesDtos.PreferencesResponse(
                preferences.isAutoRetryEnabled(),
                preferences.getDefaultTimeoutSeconds()
        );
    }
}
