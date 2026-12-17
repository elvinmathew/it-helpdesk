package com.helpdesk.it_helpdesk_backend.ticket;

import com.helpdesk.it_helpdesk_backend.user.User;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping
    public List<TicketResponse> list(
            @AuthenticationPrincipal User currentUser,
            @RequestParam(required = false) Long statusId,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam(required = false) String search
    ) {
        return ticketService.list(currentUser, statusId, priority, categoryId, assigneeId, search);
    }

    @PostMapping
    public ResponseEntity<TicketResponse> create(
            @Valid @RequestBody CreateTicketRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketService.create(request, currentUser));
    }

    @GetMapping("/{id}")
    public TicketResponse getById(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser
    ) {
        return ticketService.getById(id, currentUser);
    }

    @PatchMapping("/{id}/status")
    public TicketResponse updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStatusRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ticketService.updateStatus(id, request, currentUser);
    }

    @PatchMapping("/{id}/assign")
    public TicketResponse assign(
            @PathVariable Long id,
            @RequestBody AssignTicketRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ticketService.assign(id, request, currentUser);
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<TicketResponse> addComment(
            @PathVariable Long id,
            @Valid @RequestBody CreateCommentRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketService.addComment(id, request, currentUser));
    }
}
