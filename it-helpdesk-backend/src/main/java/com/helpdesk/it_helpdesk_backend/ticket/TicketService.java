package com.helpdesk.it_helpdesk_backend.ticket;

import com.helpdesk.it_helpdesk_backend.autorule.AutoRule;
import com.helpdesk.it_helpdesk_backend.autorule.AutoRuleRepository;
import com.helpdesk.it_helpdesk_backend.autorule.AutoRuleScheduler;
import com.helpdesk.it_helpdesk_backend.category.Category;
import com.helpdesk.it_helpdesk_backend.category.CategoryRepository;
import com.helpdesk.it_helpdesk_backend.comment.Comment;
import com.helpdesk.it_helpdesk_backend.comment.CommentRepository;
import com.helpdesk.it_helpdesk_backend.common.ApiException;
import com.helpdesk.it_helpdesk_backend.status.Status;
import com.helpdesk.it_helpdesk_backend.status.StatusRepository;
import com.helpdesk.it_helpdesk_backend.statushistory.StatusHistory;
import com.helpdesk.it_helpdesk_backend.statushistory.StatusHistoryRepository;
import com.helpdesk.it_helpdesk_backend.user.Role;
import com.helpdesk.it_helpdesk_backend.user.User;
import com.helpdesk.it_helpdesk_backend.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final CategoryRepository categoryRepository;
    private final StatusRepository statusRepository;
    private final UserRepository userRepository;
    private final CommentRepository commentRepository;
    private final StatusHistoryRepository statusHistoryRepository;
    private final AutoRuleRepository autoRuleRepository;

    public TicketService(
            TicketRepository ticketRepository,
            CategoryRepository categoryRepository,
            StatusRepository statusRepository,
            UserRepository userRepository,
            CommentRepository commentRepository,
            StatusHistoryRepository statusHistoryRepository,
            AutoRuleRepository autoRuleRepository
    ) {
        this.ticketRepository = ticketRepository;
        this.categoryRepository = categoryRepository;
        this.statusRepository = statusRepository;
        this.userRepository = userRepository;
        this.commentRepository = commentRepository;
        this.statusHistoryRepository = statusHistoryRepository;
        this.autoRuleRepository = autoRuleRepository;
    }

    @Transactional
    public TicketResponse create(CreateTicketRequest req, User currentUser) {
        Category category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(404, "Category not found."));
        if (!category.isActive()) {
            throw new ApiException(400, "Selected category is no longer active.");
        }

        Status openStatus = statusRepository.findByName("Open")
                .orElseThrow(() -> new ApiException(500, "Default 'Open' status is missing."));

        Ticket ticket = new Ticket();
        ticket.setTitle(req.title().trim());
        ticket.setDescription(req.description().trim());
        ticket.setCategory(category);
        ticket.setStatus(openStatus);
        ticket.setCreatedBy(currentUser);
        Ticket saved = ticketRepository.save(ticket);

        StatusHistory initialHistory = new StatusHistory();
        initialHistory.setTicket(saved);
        initialHistory.setFromStatus(null);
        initialHistory.setToStatus(openStatus);
        initialHistory.setChangedBy(currentUser);
        statusHistoryRepository.save(initialHistory);

        return TicketResponse.summary(saved, false);
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> list(
            User currentUser,
            Long statusId,
            Priority priority,
            Long categoryId,
            Long assigneeId,
            String search
    ) {
        List<Ticket> base = currentUser.getRole() == Role.EMPLOYEE
                ? ticketRepository.findByCreatedByIdOrderByCreatedAtDesc(currentUser.getId())
                : ticketRepository.findAllByOrderByCreatedAtDesc();

        List<AutoRule> rules = autoRuleRepository.findAll();

        return base.stream()
                .filter(t -> statusId == null || t.getStatus().getId().equals(statusId))
                .filter(t -> priority == null || t.getPriority() == priority)
                .filter(t -> categoryId == null || t.getCategory().getId().equals(categoryId))
                .filter(t -> assigneeId == null || (t.getAssignedTo() != null && t.getAssignedTo().getId().equals(assigneeId)))
                .filter(t -> search == null || search.isBlank() || t.getTitle().toLowerCase().contains(search.trim().toLowerCase()))
                .map(t -> TicketResponse.summary(t, AutoRuleScheduler.isOverdue(t, rules)))
                .toList();
    }

    @Transactional(readOnly = true)
    public TicketResponse getById(Long id, User currentUser) {
        Ticket ticket = findTicketOrThrow(id);
        enforceCanAccess(ticket, currentUser);
        boolean overdue = AutoRuleScheduler.isOverdue(ticket, autoRuleRepository.findAll());
        return TicketResponse.detailed(
                ticket,
                overdue,
                commentRepository.findByTicketIdOrderByCreatedAtAsc(id),
                statusHistoryRepository.findByTicketIdOrderByChangedAtAsc(id)
        );
    }

    @Transactional
    public TicketResponse updateStatus(Long id, UpdateStatusRequest req, User currentUser) {
        if (currentUser.getRole() == Role.EMPLOYEE) {
            throw new ApiException(403, "Only agents or admins can change ticket status.");
        }
        Ticket ticket = findTicketOrThrow(id);
        Status newStatus = statusRepository.findById(req.statusId())
                .orElseThrow(() -> new ApiException(404, "Status not found."));
        if (!newStatus.isActive()) {
            throw new ApiException(400, "Cannot move ticket to an inactive status.");
        }

        Status oldStatus = ticket.getStatus();
        ticket.setStatus(newStatus);
        ticketRepository.save(ticket);

        StatusHistory history = new StatusHistory();
        history.setTicket(ticket);
        history.setFromStatus(oldStatus);
        history.setToStatus(newStatus);
        history.setChangedBy(currentUser);
        statusHistoryRepository.save(history);

        return getById(id, currentUser);
    }

    @Transactional
    public TicketResponse assign(Long id, AssignTicketRequest req, User currentUser) {
        if (currentUser.getRole() == Role.EMPLOYEE) {
            throw new ApiException(403, "Only agents or admins can assign tickets or set priority.");
        }
        Ticket ticket = findTicketOrThrow(id);

        if (req.agentId() != null) {
            User agent = userRepository.findById(req.agentId())
                    .orElseThrow(() -> new ApiException(404, "Assignee not found."));
            if (!agent.isActive() || agent.getRole() == Role.EMPLOYEE) {
                throw new ApiException(400, "Ticket must be assigned to an active Agent or Admin.");
            }
            ticket.setAssignedTo(agent);
        }
        if (req.priority() != null) {
            ticket.setPriority(req.priority());
        }
        ticketRepository.save(ticket);
        return getById(id, currentUser);
    }

    @Transactional
    public TicketResponse addComment(Long id, CreateCommentRequest req, User currentUser) {
        Ticket ticket = findTicketOrThrow(id);
        enforceCanAccess(ticket, currentUser);

        Comment comment = new Comment();
        comment.setTicket(ticket);
        comment.setAuthor(currentUser);
        comment.setMessage(req.message().trim());
        commentRepository.save(comment);

        ticketRepository.save(ticket);
        return getById(id, currentUser);
    }

    private Ticket findTicketOrThrow(Long id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ApiException(404, "Ticket not found."));
    }

    private void enforceCanAccess(Ticket ticket, User user) {
        if (user.getRole() == Role.EMPLOYEE && !ticket.getCreatedBy().getId().equals(user.getId())) {
            throw new ApiException(403, "You can only view or comment on your own tickets.");
        }
    }
}
