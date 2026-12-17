package com.helpdesk.it_helpdesk_backend.ticket;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.helpdesk.it_helpdesk_backend.comment.Comment;
import com.helpdesk.it_helpdesk_backend.statushistory.StatusHistory;

import java.time.Instant;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record TicketResponse(
        Long id,
        String title,
        String description,
        Long categoryId,
        String categoryName,
        Long statusId,
        String statusName,
        Priority priority,
        Long createdById,
        String createdByName,
        Long assignedToId,
        String assignedToName,
        Instant createdAt,
        Instant updatedAt,
        boolean overdue,
        List<CommentItem> comments,
        List<HistoryItem> history
) {
    public record CommentItem(Long id, String authorName, String authorRole, String message, Instant createdAt) {}
    public record HistoryItem(Long id, String fromStatus, String toStatus, String changedBy, Instant changedAt) {}

    public static TicketResponse summary(Ticket t, boolean overdue) {
        return new TicketResponse(
                t.getId(), t.getTitle(), t.getDescription(),
                t.getCategory().getId(), t.getCategory().getName(),
                t.getStatus().getId(), t.getStatus().getName(),
                t.getPriority(),
                t.getCreatedBy().getId(), t.getCreatedBy().getName(),
                t.getAssignedTo() != null ? t.getAssignedTo().getId() : null,
                t.getAssignedTo() != null ? t.getAssignedTo().getName() : null,
                t.getCreatedAt(), t.getUpdatedAt(), overdue,
                null, null
        );
    }

    public static TicketResponse detailed(Ticket t, boolean overdue, List<Comment> comments, List<StatusHistory> history) {
        var commentItems = comments.stream()
                .map(c -> new CommentItem(c.getId(), c.getAuthor().getName(), c.getAuthor().getRole().name(), c.getMessage(), c.getCreatedAt()))
                .toList();

        var historyItems = history.stream()
                .map(h -> new HistoryItem(
                        h.getId(),
                        h.getFromStatus() != null ? h.getFromStatus().getName() : null,
                        h.getToStatus().getName(),
                        h.getChangedBy() != null ? h.getChangedBy().getName() : "System",
                        h.getChangedAt()
                ))
                .toList();

        return new TicketResponse(
                t.getId(), t.getTitle(), t.getDescription(),
                t.getCategory().getId(), t.getCategory().getName(),
                t.getStatus().getId(), t.getStatus().getName(),
                t.getPriority(),
                t.getCreatedBy().getId(), t.getCreatedBy().getName(),
                t.getAssignedTo() != null ? t.getAssignedTo().getId() : null,
                t.getAssignedTo() != null ? t.getAssignedTo().getName() : null,
                t.getCreatedAt(), t.getUpdatedAt(), overdue,
                commentItems, historyItems
        );
    }
}
