package com.helpdesk.it_helpdesk_backend.auth;

import com.helpdesk.it_helpdesk_backend.user.UserResponse;

public record AuthResponse(
        String token,
        UserResponse user
) {}
