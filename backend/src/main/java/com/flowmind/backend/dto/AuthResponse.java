package com.flowmind.backend.dto;

import com.flowmind.backend.model.User;

import java.time.LocalDateTime;
import java.util.Locale;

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
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        public static UserDto from(User user) {
            return new UserDto(
                    user.getId().toString(),
                    user.getName(),
                    user.getEmail(),
                    user.getRole().name().toLowerCase(Locale.ROOT),
                    user.getAvatarUrl(),
                    user.getCreatedAt(),
                    user.getUpdatedAt()
            );
        }
    }
}

