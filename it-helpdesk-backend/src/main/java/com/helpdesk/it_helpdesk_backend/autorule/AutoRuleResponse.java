package com.helpdesk.it_helpdesk_backend.autorule;

public record AutoRuleResponse(
        Long id,
        Long fromStatusId,
        String fromStatusName,
        Long toStatusId,
        String toStatusName,
        Integer afterHours,
        boolean enabled
) {
    public static AutoRuleResponse from(AutoRule rule) {
        return new AutoRuleResponse(
                rule.getId(),
                rule.getFromStatus().getId(),
                rule.getFromStatus().getName(),
                rule.getToStatus() != null ? rule.getToStatus().getId() : null,
                rule.getToStatus() != null ? rule.getToStatus().getName() : null,
                rule.getAfterHours(),
                rule.isEnabled()
        );
    }
}
