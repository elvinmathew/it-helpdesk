import type {
  AdminDashboard,
  AgentDashboard,
  CategoryCount,
  EmployeeDashboard,
  Priority,
  PriorityCount,
  StatusCount,
  Ticket,
  User,
} from '../api/types'
import { isOverdue } from './ticket-meta'

const INACTIVE_STATUS_NAMES = new Set(['resolved', 'closed'])
const PRIORITIES: Array<Priority | null> = ['HIGH', 'MEDIUM', 'LOW', null]

function isOpenTicket(ticket: Ticket): boolean {
  return !INACTIVE_STATUS_NAMES.has(ticket.statusName.trim().toLowerCase())
}

function isResolvedTicket(ticket: Ticket): boolean {
  return ticket.statusName.trim().toLowerCase() === 'resolved'
}

function countByStatus(tickets: Ticket[]): StatusCount[] {
  const counts = new Map<number, StatusCount>()

  for (const ticket of tickets) {
    const existing = counts.get(ticket.statusId)
    if (existing) {
      existing.count += 1
    } else {
      counts.set(ticket.statusId, {
        statusId: ticket.statusId,
        statusName: ticket.statusName,
        count: 1,
      })
    }
  }

  return [...counts.values()].sort((left, right) => left.statusId - right.statusId)
}

function countByCategory(tickets: Ticket[]): CategoryCount[] {
  const counts = new Map<number, CategoryCount>()

  for (const ticket of tickets) {
    const existing = counts.get(ticket.categoryId)
    if (existing) {
      existing.count += 1
    } else {
      counts.set(ticket.categoryId, {
        categoryId: ticket.categoryId,
        categoryName: ticket.categoryName,
        count: 1,
      })
    }
  }

  return [...counts.values()].sort(
    (left, right) => left.categoryId - right.categoryId,
  )
}

export function buildEmployeeDashboard(tickets: Ticket[]): EmployeeDashboard {
  return {
    openCount: tickets.filter(isOpenTicket).length,
    resolvedCount: tickets.filter(isResolvedTicket).length,
  }
}

export function buildAgentDashboard(tickets: Ticket[]): AgentDashboard {
  return {
    unassignedCount: tickets.filter(
      (ticket) => ticket.assignedToId === null || ticket.assignedToId === undefined
    ).length,
    overdueCount: tickets.filter(isOverdue).length,
  }
}

export function buildAdminDashboard(
  tickets: Ticket[],
  users: User[],
): AdminDashboard {
  const activeAgents = users.filter(
    (user) => user.role === 'AGENT' && user.active,
  )

  const byStatus = countByStatus(tickets)
  const byCategory = countByCategory(tickets)

  const byPriority: PriorityCount[] = PRIORITIES.map((priority) => ({
    priority,
    count: tickets.filter((ticket) => ticket.priority === priority).length,
  }))

  const byAgent = activeAgents
    .map((agent) => ({
      agentId: agent.id,
      agentName: agent.name,
      count: tickets.filter((ticket) => ticket.assignedToId === agent.id)
        .length,
    }))
    .sort(
      (left, right) =>
        right.count - left.count ||
        left.agentName.localeCompare(right.agentName),
    )

  return {
    totalTickets: tickets.length,
    openTickets: tickets.filter(isOpenTicket).length,
    resolvedTickets: tickets.filter(isResolvedTicket).length,
    overdueTickets: tickets.filter(isOverdue).length,
    unassignedTickets: tickets.filter(
      (ticket) => ticket.assignedToId === null && isOpenTicket(ticket),
    ).length,
    activeAgents: activeAgents.length,
    byStatus,
    byCategory,
    byPriority,
    byAgent,
  }
}
