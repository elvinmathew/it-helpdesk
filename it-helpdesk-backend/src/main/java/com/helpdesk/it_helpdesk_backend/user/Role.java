package com.helpdesk.it_helpdesk_backend.user;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum Role {
    EMPLOYEE,
    AGENT,
    ADMIN;

    @JsonValue
    public String toJson() {
        return name().toLowerCase();
    }

    @JsonCreator
    public static Role fromJson(String value) {
        return Role.valueOf(value.trim().toUpperCase());
    }
}
