package com.flowmind.backend.dto;

import java.time.LocalDateTime;

public record AuthResponse(
        String token,
        UserDto user
) {
    public record UserDto(
            String id,
            String name,
            String email,
            String role,
            String avatarUrl,
            LocalDateTime createdAt
    ) {}
}

