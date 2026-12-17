package com.helpdesk.it_helpdesk_backend.ticket;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum Priority {
    LOW,
    MEDIUM,
    HIGH;

    @JsonValue
    public String toJson() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static Priority fromJson(String value) {
        return Priority.valueOf(value.trim().toUpperCase());
    }
}
