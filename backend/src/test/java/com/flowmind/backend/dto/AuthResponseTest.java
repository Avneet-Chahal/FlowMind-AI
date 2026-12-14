package com.flowmind.backend.dto;

import com.flowmind.backend.model.User;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class AuthResponseTest {

    @Test
    void userDtoIncludesBothTimestampsAndNeverContainsPassword() {
        LocalDateTime createdAt = LocalDateTime.parse("2026-01-02T03:04:05");
        LocalDateTime updatedAt = LocalDateTime.parse("2026-02-03T04:05:06");
        User user = User.builder()
                .id(UUID.randomUUID())
                .name("Flow Mind")
                .email("flow@example.com")
                .password("encoded-secret")
                .role(User.Role.MEMBER)
                .createdAt(createdAt)
                .updatedAt(updatedAt)
                .build();

        AuthResponse.UserDto response = AuthResponse.UserDto.from(user);

        assertEquals(createdAt, response.createdAt());
        assertEquals(updatedAt, response.updatedAt());
        assertEquals("member", response.role());
        assertFalse(Arrays.stream(AuthResponse.UserDto.class.getRecordComponents())
                .anyMatch(component -> component.getName().equals("password")));
    }
}
