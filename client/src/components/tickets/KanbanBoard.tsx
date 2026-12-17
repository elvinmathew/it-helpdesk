import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from '@hello-pangea/dnd'
import {
  ChartNoAxesColumnIncreasing,
  LoaderCircle,
  UserCheck,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Priority, Status, Ticket, User } from '../../api/types'
import {
  initials,
  isOverdue,
  PRIORITIES,
  priorityTone,
  PRIORITY_LABELS,
  statusDot,
} from '../../lib/ticket-meta'
import { cn } from '@/lib/utils'
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { OverdueBadge } from './TicketBadges'
import { useAuth } from '@/auth/context'

interface KanbanBoardProps {
  assignableAgents?: Array<{ value: number; label: string }>
  tickets: Ticket[]
  statuses: Status[]
  onMove: (ticketId: number, statusId: number) => void
  onPriorityChange?: (ticket: Ticket, priority: Priority) => void
  onAssign?: (ticket: Ticket, assigneeId: number) => void
  currentUserId?: number
  pendingTicketId?: number | null
}

function AssignToAgent({
  assignableAgents,
  ticket,
  onAssign,
}: {
  assignableAgents?: Array<{ value: number; label: string }>
  ticket: Ticket
  onAssign: ((ticket: Ticket, assigneeId: number) => void) | undefined
}) {
  console.log(assignableAgents)

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          onMouseDown={(event) =>
            event.stopPropagation()
          }
          onClick={(event) => {
            event.stopPropagation()
          }}
          className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500"
        >
          <UserCheck
            className="size-3"
            aria-hidden="true"
          />

          Assign to agent

        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-36 p-1"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="px-2 py-1 text-[11px] font-medium text-slate-500">
          Assign to agent
        </p>
        {assignableAgents?.map((agent) => (
          <PopoverClose key={agent.value} asChild>
            <button
              type="button"
              onClick={() => onAssign?.(ticket, agent.value)}
            
              className={cn(
                'flex w-full items-center justify-between px-2 py-1.5 text-left text-xs transition-colors hover:bg-slate-200 disabled:pointer-events-none disabled:opacity-50',
                ticket.assignedToId === agent.value && 'font-semibold',
              )}>

              {agent.label}
              {ticket.assignedToId === agent.value ? (
                <span className="text-[10px] text-slate-400">Current</span>
              ) : null}
            </button>
          </PopoverClose>
        ))}
      </PopoverContent>
    </Popover>
  )

}


function PriorityPicker({
  ticket,
  currentUserId,
  onChange,
}: {
  currentUserId: number,
  ticket: Ticket
  onChange: (ticket: Ticket, priority: Priority) => void
}) {

  const label = ticket.priority
    ? PRIORITY_LABELS[ticket.priority]
    : 'No priority'

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(event) => event.stopPropagation()}
          disabled={ticket.assignedToId !== currentUserId}
          className={cn(
            'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500',
            ticket.priority
              ? priorityTone(ticket.priority)
              : 'border-slate-200 bg-white text-slate-500',
          )}
          aria-label={`Change priority for ticket #${ticket.id}`}
          title="Change priority"
        >
          {label}
          <ChartNoAxesColumnIncreasing
            className="size-3"
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-36 p-1"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="px-2 py-1 text-[11px] font-medium text-slate-500">
          Set priority
        </p>
        {PRIORITIES.map((priority) => (
          <PopoverClose key={priority} asChild>
            <button
              type="button"
              disabled={ticket.priority === priority}
              onClick={() => onChange(ticket, priority)}
              className={cn(
                'flex w-full items-center justify-between px-2 py-1.5 text-left text-xs transition-colors hover:bg-slate-200 disabled:pointer-events-none disabled:opacity-50',
                ticket.priority === priority && 'font-semibold',
              )}
            >
              {PRIORITY_LABELS[priority]}
              {ticket.priority === priority ? (
                <span className="text-[10px] text-slate-400">Current</span>
              ) : null}
            </button>
          </PopoverClose>
        ))}
      </PopoverContent>
    </Popover>
  )
}

export function KanbanBoard({
  assignableAgents,
  tickets,
  statuses,
  onMove,
  onPriorityChange,
  onAssign,
  currentUserId,
  pendingTicketId,
}: KanbanBoardProps) {
  console.log('KANBAN got:', assignableAgents)
  const navigate = useNavigate()
  const columns = statuses.filter((status) => status.active)
  const user = useAuth()
  const handleDragEnd = (result: DropResult) => {
    const { draggableId, source, destination } = result

    if (!destination || destination.droppableId === source.droppableId) {
      return
    }

    onMove(Number(draggableId), Number(destination.droppableId))
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex items-start gap-4 overflow-x-auto pb-3">
        {columns.map((status) => {
          const items = tickets.filter(
            (ticket) => ticket.statusId === status.id,
          )

          return (
            <section key={status.id} className="w-72 shrink-0">
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span
                    className={cn('size-2 rounded-full', statusDot(status.name))}
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-semibold text-slate-700">
                    {status.name}
                  </h2>
                </div>
                <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {items.length}
                </span>
              </div>

              <Droppable droppableId={String(status.id)}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      'min-h-40 rounded-lg border border-slate-200 bg-slate-100/70 p-2 transition-colors',
                      snapshot.isDraggingOver &&
                      'border-brand-300 bg-brand-50/70',
                    )}
                  >
                    <div className="space-y-2">
                      {items.map((ticket, index) => (
                        <Draggable
                          key={ticket.id}
                          draggableId={String(ticket.id)}
                          index={index}
                        >
                          {(dragProvided, dragSnapshot) => (
                            <article
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                              onClick={() =>
                                navigate(`/tickets/${ticket.id}`)
                              }
                              className={cn(
                                'cursor-pointer rounded-md border border-slate-200 bg-white p-3 shadow-xs transition-colors hover:border-slate-300',
                                dragSnapshot.isDragging &&
                                'border-brand-300 shadow-md ring-2 ring-brand-100',
                                pendingTicketId === ticket.id && 'opacity-60',
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[11px] text-slate-500">
                                  #{ticket.id}
                                </span>
                                {pendingTicketId === ticket.id ? (
                                  <LoaderCircle
                                    className="size-3.5 animate-spin text-brand-600"
                                    aria-label="Updating status"
                                  />
                                ) : isOverdue(ticket) ? (
                                  <OverdueBadge />
                                ) : null}
                              </div>

                              <h3 className="mt-1.5 line-clamp-2 text-sm font-medium text-slate-900">
                                {ticket.title}
                              </h3>

                              <p className="mt-1 truncate text-xs text-slate-500">
                                {ticket.categoryName}
                              </p>

                              <div className="mt-3 flex items-center justify-between gap-2">
                                {onPriorityChange ? (
                                  <PriorityPicker
                                  currentUserId={currentUserId}
                                    ticket={ticket}
                                    onChange={onPriorityChange}
                                  />
                                ) : ticket.priority ? (
                                  <span
                                    className={cn(
                                      'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                                      priorityTone(ticket.priority),
                                    )}
                                  >
                                    {PRIORITY_LABELS[ticket.priority]}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400">
                                    No priority
                                  </span>
                                )}

                                {ticket.assignedToId !== null ? (
                                  <span
                                    className="flex size-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600"
                                    title={ticket.assignedToName ?? ''}
                                  >
                                    {initials(ticket.assignedToName ?? '')}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400">
                                    Unassigned
                                  </span>
                                )}
                              </div>

                              {onAssign &&
                                currentUserId !== undefined &&
                                ticket.assignedToId !== currentUserId && user.user?.role === 'AGENT' && ticket.assignedToId === undefined ? (
                                <button
                                  type="button"
                                  onMouseDown={(event) =>
                                    event.stopPropagation()
                                  }
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    onAssign(ticket, currentUserId)
                                  }}
                                  className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500"
                                >
                                  <UserCheck
                                    className="size-3"
                                    aria-hidden="true"
                                  />

                                  Assign to me

                                </button>
                              ) : currentUserId !== undefined && user.user?.role === 'ADMIN' ? (
                                <AssignToAgent
                                  assignableAgents={assignableAgents}
                                  ticket={ticket}
                                  onAssign={onAssign}
                                />
                              ) : null}
                            </article>
                          )}
                        </Draggable>
                      ))}
                    </div>

                    {provided.placeholder}

                    {items.length === 0 && !snapshot.isDraggingOver ? (
                      <p className="px-2 py-6 text-center text-xs text-slate-400">
                        Nothing here
                      </p>
                    ) : null}
                  </div>
                )}
              </Droppable>
            </section>
          )
        })}
      </div>
    </DragDropContext>
  )
}
