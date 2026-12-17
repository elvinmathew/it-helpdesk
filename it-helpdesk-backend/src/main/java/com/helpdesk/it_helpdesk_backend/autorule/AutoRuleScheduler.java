package com.helpdesk.it_helpdesk_backend.autorule;

import com.helpdesk.it_helpdesk_backend.status.Status;
import com.helpdesk.it_helpdesk_backend.statushistory.StatusHistory;
import com.helpdesk.it_helpdesk_backend.statushistory.StatusHistoryRepository;
import com.helpdesk.it_helpdesk_backend.ticket.Ticket;
import com.helpdesk.it_helpdesk_backend.ticket.TicketRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Component
public class AutoRuleScheduler {

    private final AutoRuleRepository autoRuleRepository;
    private final TicketRepository ticketRepository;
    private final StatusHistoryRepository statusHistoryRepository;

    public AutoRuleScheduler(AutoRuleRepository autoRuleRepository,
                             TicketRepository ticketRepository,
                             StatusHistoryRepository statusHistoryRepository) {
        this.autoRuleRepository = autoRuleRepository;
        this.ticketRepository = ticketRepository;
        this.statusHistoryRepository = statusHistoryRepository;
    }

    // Reads rules to decide if an unassigned ticket is overdue. Nothing is saved.
    public static boolean isOverdue(Ticket ticket, List<AutoRule> rules) {
        if (ticket.getAssignedTo() != null) return false;

        Instant now = Instant.now();
        for (AutoRule rule : rules) {
            if (!rule.isEnabled() || rule.getToStatus() != null) continue;
            if (!rule.getFromStatus().getId().equals(ticket.getStatus().getId())) continue;
            if (now.isAfter(ticket.getCreatedAt().plus(Duration.ofHours(rule.getAfterHours())))) {
                return true;
            }
        }
        return false;
    }

    // Runs when the app starts and then every 5 minutes.
    @Scheduled(fixedDelay = 300_000)
    @Transactional
    public void applyRules() {
        Instant now = Instant.now();

        for (AutoRule rule : autoRuleRepository.findAll()) {
            if (!rule.isEnabled() || rule.getToStatus() == null) continue;
            if (!rule.getToStatus().isActive()) continue;

            for (Ticket ticket : ticketRepository.findByStatusId(rule.getFromStatus().getId())) {
                Instant since = lastTimeInStatus(ticket);
                if (!since.plus(Duration.ofHours(rule.getAfterHours())).isAfter(now)) {
                    moveTicket(ticket, rule.getToStatus());
                }
            }
        }
    }

    private Instant lastTimeInStatus(Ticket ticket) {
        return statusHistoryRepository
                .findTopByTicketIdAndToStatusIdOrderByChangedAtDesc(ticket.getId(), ticket.getStatus().getId())
                .map(StatusHistory::getChangedAt)
                .orElse(ticket.getCreatedAt());
    }

    private void moveTicket(Ticket ticket, Status toStatus) {
        Status fromStatus = ticket.getStatus();
        ticket.setStatus(toStatus);
        ticketRepository.save(ticket);

        StatusHistory history = new StatusHistory();
        history.setTicket(ticket);
        history.setFromStatus(fromStatus);
        history.setToStatus(toStatus);
        history.setChangedBy(null);   // null = System
        statusHistoryRepository.save(history);
    }
}
