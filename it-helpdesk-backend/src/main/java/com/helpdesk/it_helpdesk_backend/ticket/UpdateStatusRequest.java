package com.helpdesk.it_helpdesk_backend.ticket;

import jakarta.validation.constraints.NotNull;

public record UpdateStatusRequest(
        @NotNull(message = "Status ID is required") Long statusId
) {}
