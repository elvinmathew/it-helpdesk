package com.helpdesk.it_helpdesk_backend.common;

import java.util.Map;

public class ApiException extends RuntimeException {

    private final int status;
    private final Map<String, String> fieldErrors;

    public ApiException(int status, String message) {
        super(message);
        this.status = status;
        this.fieldErrors = null;
    }

    public ApiException(int status, String message, Map<String, String> fieldErrors) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors;
    }

    public int getStatus() {
        return status;
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
