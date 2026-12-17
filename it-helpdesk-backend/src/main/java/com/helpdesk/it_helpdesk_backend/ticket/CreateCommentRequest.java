package com.helpdesk.it_helpdesk_backend.ticket;

import jakarta.validation.constraints.NotBlank;

public record CreateCommentRequest(
        @NotBlank(message = "Comment message is required") String message
) {}
