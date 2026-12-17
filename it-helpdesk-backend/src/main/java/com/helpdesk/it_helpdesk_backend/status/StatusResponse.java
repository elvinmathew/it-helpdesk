package com.helpdesk.it_helpdesk_backend.status;

public record StatusResponse(Long id, String name, boolean active) {

    public static StatusResponse from(Status status) {
        return new StatusResponse(
                status.getId(),
                status.getName(),
                status.isActive()
        );
    }
}
