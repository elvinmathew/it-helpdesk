import { Clock3, Inbox } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { adminApi } from '../api/admin'
import { catalogApi } from '../api/catalog'
import { ticketsApi } from '../api/tickets'
import type {
  Priority,
  Ticket,
  TicketFilters as Filters,
} from '../api/types'
import { useAuth } from '../auth/context'
import { AppShell } from '../components/layout/AppShell'
import { StatCard } from '../components/dashboard/StatCard'
import { KanbanBoard } from '../components/tickets/KanbanBoard'
import { TicketEmptyState } from '../components/tickets/TicketEmptyState'
import { TicketFilters } from '../components/tickets/TicketFilters'
import { TicketTable } from '../components/tickets/TicketTable'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FeedbackAlert } from '../components/ui/FeedbackAlert'
import { buildAgentDashboard } from '../lib/dashboard-stats'
import { errorMessage } from '../lib/errors'
import { filterTickets } from '../lib/ticket-filters'
import { PRIORITY_LABELS } from '../lib/ticket-meta'
import { useAsyncData } from '../lib/use-async-data'

type View = 'kanban' | 'table'

function readFilters(params: URLSearchParams): Filters {
  const statusId = Number(params.get('status'))
  const categoryId = Number(params.get('category'))
  const assigneeId = Number(params.get('assignee'))
  const rawPriority = params.get('priority')

  return {
    statusId: Number.isInteger(statusId) && statusId > 0 ? statusId : undefined,
    priority:
      rawPriority === 'LOW' ||
      rawPriority === 'MEDIUM' ||
      rawPriority === 'HIGH'
        ? rawPriority
        : undefined,
    categoryId:
      Number.isInteger(categoryId) && categoryId > 0 ? categoryId : undefined,
    assigneeId:
      Number.isInteger(assigneeId) && assigneeId > 0 ? assigneeId : undefined,
    search: params.get('q') ?? undefined,
  }
}

function writeFilters(filters: Filters): URLSearchParams {
  const params = new URLSearchParams()

  if (filters.statusId !== undefined) {
    params.set('status', String(filters.statusId))
  }
  if (filters.priority) params.set('priority', filters.priority)
  if (filters.categoryId !== undefined) {
    params.set('category', String(filters.categoryId))
  }
  if (filters.assigneeId !== undefined) {
    params.set('assignee', String(filters.assigneeId))
  }
  if (filters.search) params.set('q', filters.search)

  return params
}

export function AgentDashboard() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setView] = useState<View>('kanban')
  const [pendingTicketId, setPendingTicketId] = useState<number | null>(null)
  const filters = readFilters(searchParams)

  const isAdmin = user?.role === 'ADMIN'
  const catalog = useAsyncData(
    () =>
      Promise.all([catalogApi.statuses(), catalogApi.categories()]).then(
        ([statuses, categories]) => ({ statuses, categories }),
      ),
    'agent-catalog',
  )
  const adminUsers = useAsyncData(
    () => (isAdmin ? adminApi.users() : Promise.resolve([])),
    `agent-assignees-${isAdmin ? 'admin' : 'agent'}`,
  )
  const tickets = useAsyncData(() => ticketsApi.list(), 'agent-tickets')

  const allTickets = tickets.data ?? []
  const dashboard = buildAgentDashboard(allTickets)
  const visibleTickets = filterTickets(allTickets, filters)
  const statsLoading = tickets.loading && !tickets.data

  const statuses = catalog.data?.statuses ?? []
  const categories = catalog.data?.categories ?? []
  const users = adminUsers.data ?? []
  const hasFilters = Boolean(
    filters.statusId !== undefined ||
      filters.priority ||
      filters.categoryId !== undefined ||
      filters.assigneeId !== undefined ||
      filters.search,
  )

  const applyFilters = (next: Filters) => {
    setSearchParams(writeFilters(next), { replace: true })
  }

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action()
      toast.success(message)
      tickets.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const handleMove = async (ticketId: number, statusId: number) => {
    const status = statuses.find((item) => item.id === statusId)
    if (!status) return

    setPendingTicketId(ticketId)

    try {
      await ticketsApi.setStatus(ticketId, statusId)
      toast.success(`Moved to ${status.name}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPendingTicketId(null)
      tickets.reload()
    }
  }

  const handleStatusChange = (ticket: Ticket, statusId: number) => {
    const status = statuses.find((item) => item.id === statusId)
    void run(
      () => ticketsApi.setStatus(ticket.id, statusId),
      `Moved to ${status?.name ?? 'the new status'}`,
    )
  }

  const handleAssign = (ticket: Ticket, assigneeId: number) => {
    const message =
      assigneeId === user?.id ? 'Ticket assigned to you' : 'Ticket reassigned'

    void run(() => ticketsApi.assign(ticket.id, assigneeId), message)
  }

  const handlePriority = (ticket: Ticket, priority: Priority) => {
    void run(
      () => ticketsApi.setPriority(ticket.id, priority),
      `Priority set to ${PRIORITY_LABELS[priority]}`,
    )
  }

  const assigneeOptions =
    user?.role === 'ADMIN'
      ? users
          .filter(
            (candidate) =>
              candidate.role === 'AGENT' || candidate.role === 'ADMIN',
          )
          .map((candidate) => ({
            value: candidate.id,
            label:
              candidate.id === user.id
                ? `${candidate.name} (you)`
                : candidate.name,
          }))
      : user?.role === 'AGENT'
        ? [{ value: user.id, label: 'Assigned to me' }]
        : []

        return (
    <AppShell>
      <div>
        <p className="text-sm font-medium text-brand-700">
          {user?.role === 'ADMIN' ? 'Admin workspace' : 'Agent workspace'}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
          Ticket queue
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Work the queue, pick up tickets, and keep every status up to date.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Unassigned tickets"
          value={dashboard.unassignedCount}
          hint="Open or in progress with no owner"
          icon={Inbox}
          loading={statsLoading}
        />
        <StatCard
          label="Overdue tickets"
          value={dashboard.overdueCount}
          hint="Open, unassigned, older than 24 hours"
          icon={Clock3}
          tone="red"
          loading={statsLoading}
        />
      </div>

      <div className="mt-8">
        <TicketFilters
          value={filters}
          onChange={applyFilters}
          statuses={statuses}
          categories={categories}
          assigneeOptions={assigneeOptions}
          showSearch
          showCategory
          showAssignee
        />
      </div>

      <Tabs
        value={view}
        onValueChange={(next) => setView(next as View)}
        className="mt-4"
      >
        <div className="flex items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="kanban">Kanban</TabsTrigger>
            <TabsTrigger value="table">Table</TabsTrigger>
          </TabsList>

          {!tickets.loading && tickets.data ? (
            <p className="text-xs text-slate-500">
              {visibleTickets.length}{' '}
              {visibleTickets.length === 1 ? 'ticket' : 'tickets'}
            </p>
          ) : null}
        </div>

        {tickets.error ? (
          <FeedbackAlert className="mt-4">
            <div className="flex flex-wrap items-center gap-3">
              <span>{tickets.error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={tickets.reload}
                className="border-red-200 bg-white text-red-800"
              >
                Try again
              </Button>
            </div>
          </FeedbackAlert>
        ) : tickets.loading && !tickets.data ? (
          <div className="mt-4 space-y-2">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-16 w-full" />
            ))}
          </div>
        ) : tickets.data && visibleTickets.length === 0 ? (
          <TicketEmptyState
            className="mt-4"
            title={hasFilters ? 'No matching tickets' : 'The queue is clear'}
            description={
              hasFilters
                ? 'Try a different status, priority, category, assignee, or search term.'
                : 'There are no tickets in the queue right now.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => applyFilters({})}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TabsContent value="kanban" className="mt-4">
              <KanbanBoard
                assignableAgents={assigneeOptions}
                tickets={visibleTickets}
                statuses={statuses}
                onMove={handleMove}
                onPriorityChange={handlePriority}
                onAssign={handleAssign}
                currentUserId={user?.id}
                pendingTicketId={pendingTicketId}
              />
            </TabsContent>

            <TabsContent value="table" className="mt-4">
              <TicketTable
                tickets={visibleTickets}
                perspective="agent"
                statuses={statuses}
                currentUserId={user?.id}
                onStatusChange={handleStatusChange}
                onPriorityChange={handlePriority}
                onAssign={handleAssign}
              />
            </TabsContent>
          </>
        )}
      </Tabs>
    </AppShell>
  )
}
