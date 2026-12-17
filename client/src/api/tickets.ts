import { request, USE_MOCK } from './client'
import {
  mockAddComment,
  mockAssignTicket,
  mockCreateTicket,
  mockGetTicket,
  mockListTickets,
  mockSetPriority,
  mockSetStatus,
} from './mock/tickets'
import type {
  CreateTicketInput,
  Priority,
  Ticket,
  TicketDetail,
  TicketFilters,
} from './types'

/**
 * Ticket contract (Spring Boot):
 *
 *   GET    /tickets                  -> Ticket[] (summaries)
 *   GET    /tickets/{id}             -> TicketDetail (comments + history)
 *   POST   /tickets                  -> Ticket (201, summary)
 *   PATCH  /tickets/{id}/status      -> TicketDetail
 *   PATCH  /tickets/{id}/assign      -> TicketDetail ({ agentId?, priority? })
 *   POST   /tickets/{id}/comments    -> TicketDetail (201)
 *
 * There is no separate priority route: priority is set through /assign.
 */
export const ticketsApi = {
  list(filters: TicketFilters = {}): Promise<Ticket[]> {
    if (USE_MOCK) {
      return mockListTickets(filters)
    }

    const params = new URLSearchParams()

    if (filters.statusId !== undefined) {
      params.set('statusId', String(filters.statusId))
    }
    if (filters.priority) params.set('priority', filters.priority)
    if (filters.categoryId !== undefined) {
      params.set('categoryId', String(filters.categoryId))
    }
    if (filters.assigneeId !== undefined) {
      params.set('assigneeId', String(filters.assigneeId))
    }
    if (filters.search) params.set('search', filters.search)

    const query = params.toString()

    return request<Ticket[]>(`/tickets${query ? `?${query}` : ''}`)
  },

  get(ticketId: number): Promise<TicketDetail> {
    if (USE_MOCK) {
      return mockGetTicket(ticketId)
    }

    return request<TicketDetail>(`/tickets/${ticketId}`)
  },

  create(input: CreateTicketInput): Promise<Ticket> {
    if (USE_MOCK) {
      return mockCreateTicket(input)
    }

    return request<Ticket>('/tickets', { method: 'POST', body: input })
  },

  async setStatus(ticketId: number, statusId: number): Promise<void> {
    if (USE_MOCK) {
      await mockSetStatus(ticketId, statusId)
      return
    }

    await request(`/tickets/${ticketId}/status`, {
      method: 'PATCH',
      body: { statusId },
    })
  },

  async assign(ticketId: number, agentId: number): Promise<void> {
    if (USE_MOCK) {
      await mockAssignTicket(ticketId, agentId)
      return
    }

    await request(`/tickets/${ticketId}/assign`, {
      method: 'PATCH',
      body: { agentId },
    })
  },

  async setPriority(ticketId: number, priority: Priority): Promise<void> {
    if (USE_MOCK) {
      await mockSetPriority(ticketId, priority)
      return
    }

    await request(`/tickets/${ticketId}/assign`, {
      method: 'PATCH',
      body: { priority },
    })
  },

  addComment(ticketId: number, message: string): Promise<TicketDetail> {
    if (USE_MOCK) {
      return mockAddComment(ticketId, message)
    }

    return request<TicketDetail>(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: { message },
    })
  },
}
