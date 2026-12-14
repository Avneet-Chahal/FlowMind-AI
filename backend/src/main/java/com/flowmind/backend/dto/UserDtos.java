package com.flowmind.backend.dto;

import com.flowmind.backend.model.User;

import java.time.LocalDateTime;
import java.util.UUID;

public final class UserDtos {
    private UserDtos() {}

    public record RoleUpdateRequest(String role) {}

    public record UserAdminResponse(
            UUID id,
            String name,
            String email,
            String role,
            String avatarUrl,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        public static UserAdminResponse from(User user) {
            return new UserAdminResponse(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getRole().name().toLowerCase(java.util.Locale.ROOT),
                    user.getAvatarUrl(),
                    user.getCreatedAt(),
                    user.getUpdatedAt()
            );
        }
    }
}
