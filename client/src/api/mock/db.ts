import {
  ApiError,
  type Category,
  type HelpdeskSettings,
  type Priority,
  type Role,
  type Status,
  type Ticket,
  type TicketComment,
  type TicketDetail,
  type TicketFilters,
  type TicketHistory,
  type User,
} from '../types'
import { readSession } from '../../auth/session'
import { readUsers, resetUsers, type StoredUser } from './storage'

const PREFIX = 'it-helpdesk.mock'
const VERSION_KEY = `${PREFIX}.data-version`
const DATA_VERSION = '2'

const TICKETS_KEY = `${PREFIX}.tickets`
const COMMENTS_KEY = `${PREFIX}.comments`
const HISTORY_KEY = `${PREFIX}.history`
const STATUSES_KEY = `${PREFIX}.statuses`
const CATEGORIES_KEY = `${PREFIX}.categories`
const SETTINGS_KEY = `${PREFIX}.settings`

const HOUR = 60 * 60 * 1000
const DEFAULT_OVERDUE_HOURS = 24

/* -------------------------------------------------------------------------- */
/*                        Seeded catalogs (backend IDs)                       */
/* -------------------------------------------------------------------------- */

export const OPEN_STATUS_ID = 1

const STATUS_IDS = {
  OPEN: 1,
  IN_PROGRESS: 2,
  RESOLVED: 3,
  CLOSED: 4,
} as const

const CATEGORY_IDS = {
  HARDWARE: 1,
  SOFTWARE: 2,
  NETWORK: 3,
  VPN: 4,
  EMAIL: 5,
  ACCOUNT: 6,
  PRINTER: 7,
  SECURITY: 8,
  NEW_REQUEST: 9,
  OTHER: 10,
} as const

// IDs and order mirror DataSeeder, so mixed mode (real tickets + mock catalog)
// resolves names consistently on a freshly seeded backend database.
const SEED_STATUSES: Status[] = [
  { id: STATUS_IDS.OPEN, name: 'Open', active: true },
  { id: STATUS_IDS.IN_PROGRESS, name: 'In progress', active: true },
  { id: STATUS_IDS.RESOLVED, name: 'Resolved', active: true },
  { id: STATUS_IDS.CLOSED, name: 'Closed', active: true },
]

const CATEGORY_NAMES = [
  { id: CATEGORY_IDS.HARDWARE, name: 'Hardware' },
  { id: CATEGORY_IDS.SOFTWARE, name: 'Software' },
  { id: CATEGORY_IDS.NETWORK, name: 'Network' },
  { id: CATEGORY_IDS.VPN, name: 'VPN / Remote Access' },
  { id: CATEGORY_IDS.EMAIL, name: 'Email and Collaboration' },
  { id: CATEGORY_IDS.ACCOUNT, name: 'Account and Access' },
  { id: CATEGORY_IDS.PRINTER, name: 'Printer and Scanner' },
  { id: CATEGORY_IDS.SECURITY, name: 'Security' },
  { id: CATEGORY_IDS.NEW_REQUEST, name: 'New Request' },
  { id: CATEGORY_IDS.OTHER, name: 'Other' },
]

const SEED_CATEGORIES: Category[] = CATEGORY_NAMES.map((category) => ({
  ...category,
  active: true,
}))

export interface StoredTicket {
  id: number
  title: string
  description: string
  categoryId: number
  priority: Priority | null
  statusId: number
  createdById: number
  assignedToId: number | null
  createdAt: string
  updatedAt: string
}

export interface StoredComment {
  id: number
  ticketId: number
  authorId: number
  message: string
  createdAt: string
}

export interface StoredHistory {
  id: number
  ticketId: number
  fromStatusId: number | null
  toStatusId: number
  changedBy: number
  changedAt: string
}

interface MockData {
  statuses: Status[]
  categories: Category[]
  users: User[]
  tickets: StoredTicket[]
  comments: StoredComment[]
  history: StoredHistory[]
}

/* -------------------------------------------------------------------------- */
/*                                  Seed data                                 */
/* -------------------------------------------------------------------------- */

interface SeedTicket {
  title: string
  description: string
  categoryId: number
  priority: Priority | null
  statusId: number
  assignedTo: 'AGENT' | 'ADMIN' | null
  createdHoursAgo: number
}

const SEED_TICKETS: SeedTicket[] = [
  {
    title: 'Laptop will not power on',
    description:
      'My work laptop shows no lights and does not start, even with the charger connected. I have an important client review tomorrow morning.',
    categoryId: CATEGORY_IDS.HARDWARE,
    priority: 'HIGH',
    statusId: STATUS_IDS.OPEN,
    assignedTo: null,
    createdHoursAgo: 30,
  },
  {
    title: 'VPN disconnects every few minutes',
    description:
      'The VPN drops roughly every ten minutes when I work from home. Reconnecting works for a short while, then it drops again.',
    categoryId: CATEGORY_IDS.VPN,
    priority: 'HIGH',
    statusId: STATUS_IDS.OPEN,
    assignedTo: null,
    createdHoursAgo: 26,
  },
  {
    title: 'Outlook calendar is not syncing',
    description:
      'Events created on my phone are not appearing in Outlook on the desktop. The last sync appears to be from two days ago.',
    categoryId: CATEGORY_IDS.EMAIL,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.OPEN,
    assignedTo: null,
    createdHoursAgo: 8,
  },
  {
    title: 'Request a second monitor for design work',
    description:
      'I mostly work with wide design files and would like a second 27-inch monitor to speed up reviews.',
    categoryId: CATEGORY_IDS.NEW_REQUEST,
    priority: 'LOW',
    statusId: STATUS_IDS.OPEN,
    assignedTo: null,
    createdHoursAgo: 20,
  },
  {
    title: 'Printer on the third floor keeps jamming',
    description:
      'Paper jams every few pages on the shared printer near the kitchen. The display shows a paper jam message even after clearing it.',
    categoryId: CATEGORY_IDS.PRINTER,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.OPEN,
    assignedTo: 'AGENT',
    createdHoursAgo: 22,
  },
  {
    title: 'Wi-Fi drops in meeting room 2',
    description:
      'The connection drops during video calls in meeting room 2. Other rooms seem fine, so it may be the access point.',
    categoryId: CATEGORY_IDS.NETWORK,
    priority: 'HIGH',
    statusId: STATUS_IDS.IN_PROGRESS,
    assignedTo: 'AGENT',
    createdHoursAgo: 40,
  },
  {
    title: 'Excel crashes when opening a shared file',
    description:
      'The quarterly forecast file crashes Excel on open. Other spreadsheets work, and the file opens fine for my colleague.',
    categoryId: CATEGORY_IDS.SOFTWARE,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.IN_PROGRESS,
    assignedTo: 'ADMIN',
    createdHoursAgo: 18,
  },
  {
    title: 'Need admin rights for the design tool',
    description:
      'The design application needs to install an update, but it asks for administrator credentials.',
    categoryId: CATEGORY_IDS.ACCOUNT,
    priority: 'LOW',
    statusId: STATUS_IDS.IN_PROGRESS,
    assignedTo: 'AGENT',
    createdHoursAgo: 15,
  },
  {
    title: 'Teams audio is not working on calls',
    description:
      'I can hear others but nobody can hear me. The microphone works in other applications.',
    categoryId: CATEGORY_IDS.EMAIL,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.IN_PROGRESS,
    assignedTo: 'AGENT',
    createdHoursAgo: 12,
  },
  {
    title: 'Cannot connect to the office VPN from home',
    description:
      'The client shows "authentication failed" after the first step. It worked yesterday from the same network.',
    categoryId: CATEGORY_IDS.VPN,
    priority: 'HIGH',
    statusId: STATUS_IDS.IN_PROGRESS,
    assignedTo: 'AGENT',
    createdHoursAgo: 34,
  },
  {
    title: 'Replace failing keyboard',
    description:
      'Several keys on my keyboard stick or do not register. I have swapped it with a spare for now.',
    categoryId: CATEGORY_IDS.HARDWARE,
    priority: 'LOW',
    statusId: STATUS_IDS.RESOLVED,
    assignedTo: 'AGENT',
    createdHoursAgo: 72,
  },
  {
    title: 'Shared drive access denied',
    description:
      'I cannot open the finance shared drive. The folder appears, but opening it returns an access denied message.',
    categoryId: CATEGORY_IDS.ACCOUNT,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.RESOLVED,
    assignedTo: 'ADMIN',
    createdHoursAgo: 96,
  },
  {
    title: 'Slow internet on the fourth floor',
    description:
      'Pages take a long time to load and calls drop on the fourth floor. The ground floor is fine.',
    categoryId: CATEGORY_IDS.NETWORK,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.RESOLVED,
    assignedTo: 'AGENT',
    createdHoursAgo: 120,
  },
  {
    title: 'Request a licence renewal for the PDF editor',
    description:
      'My PDF editor licence expired this morning and I need it for the weekly report pack.',
    categoryId: CATEGORY_IDS.SOFTWARE,
    priority: 'LOW',
    statusId: STATUS_IDS.RESOLVED,
    assignedTo: 'AGENT',
    createdHoursAgo: 100,
  },
  {
    title: 'Set up a laptop for a new starter',
    description:
      'A new designer starts on Monday and needs a laptop with the standard design software installed.',
    categoryId: CATEGORY_IDS.NEW_REQUEST,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.CLOSED,
    assignedTo: 'AGENT',
    createdHoursAgo: 200,
  },
  {
    title: 'Badge printer is not printing',
    description:
      'The printer used for visitor badges prints blank cards. It happens with every badge we try.',
    categoryId: CATEGORY_IDS.PRINTER,
    priority: 'LOW',
    statusId: STATUS_IDS.CLOSED,
    assignedTo: 'AGENT',
    createdHoursAgo: 180,
  },
  {
    title: 'Report a suspicious phishing email',
    description:
      'I received an email asking me to confirm my password. I did not click anything. Forwarding it for review.',
    categoryId: CATEGORY_IDS.SECURITY,
    priority: 'HIGH',
    statusId: STATUS_IDS.CLOSED,
    assignedTo: 'ADMIN',
    createdHoursAgo: 240,
  },
  {
    title: 'Second monitor flickers after waking up',
    description:
      'The monitor flickers for a minute or two after the laptop wakes from sleep, then settles.',
    categoryId: CATEGORY_IDS.HARDWARE,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.OPEN,
    assignedTo: null,
    createdHoursAgo: 5,
  },
  {
    title: 'Calendar invites are not arriving',
    description:
      'Invites sent from outside the company never arrive in my inbox. Internal invites work fine.',
    categoryId: CATEGORY_IDS.EMAIL,
    priority: 'LOW',
    statusId: STATUS_IDS.OPEN,
    assignedTo: null,
    createdHoursAgo: 3,
  },
  {
    title: 'New starter access request',
    description:
      'The new project coordinator needs access to the intranet, the shared drive, and the payroll system.',
    categoryId: CATEGORY_IDS.NEW_REQUEST,
    priority: 'MEDIUM',
    statusId: STATUS_IDS.OPEN,
    assignedTo: null,
    createdHoursAgo: 1,
  },
]

const SEED_COMMENTS: Array<{
  index: number
  author: 'EMPLOYEE' | 'AGENT'
  message: string
  afterHours: number
}> = [
  {
    index: 0,
    author: 'EMPLOYEE',
    message:
      'Tried a different charger and a different outlet, still no lights. I can drop it at the service desk if that helps.',
    afterHours: 1,
  },
  {
    index: 0,
    author: 'AGENT',
    message:
      'Thanks for checking. Please bring it in and we will test the power adapter and motherboard.',
    afterHours: 2,
  },
  {
    index: 5,
    author: 'AGENT',
    message:
      'I have ordered a replacement access point for meeting room 2. It should arrive tomorrow.',
    afterHours: 3,
  },
  {
    index: 10,
    author: 'EMPLOYEE',
    message: 'The replacement keyboard works perfectly, thank you.',
    afterHours: 3,
  },
  {
    index: 11,
    author: 'AGENT',
    message:
      'Access was missing from the finance group. It has been restored and tested.',
    afterHours: 4,
  },
]

/* -------------------------------------------------------------------------- */
/*                              Local storage                                 */
/* -------------------------------------------------------------------------- */

function readJson<T>(key: string): T | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null

  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

function isoHoursAgo(hours: number): string {
  return new Date(Date.now() - hours * HOUR).toISOString()
}

function findUser(users: StoredUser[], email: string, role: Role): StoredUser {
  return (
    users.find((user) => user.email === email) ??
    users.find((user) => user.role === role) ??
    users[0]
  )
}

function buildSeed(): MockData {
  const allUsers = readUsers()
  const employee = findUser(allUsers, 'employee@helpdesk.local', 'EMPLOYEE')
  const agent = findUser(allUsers, 'agent@helpdesk.local', 'AGENT')
  const admin = findUser(allUsers, 'admin@helpdesk.local', 'ADMIN')

  const assigneeFor = (value: SeedTicket['assignedTo']) =>
    value === 'AGENT' ? agent.id : value === 'ADMIN' ? admin.id : null

  const tickets: StoredTicket[] = SEED_TICKETS.map((ticket, index) => {
    const createdAt = isoHoursAgo(ticket.createdHoursAgo)
    const updatedAt =
      ticket.statusId === STATUS_IDS.OPEN && !ticket.assignedTo
        ? createdAt
        : isoHoursAgo(Math.max(0.5, ticket.createdHoursAgo * 0.5))

    return {
      id: 1001 + index,
      title: ticket.title,
      description: ticket.description,
      categoryId: ticket.categoryId,
      priority: ticket.priority,
      statusId: ticket.statusId,
      createdById: employee.id,
      assignedToId: assigneeFor(ticket.assignedTo),
      createdAt,
      updatedAt,
    }
  })

  const comments: StoredComment[] = SEED_COMMENTS.map((comment, index) => {
    const ticket = tickets[comment.index]
    const author = comment.author === 'EMPLOYEE' ? employee : agent

    return {
      id: index + 1,
      ticketId: ticket.id,
      authorId: author.id,
      message: comment.message,
      createdAt: new Date(
        new Date(ticket.createdAt).getTime() + comment.afterHours * HOUR,
      ).toISOString(),
    }
  })

  const history: StoredHistory[] = []
  let historyId = 1

  for (const ticket of tickets) {
    if (ticket.statusId === STATUS_IDS.OPEN) continue

    const start = new Date(ticket.createdAt).getTime()
    const end = new Date(ticket.updatedAt).getTime()
    const step = (offset: number) =>
      new Date(start + (end - start) * offset).toISOString()

    history.push({
      id: historyId++,
      ticketId: ticket.id,
      fromStatusId: STATUS_IDS.OPEN,
      toStatusId: STATUS_IDS.IN_PROGRESS,
      changedBy: agent.id,
      changedAt: step(0.25),
    })

    if (ticket.statusId === STATUS_IDS.IN_PROGRESS) continue

    history.push({
      id: historyId++,
      ticketId: ticket.id,
      fromStatusId: STATUS_IDS.IN_PROGRESS,
      toStatusId: STATUS_IDS.RESOLVED,
      changedBy: agent.id,
      changedAt: step(0.6),
    })

    if (ticket.statusId === STATUS_IDS.RESOLVED) continue

    history.push({
      id: historyId++,
      ticketId: ticket.id,
      fromStatusId: STATUS_IDS.RESOLVED,
      toStatusId: STATUS_IDS.CLOSED,
      changedBy: admin.id,
      changedAt: step(0.9),
    })
  }

  return {
    statuses: SEED_STATUSES,
    categories: SEED_CATEGORIES,
    users: allUsers,
    tickets,
    comments,
    history,
  }
}

function ensureSeeded(): void {
  if (localStorage.getItem(VERSION_KEY) === DATA_VERSION) return

  // The stored shape changed with the backend-aligned types, so start from a
  // fresh mock user store as well as fresh ticket data.
  resetUsers()
  const data = buildSeed()
  writeJson(STATUSES_KEY, data.statuses)
  writeJson(CATEGORIES_KEY, data.categories)
  writeJson(TICKETS_KEY, data.tickets)
  writeJson(COMMENTS_KEY, data.comments)
  writeJson(HISTORY_KEY, data.history)
  localStorage.setItem(VERSION_KEY, DATA_VERSION)
}

/* -------------------------------------------------------------------------- */
/*                                  Access                                    */
/* -------------------------------------------------------------------------- */

export function loadData(): MockData {
  ensureSeeded()

  return {
    statuses: readJson<Status[]>(STATUSES_KEY) ?? SEED_STATUSES,
    categories: readJson<Category[]>(CATEGORIES_KEY) ?? SEED_CATEGORIES,
    users: readUsers(),
    tickets: readJson<StoredTicket[]>(TICKETS_KEY) ?? [],
    comments: readJson<StoredComment[]>(COMMENTS_KEY) ?? [],
    history: readJson<StoredHistory[]>(HISTORY_KEY) ?? [],
  }
}

export function saveTickets(tickets: StoredTicket[]): void {
  writeJson(TICKETS_KEY, tickets)
}

export function saveComments(comments: StoredComment[]): void {
  writeJson(COMMENTS_KEY, comments)
}

export function saveHistory(history: StoredHistory[]): void {
  writeJson(HISTORY_KEY, history)
}

export function saveStatuses(statuses: Status[]): void {
  writeJson(STATUSES_KEY, statuses)
}

export function saveCategories(categories: Category[]): void {
  writeJson(CATEGORIES_KEY, categories)
}

export function readSettings(): HelpdeskSettings {
  const stored = readJson<Partial<HelpdeskSettings>>(SETTINGS_KEY)
  const hours = stored?.overdueHours

  return {
    overdueHours:
      typeof hours === 'number' && hours > 0 ? hours : DEFAULT_OVERDUE_HOURS,
  }
}

export function writeSettings(settings: HelpdeskSettings): HelpdeskSettings {
  const next: HelpdeskSettings = {
    overdueHours:
      Number.isFinite(settings.overdueHours) && settings.overdueHours > 0
        ? Math.round(settings.overdueHours)
        : DEFAULT_OVERDUE_HOURS,
  }

  writeJson(SETTINGS_KEY, next)
  return next
}

export function currentUser(): User {
  const session = readSession()

  if (!session) {
    throw new ApiError('Your session has expired. Please sign in again.', 401)
  }

  return session.user
}

export function requireRole(user: User, roles: Role[]): void {
  if (!roles.includes(user.role)) {
    throw new ApiError('You do not have permission to do that.', 403)
  }
}

/* -------------------------------------------------------------------------- */
/*                                 Read model                                 */
/* -------------------------------------------------------------------------- */

export function isOverdue(ticket: StoredTicket): boolean {
  if (ticket.assignedToId !== null || ticket.statusId !== OPEN_STATUS_ID) {
    return false
  }

  const age = Date.now() - new Date(ticket.createdAt).getTime()
  return age > readSettings().overdueHours * HOUR
}

export function enrichTicket(ticket: StoredTicket, data: MockData): Ticket {
  const status = data.statuses.find((item) => item.id === ticket.statusId)
  const category = data.categories.find(
    (item) => item.id === ticket.categoryId,
  )
  const creator = data.users.find((user) => user.id === ticket.createdById)
  const assignee =
    ticket.assignedToId !== null
      ? data.users.find((user) => user.id === ticket.assignedToId)
      : null

  return {
    id: ticket.id,
    title: ticket.title,
    description: ticket.description,
    categoryId: ticket.categoryId,
    categoryName: category?.name ?? 'Uncategorised',
    priority: ticket.priority,
    statusId: ticket.statusId,
    statusName: status?.name ?? 'Unknown',
    createdById: ticket.createdById,
    createdByName: creator?.name ?? 'Unknown user',
    assignedToId: ticket.assignedToId,
    assignedToName: assignee?.name ?? null,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  }
}

export function listTickets(
  user: User,
  filters: TicketFilters = {},
): Ticket[] {
  const data = loadData()
  const search = filters.search?.trim().toLowerCase()

  return data.tickets
    .filter(
      (ticket) => user.role !== 'EMPLOYEE' || ticket.createdById === user.id,
    )
    .filter((ticket) => !filters.statusId || ticket.statusId === filters.statusId)
    .filter((ticket) => !filters.priority || ticket.priority === filters.priority)
    .filter(
      (ticket) =>
        !filters.categoryId || ticket.categoryId === filters.categoryId,
    )
    .filter(
      (ticket) =>
        !filters.assigneeId || ticket.assignedToId === filters.assigneeId,
    )
    .filter((ticket) => !search || ticket.title.toLowerCase().includes(search))
    .map((ticket) => enrichTicket(ticket, data))
    .sort(
      (left, right) =>
        new Date(right.updatedAt).getTime() -
        new Date(left.updatedAt).getTime(),
    )
}

function statusName(data: MockData, statusId: number | null): string | null {
  if (statusId === null) return null
  return data.statuses.find((status) => status.id === statusId)?.name ?? null
}

function authorName(data: MockData, authorId: number): string {
  return (
    data.users.find((candidate) => candidate.id === authorId)?.name ??
    'Unknown user'
  )
}

export function getTicketDetail(
  ticketId: number,
  user: User,
): { ticket: Ticket; comments: TicketComment[]; history: TicketHistory[] } {
  const data = loadData()
  const stored = data.tickets.find((ticket) => ticket.id === ticketId)

  if (!stored) {
    throw new ApiError('That ticket could not be found.', 404)
  }

  if (user.role === 'EMPLOYEE' && stored.createdById !== user.id) {
    throw new ApiError('That ticket could not be found.', 404)
  }

  const ticket = enrichTicket(stored, data)

  const comments: TicketComment[] = data.comments
    .filter((comment) => comment.ticketId === ticketId)
    .map((comment) => ({
      id: comment.id,
      authorName: authorName(data, comment.authorId),
      authorRole:
        data.users.find((candidate) => candidate.id === comment.authorId)
          ?.role ?? 'EMPLOYEE',
      message: comment.message,
      createdAt: comment.createdAt,
    }))
    .sort(
      (left, right) =>
        new Date(left.createdAt).getTime() -
        new Date(right.createdAt).getTime(),
    )

  const history: TicketHistory[] = data.history
    .filter((entry) => entry.ticketId === ticketId)
    .map((entry) => ({
      id: entry.id,
      fromStatus: statusName(data, entry.fromStatusId),
      toStatus: statusName(data, entry.toStatusId) ?? 'Unknown',
      changedBy: authorName(data, entry.changedBy),
      changedAt: entry.changedAt,
    }))
    .sort(
      (left, right) =>
        new Date(left.changedAt).getTime() - new Date(right.changedAt).getTime(),
    )

  return { ticket, comments, history }
}

export function getTicketDetailResponse(
  ticketId: number,
  user: User,
): TicketDetail {
  const { ticket, comments, history } = getTicketDetail(ticketId, user)
  return { ...ticket, comments, history }
}

export function getStatuses(): Status[] {
  return loadData().statuses
}

export function getCategories(): Category[] {
  return loadData().categories
}

/* -------------------------------------------------------------------------- */
/*                                 Mutations                                  */
/* -------------------------------------------------------------------------- */

function nextId(items: Array<{ id: number }>, floor = 0): number {
  return items.reduce((max, item) => Math.max(max, item.id), floor) + 1
}

export function nextTicketId(tickets: StoredTicket[]): number {
  return nextId(tickets, 1000)
}

export function createTicketRecord(
  input: { title: string; description: string; categoryId: number },
  user: User,
): Ticket {
  const data = loadData()
  const category = data.categories.find(
    (item) => item.id === input.categoryId && item.active,
  )

  if (!category) {
    throw new ApiError('Please pick an active category.', 400, {
      categoryId: 'Please pick a category.',
    })
  }

  const now = new Date().toISOString()
  const stored: StoredTicket = {
    id: nextTicketId(data.tickets),
    title: input.title.trim(),
    description: input.description.trim(),
    categoryId: category.id,
    priority: null,
    statusId: OPEN_STATUS_ID,
    createdById: user.id,
    assignedToId: null,
    createdAt: now,
    updatedAt: now,
  }

  const nextData: MockData = {
    ...data,
    tickets: [stored, ...data.tickets],
  }

  saveTickets(nextData.tickets)

  return enrichTicket(stored, nextData)
}

export function changeStatusRecord(
  ticketId: number,
  statusId: number,
  user: User,
): Ticket {
  const data = loadData()
  const stored = data.tickets.find((ticket) => ticket.id === ticketId)

  if (!stored) throw new ApiError('That ticket could not be found.', 404)

  const status = data.statuses.find(
    (item) => item.id === statusId && item.active,
  )

  if (!status) {
    throw new ApiError('That status is not available.', 400, {
      statusId: 'Pick an available status.',
    })
  }

  if (stored.statusId === statusId) {
    return enrichTicket(stored, data)
  }

  const now = new Date().toISOString()
  const updated: StoredTicket = {
    ...stored,
    statusId,
    updatedAt: now,
  }
  const tickets = data.tickets.map((ticket) =>
    ticket.id === ticketId ? updated : ticket,
  )
  const history: StoredHistory[] = [
    ...data.history,
    {
      id: nextId(data.history),
      ticketId,
      fromStatusId: stored.statusId,
      toStatusId: statusId,
      changedBy: user.id,
      changedAt: now,
    },
  ]

  saveTickets(tickets)
  saveHistory(history)

  return enrichTicket(updated, { ...data, tickets, history })
}

export function assignTicketRecord(
  ticketId: number,
  assigneeId: number,
): Ticket {
  const data = loadData()
  const stored = data.tickets.find((ticket) => ticket.id === ticketId)

  if (!stored) throw new ApiError('That ticket could not be found.', 404)

  const assignee = data.users.find(
    (candidate) => candidate.id === assigneeId && candidate.active !== false,
  )

  if (!assignee || assignee.role === 'EMPLOYEE') {
    throw new ApiError('Pick an active agent or admin.', 400)
  }

  const updated: StoredTicket = {
    ...stored,
    assignedToId: assigneeId,
    updatedAt: new Date().toISOString(),
  }
  const tickets = data.tickets.map((ticket) =>
    ticket.id === ticketId ? updated : ticket,
  )

  saveTickets(tickets)

  return enrichTicket(updated, { ...data, tickets })
}

export function changePriorityRecord(
  ticketId: number,
  priority: Priority,
): Ticket {
  const data = loadData()
  const stored = data.tickets.find((ticket) => ticket.id === ticketId)

  if (!stored) throw new ApiError('That ticket could not be found.', 404)

  const updated: StoredTicket = {
    ...stored,
    priority,
    updatedAt: new Date().toISOString(),
  }
  const tickets = data.tickets.map((ticket) =>
    ticket.id === ticketId ? updated : ticket,
  )

  saveTickets(tickets)

  return enrichTicket(updated, { ...data, tickets })
}

export function addCommentRecord(
  ticketId: number,
  message: string,
  user: User,
): TicketDetail {
  const data = loadData()
  const stored = data.tickets.find((ticket) => ticket.id === ticketId)

  if (!stored) throw new ApiError('That ticket could not be found.', 404)

  const trimmed = message.trim()

  if (!trimmed) {
    throw new ApiError('Write a comment before sending.', 400, {
      message: 'Write a comment before sending.',
    })
  }

  const now = new Date().toISOString()
  const comment: StoredComment = {
    id: nextId(data.comments),
    ticketId,
    authorId: user.id,
    message: trimmed,
    createdAt: now,
  }

  const tickets = data.tickets.map((ticket) =>
    ticket.id === ticketId ? { ...ticket, updatedAt: now } : ticket,
  )

  saveComments([...data.comments, comment])
  saveTickets(tickets)

  return getTicketDetailResponse(ticketId, user)
}

/* -------------------------------------------------------------------------- */
/*                              Admin mutations                               */
/* -------------------------------------------------------------------------- */

export function createStatusRecord(name: string): Status {
  const statuses = loadData().statuses
  const trimmed = name.trim()

  if (!trimmed) {
    throw new ApiError('Give the status a name.', 400, {
      name: 'Give the status a name.',
    })
  }

  if (
    statuses.some(
      (item) => item.name.toLowerCase() === trimmed.toLowerCase(),
    )
  ) {
    throw new ApiError('That status already exists.', 409, {
      name: 'That status already exists.',
    })
  }

  const status: Status = { id: nextId(statuses), name: trimmed, active: true }
  saveStatuses([...statuses, status])
  return status
}

export function setStatusActiveRecord(id: number, active: boolean): Status {
  const statuses = loadData().statuses
  const status = statuses.find((item) => item.id === id)

  if (!status) throw new ApiError('That status could not be found.', 404)

  const updated: Status = { ...status, active }
  saveStatuses(statuses.map((item) => (item.id === id ? updated : item)))
  return updated
}

export function createCategoryRecord(name: string): Category {
  const categories = loadData().categories
  const trimmed = name.trim()

  if (!trimmed) {
    throw new ApiError('Give the category a name.', 400, {
      name: 'Give the category a name.',
    })
  }

  if (
    categories.some(
      (item) => item.name.toLowerCase() === trimmed.toLowerCase(),
    )
  ) {
    throw new ApiError('That category already exists.', 409, {
      name: 'That category already exists.',
    })
  }

  const category: Category = {
    id: nextId(categories),
    name: trimmed,
    active: true,
  }
  saveCategories([...categories, category])
  return category
}

export function setCategoryActiveRecord(
  id: number,
  active: boolean,
): Category {
  const categories = loadData().categories
  const category = categories.find((item) => item.id === id)

  if (!category) throw new ApiError('That category could not be found.', 404)

  const updated: Category = { ...category, active }
  saveCategories(categories.map((item) => (item.id === id ? updated : item)))
  return updated
}
