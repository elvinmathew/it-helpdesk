package com.helpdesk.it_helpdesk_backend.ticket;

public record AssignTicketRequest(
        Long agentId,
        Priority priority
) {}
