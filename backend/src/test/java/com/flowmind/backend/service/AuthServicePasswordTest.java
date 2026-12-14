package com.flowmind.backend.service;

import com.flowmind.backend.dto.ChangePasswordRequest;
import com.flowmind.backend.exception.BadRequestException;
import com.flowmind.backend.model.User;
import com.flowmind.backend.repository.UserRepository;
import com.flowmind.backend.security.JwtUtils;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class AuthServicePasswordTest {

    @Test
    void verifiesCurrentPasswordAndStoresOnlyEncodedNewPassword() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).password("existing-encoded-password").build();
        UserRepository userRepository = mock(UserRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("current-password", "existing-encoded-password"))
                .thenReturn(true);
        when(passwordEncoder.matches("new-password", "existing-encoded-password"))
                .thenReturn(false);
        when(passwordEncoder.encode("new-password")).thenReturn("new-encoded-password");
        when(userRepository.save(user)).thenReturn(user);

        AuthService service = new AuthService(
                userRepository,
                passwordEncoder,
                mock(JwtUtils.class)
        );

        service.changePassword(
                userId,
                new ChangePasswordRequest("current-password", "new-password")
        );

        assertEquals("new-encoded-password", user.getPassword());
        verify(passwordEncoder).encode("new-password");
        verify(userRepository).save(user);
    }

    @Test
    void rejectsIncorrectCurrentPasswordWithoutChangingStoredPassword() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).password("existing-encoded-password").build();
        UserRepository userRepository = mock(UserRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("incorrect-password", "existing-encoded-password"))
                .thenReturn(false);

        AuthService service = new AuthService(
                userRepository,
                passwordEncoder,
                mock(JwtUtils.class)
        );

        assertThrows(BadRequestException.class, () -> service.changePassword(
                userId,
                new ChangePasswordRequest("incorrect-password", "new-password")
        ));

        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any(User.class));
        assertEquals("existing-encoded-password", user.getPassword());
    }

    @Test
    void rejectsReusingTheCurrentPassword() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).password("existing-encoded-password").build();
        UserRepository userRepository = mock(UserRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("same-password", "existing-encoded-password"))
                .thenReturn(true);

        AuthService service = new AuthService(
                userRepository,
                passwordEncoder,
                mock(JwtUtils.class)
        );

        assertThrows(BadRequestException.class, () -> service.changePassword(
                userId,
                new ChangePasswordRequest("same-password", "same-password")
        ));

        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any(User.class));
    }
}
