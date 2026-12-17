import type { Ticket, TicketFilters } from '../api/types'

/**
 * Mirrors the filter semantics of GET /tickets, applied to the full ticket
 * list fetched once so dashboard summaries stay independent of active filters.
 */
export function filterTickets(
  tickets: Ticket[],
  filters: TicketFilters,
): Ticket[] {
  const search = filters.search?.trim().toLowerCase()

  return tickets.filter((ticket) => {
    if (filters.statusId !== undefined && ticket.statusId !== filters.statusId) {
      return false
    }
    if (filters.priority && ticket.priority !== filters.priority) {
      return false
    }
    if (
      filters.categoryId !== undefined &&
      ticket.categoryId !== filters.categoryId
    ) {
      return false
    }
    if (
      filters.assigneeId !== undefined &&
      ticket.assignedToId !== filters.assigneeId
    ) {
      return false
    }
    if (search && !ticket.title.toLowerCase().includes(search)) {
      return false
    }

    return true
  })
}
