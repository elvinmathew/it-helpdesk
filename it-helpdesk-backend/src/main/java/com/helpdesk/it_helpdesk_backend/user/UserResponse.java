package com.helpdesk.it_helpdesk_backend.user;

import java.time.Instant;

public record UserResponse(
        String id,
        String name,
        String email,
        Role role,
        boolean active,
        Instant createdAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                String.valueOf(user.getId()),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
