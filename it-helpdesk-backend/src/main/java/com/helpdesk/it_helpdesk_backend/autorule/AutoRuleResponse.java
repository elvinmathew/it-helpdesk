package com.helpdesk.it_helpdesk_backend.autorule;

public record AutoRuleResponse(
        String id,
        String fromStatusId,
        String fromStatusName,
        String toStatusId,
        String toStatusName,
        Integer afterHours,
        boolean enabled
) {
    public static AutoRuleResponse from(AutoRule rule) {
        return new AutoRuleResponse(
                String.valueOf(rule.getId()),
                String.valueOf(rule.getFromStatus().getId()),
                rule.getFromStatus().getName(),
                rule.getToStatus() != null ? String.valueOf(rule.getToStatus().getId()) : null,
                rule.getToStatus() != null ? rule.getToStatus().getName() : null,
                rule.getAfterHours(),
                rule.isEnabled()
        );
    }
}
