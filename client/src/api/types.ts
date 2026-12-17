export type Role = 'EMPLOYEE' | 'AGENT' | 'ADMIN'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  active: boolean
}

export interface AuthResponse {
  token: string
  user: User
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}

export type FieldErrors = Partial<Record<string, string>>

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors?: FieldErrors

  constructor(message: string, status: number, fieldErrors?: FieldErrors) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH'

export interface Status {
  id: number
  name: string
  active: boolean
}

export interface Category {
  id: number
  name: string
  active: boolean
}

/**
 * Mirrors the backend TicketResponse (summary view). The detailed view adds
 * `comments` and `history`.
 */
export interface Ticket {
  id: number
  title: string
  description: string
  categoryId: number
  categoryName: string
  statusId: number
  statusName: string
  priority: Priority | null
  createdById: number
  createdByName: string
  assignedToId: number | null
  assignedToName: string | null
  createdAt: string
  updatedAt: string
}

export interface TicketComment {
  id: number
  authorName: string
  authorRole: Role
  message: string
  createdAt: string
}

export interface TicketHistory {
  id: number
  fromStatus: string | null
  toStatus: string
  changedBy: string
  changedAt: string
}

export interface TicketDetail extends Ticket {
  comments: TicketComment[]
  history: TicketHistory[]
}

export interface CreateTicketInput {
  title: string
  description: string
  categoryId: number
}

export interface TicketFilters {
  statusId?: number
  priority?: Priority
  categoryId?: number
  assigneeId?: number
  search?: string
}

export interface EmployeeDashboard {
  openCount: number
  resolvedCount: number
}

export interface AgentDashboard {
  unassignedCount: number
  overdueCount: number
}

export interface StatusCount {
  statusId: number
  statusName: string
  count: number
}

export interface CategoryCount {
  categoryId: number
  categoryName: string
  count: number
}

export interface PriorityCount {
  priority: Priority | null
  count: number
}

export interface AgentCount {
  agentId: number
  agentName: string
  count: number
}

export interface AdminDashboard {
  totalTickets: number
  openTickets: number
  resolvedTickets: number
  overdueTickets: number
  unassignedTickets: number
  activeAgents: number
  byStatus: StatusCount[]
  byCategory: CategoryCount[]
  byPriority: PriorityCount[]
  byAgent: AgentCount[]
}

export interface HelpdeskSettings {
  overdueHours: number
}
