package com.helpdesk.it_helpdesk_backend.statushistory;

import com.helpdesk.it_helpdesk_backend.status.Status;
import com.helpdesk.it_helpdesk_backend.ticket.Ticket;
import com.helpdesk.it_helpdesk_backend.user.User;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "status_history")
public class StatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id")
    private Ticket ticket;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "from_status_id")
    private Status fromStatus;                   // null when first status is set

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "to_status_id")
    private Status toStatus;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by")
    private User changedBy;                     // null = changed by "System"

    @Column(name = "changed_at", nullable = false, updatable = false)
    private Instant changedAt;

    @PrePersist
    void onCreate() {
        changedAt = Instant.now();
    }

    public StatusHistory() {
    }

    public Long getId() { return id; }
    public Ticket getTicket() { return ticket; }
    public void setTicket(Ticket ticket) { this.ticket = ticket; }
    public Status getFromStatus() { return fromStatus; }
    public void setFromStatus(Status fromStatus) { this.fromStatus = fromStatus; }
    public Status getToStatus() { return toStatus; }
    public void setToStatus(Status toStatus) { this.toStatus = toStatus; }
    public User getChangedBy() { return changedBy; }
    public void setChangedBy(User changedBy) { this.changedBy = changedBy; }
    public Instant getChangedAt() { return changedAt; }
}
