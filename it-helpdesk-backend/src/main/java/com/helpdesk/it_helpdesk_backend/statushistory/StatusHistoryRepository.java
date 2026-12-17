package com.helpdesk.it_helpdesk_backend.statushistory;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface StatusHistoryRepository extends JpaRepository<StatusHistory, Long> {
    List<StatusHistory> findByTicketIdOrderByChangedAtAsc(Long ticketId);
    Optional<StatusHistory> findTopByTicketIdAndToStatusIdOrderByChangedAtDesc(Long ticketId, Long toStatusId);
}
