package com.helpdesk.it_helpdesk_backend.status;

public record StatusResponse(String id, String name, boolean active) {

    public static StatusResponse from(Status status) {
        return new StatusResponse(
                String.valueOf(status.getId()),
                status.getName(),
                status.isActive()
        );
    }
}
