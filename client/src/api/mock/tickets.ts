import type {
  Category,
  CreateTicketInput,
  Priority,
  Status,
  Ticket,
  TicketDetail,
  TicketFilters,
} from '../types'
import {
  addCommentRecord,
  assignTicketRecord,
  changePriorityRecord,
  changeStatusRecord,
  createTicketRecord,
  currentUser,
  getCategories,
  getStatuses,
  getTicketDetailResponse,
  listTickets,
  requireRole,
} from './db'

const LATENCY_MS = 350

function wait(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, LATENCY_MS))
}

export async function mockListTickets(
  filters: TicketFilters = {},
): Promise<Ticket[]> {
  await wait()
  return listTickets(currentUser(), filters)
}

export async function mockGetTicket(ticketId: number): Promise<TicketDetail> {
  await wait()
  return getTicketDetailResponse(ticketId, currentUser())
}

export async function mockCreateTicket(
  input: CreateTicketInput,
): Promise<Ticket> {
  await wait()
  const user = currentUser()
  return createTicketRecord(input, user)
}

export async function mockSetStatus(
  ticketId: number,
  statusId: number,
): Promise<Ticket> {
  await wait()
  const user = currentUser()
  requireRole(user, ['AGENT', 'ADMIN'])
  return changeStatusRecord(ticketId, statusId, user)
}

export async function mockAssignTicket(
  ticketId: number,
  assigneeId: number,
): Promise<Ticket> {
  await wait()
  const user = currentUser()
  requireRole(user, ['AGENT', 'ADMIN'])
  return assignTicketRecord(ticketId, assigneeId)
}

export async function mockSetPriority(
  ticketId: number,
  priority: Priority,
): Promise<Ticket> {
  await wait()
  const user = currentUser()
  requireRole(user, ['AGENT', 'ADMIN'])
  return changePriorityRecord(ticketId, priority)
}

export async function mockAddComment(
  ticketId: number,
  message: string,
): Promise<TicketDetail> {
  await wait()
  const user = currentUser()

  // Reuses the detail lookup so employees cannot comment on other people's
  // tickets (it throws a 404 in that case).
  getTicketDetailResponse(ticketId, user)

  return addCommentRecord(ticketId, message, user)
}

export async function mockListStatuses(): Promise<Status[]> {
  await wait()
  return getStatuses()
}

export async function mockListCategories(activeOnly = false): Promise<Category[]> {
  await wait()
  const categories = getCategories()
  return activeOnly ? categories.filter((category) => category.active) : categories
}
