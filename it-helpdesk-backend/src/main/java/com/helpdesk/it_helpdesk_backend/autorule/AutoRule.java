package com.helpdesk.it_helpdesk_backend.autorule;

import com.helpdesk.it_helpdesk_backend.status.Status;
import jakarta.persistence.*;

@Entity
@Table(name = "auto_rules")
public class AutoRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "from_status_id")
    private Status fromStatus;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "to_status_id")
    private Status toStatus;                     // null = only flag overdue, don't move

    @Column(name = "after_hours", nullable = false)
    private Integer afterHours;

    @Column(nullable = false)
    private boolean enabled = true;

    public AutoRule() {
    }

    public AutoRule(Status fromStatus, Status toStatus, Integer afterHours) {
        this.fromStatus = fromStatus;
        this.toStatus = toStatus;
        this.afterHours = afterHours;
        this.enabled = true;
    }

    public Long getId() { return id; }
    public Status getFromStatus() { return fromStatus; }
    public void setFromStatus(Status fromStatus) { this.fromStatus = fromStatus; }
    public Status getToStatus() { return toStatus; }
    public void setToStatus(Status toStatus) { this.toStatus = toStatus; }
    public Integer getAfterHours() { return afterHours; }
    public void setAfterHours(Integer afterHours) { this.afterHours = afterHours; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
}
