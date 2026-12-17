package com.helpdesk.it_helpdesk_backend.category;

public record CategoryResponse(String id, String name, boolean active) {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(
                String.valueOf(category.getId()),
                category.getName(),
                category.isActive()
        );
    }
}
