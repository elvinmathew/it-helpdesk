package com.helpdesk.it_helpdesk_backend.statushistory;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StatusHistoryRepository extends JpaRepository<StatusHistory, Long> {
    List<StatusHistory> findByTicketIdOrderByChangedAtAsc(Long ticketId);
}
