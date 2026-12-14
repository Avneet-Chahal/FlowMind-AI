package com.flowmind.backend.service;

import com.flowmind.backend.dto.ExecutionPreferencesDtos;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.model.User;
import com.flowmind.backend.model.UserExecutionPreferences;
import com.flowmind.backend.repository.UserExecutionPreferencesRepository;
import com.flowmind.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UserExecutionPreferencesServiceTest {

    @Test
    void returnsEffectiveDefaultsWhenNoPreferencesHaveBeenSaved() {
        UUID userId = UUID.randomUUID();
        UserExecutionPreferencesRepository preferencesRepository =
                mock(UserExecutionPreferencesRepository.class);
        when(preferencesRepository.findByUserId(userId)).thenReturn(Optional.empty());
        UserExecutionPreferencesService service = new UserExecutionPreferencesService(
                preferencesRepository,
                mock(UserRepository.class)
        );

        ExecutionPreferencesDtos.PreferencesResponse result = service.get(userId);

        assertTrue(result.autoRetry());
        assertEquals(60, result.defaultTimeoutSeconds());
        verify(preferencesRepository, never()).save(any());
    }

    @Test
    void updatesAndReloadsSavedExecutionPreferencesForUser() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).build();
        AtomicReference<UserExecutionPreferences> stored = new AtomicReference<>();
        UserExecutionPreferencesRepository preferencesRepository =
                mock(UserExecutionPreferencesRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        when(preferencesRepository.findByUserId(userId))
                .thenAnswer(ignored -> Optional.ofNullable(stored.get()));
        when(preferencesRepository.save(any(UserExecutionPreferences.class)))
                .thenAnswer(invocation -> {
                    UserExecutionPreferences preferences = invocation.getArgument(0);
                    stored.set(preferences);
                    return preferences;
                });
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        UserExecutionPreferencesService service = new UserExecutionPreferencesService(
                preferencesRepository,
                userRepository
        );

        ExecutionPreferencesDtos.PreferencesResponse saved = service.update(
                userId,
                new ExecutionPreferencesDtos.UpdatePreferencesRequest(false, 120)
        );
        ExecutionPreferencesDtos.PreferencesResponse reloaded = service.get(userId);

        assertFalse(saved.autoRetry());
        assertEquals(120, saved.defaultTimeoutSeconds());
        assertEquals(saved, reloaded);
        assertEquals(userId, stored.get().getUser().getId());
        verify(preferencesRepository).save(any(UserExecutionPreferences.class));
    }

    @Test
    void rejectsUnsupportedTimeoutWithoutSavingPreferences() {
        UserExecutionPreferencesRepository preferencesRepository =
                mock(UserExecutionPreferencesRepository.class);
        UserExecutionPreferencesService service = new UserExecutionPreferencesService(
                preferencesRepository,
                mock(UserRepository.class)
        );

        assertThrows(BadRequestException.class, () -> service.update(
                UUID.randomUUID(),
                new ExecutionPreferencesDtos.UpdatePreferencesRequest(true, 90)
        ));

        verify(preferencesRepository, never()).save(any());
    }
}
