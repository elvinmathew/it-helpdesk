# IT Helpdesk — Client

React + TypeScript + Vite front end for the IT Helpdesk project. It covers the
authentication flow, role dashboards, ticket raising, the agent queue (kanban
and table), and the admin overview.

Authentication, tickets, the catalog, and admin users/statuses/categories talk to
the Spring Boot API. Dashboard and insight figures are computed in the browser
from `GET /tickets` (plus `GET /admin/users` for active-agent workload). The
admin automation threshold still uses an in-browser mock because the backend
exposes rules with a different shape. Set `VITE_USE_MOCK=true` to run the whole
app from the mock without a backend.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:5173.

- **With the backend (default, `VITE_USE_MOCK=false`):** start the Spring Boot
  API at `http://localhost:8080`, then run the dev server. Auth, tickets, the
  catalog, admin users/statuses/categories, and the dashboard stats built from
  them are served by Spring Boot through the Vite `/api` proxy.
- **Without the backend (`VITE_USE_MOCK=true`):** put `VITE_USE_MOCK=true` in
  `.env.local` and the mock serves everything.

## Accounts

Accounts seeded by the backend (`DataSeeder`), password `password`:

| Role     | Email                   | Password |
| -------- | ----------------------- | -------- |
| Employee | employee@helpdesk.local | password |
| Agent    | agent@helpdesk.local    | password |
| Admin    | admin@helpdesk.local    | password |

The mock (`VITE_USE_MOCK=true`) uses the same emails with password
`Password123!`; the login page shows one-click buttons for them while mock mode
is on. Signing up creates an Employee account and signs the user in (the
backend returns a JWT from `/auth/register`).

## What is implemented

- Login, signup, JWT session in `localStorage`, logout, role guards.
- Employee dashboard: open/resolved counts, my tickets with status and priority
  filters, search, raise-new-ticket form, ticket detail with comments.
- Agent dashboard: unassigned/overdue counts, filters (status, priority,
  category, assignee, title search), kanban board with drag-and-drop status
  changes, table view with quick actions (assign to me, set status, set
  priority), ticket detail with status history and comments.
- Admin dashboard: total/open/overdue/active-agent counts, status chart, and
  per-agent workload.
- Admin insights: open/resolved/overdue/unassigned counts, status and agent
  charts, plus category and priority breakdowns.
- Admin settings: manage user roles and active state, add or retire statuses and
  categories (persisted through the real `/admin/*` API), and edit the overdue
  threshold (still stored in the mock).
- Every status change is written to the ticket history and shown on the detail
  page.

## How the two API modes split

| Area                                | Source                                                |
| ----------------------------------- | ----------------------------------------------------- |
| `/auth/login`, `/auth/register`     | Spring Boot when `VITE_USE_MOCK=false`, else mock     |
| `/tickets` (list/detail/create/status/assign/comments) | Spring Boot when `VITE_USE_MOCK=false`, else mock |
| `/statuses`, `/categories`          | Spring Boot when `VITE_USE_MOCK=false`, else mock     |
| `/admin/users/*`, `/admin/statuses/*`, `/admin/categories/*` | Spring Boot when `VITE_USE_MOCK=false`, else mock |
| Dashboard and insight figures   | Derived client-side from `/tickets` (+ `/admin/users` for admin workload) |
| Admin automation threshold (`/admin/settings`) | Always mock                               |

The mock catalog uses the same IDs and order as `DataSeeder` (statuses `1–4`:
Open, In progress, Resolved, Closed; categories `1–10`: Hardware, Software,
Network, VPN / Remote Access, Email and Collaboration, Account and Access,
Printer and Scanner, Security, New Request, Other) so mock-mode tests stay in
line with a freshly seeded backend.

Consequences in mixed mode: every dashboard total is computed from the tickets
returned by the active data source (Spring Boot or mock), and filters are applied
client-side to that full list. The overdue threshold still comes from the mock,
but overdue tickets themselves are derived from ticket `createdAt`/status/assignee
(Open, unassigned, older than 24 hours). Admin user, status, category, and catalog
changes are persisted in the backend and visible to every user.

## Backend contract

Types in `src/api/types.ts` mirror the backend DTOs: numeric IDs and uppercase
enums (`EMPLOYEE`/`AGENT`/`ADMIN`, `LOW`/`MEDIUM`/`HIGH`).

### Auth

```json
POST /auth/login    -> 200 { "token": "...", "user": { "id": 1, "name": "...", "email": "...", "role": "EMPLOYEE", "active": true } }
POST /auth/register -> 201 { "token": "...", "user": { ... } }
```

### Tickets

| Method | Endpoint                   | Body / query                                                        | Response |
| ------ | -------------------------- | ------------------------------------------------------------------- | -------- |
| GET    | `/tickets`                 | `statusId`, `priority`, `categoryId`, `assigneeId`, `search`         | `Ticket[]` (summaries) |
| POST   | `/tickets`                 | `{ title, description, categoryId }`                                 | `Ticket` (201, summary) |
| GET    | `/tickets/{id}`            | –                                                                    | `TicketDetail` (`comments`, `history`) |
| PATCH  | `/tickets/{id}/status`     | `{ statusId }`                                                       | `TicketDetail` |
| PATCH  | `/tickets/{id}/assign`     | `{ agentId?, priority? }`                                            | `TicketDetail` |
| POST   | `/tickets/{id}/comments`   | `{ message }`                                                        | `TicketDetail` (201) |

`Ticket` fields: `id`, `title`, `description`, `categoryId`, `categoryName`,
`statusId`, `statusName`, `priority`, `createdById`, `createdByName`,
`assignedToId`, `assignedToName`, `createdAt`, `updatedAt`. `TicketDetail` adds
`comments[{ id, authorName, authorRole, message, createdAt }]` and
`history[{ id, fromStatus, toStatus, changedBy, changedAt }]`.

Because the backend has no priority endpoint, `ticketsApi.setPriority` sends
`PATCH /tickets/{id}/assign` with `{ priority }`. The API also treats a missing
or `null` assignee/priority as "leave unchanged", so the UI has no unassign,
clear-priority, or unassigned-filter actions. The backend does not return an
`overdue` flag; the ticket badge and the dashboard overdue counts are derived
client-side from the same rule (Open, unassigned, older than 24 hours).

### Catalog

| Method | Endpoint     | Response |
| ------ | ------------ | -------- |
| GET    | `/statuses`  | `Status[]` — `{ id, name, active }` |
| GET    | `/categories`| `Category[]` — `{ id, name, active }` |

### Admin (ADMIN only)

| Method | Endpoint                       | Body                    | Response |
| ------ | ------------------------------ | ----------------------- | -------- |
| GET    | `/admin/users`                 | –                       | `User[]` |
| PATCH  | `/admin/users/{id}/role`       | `{ role }`              | `User` |
| PATCH  | `/admin/users/{id}/active`     | `{ active }`            | `User` |
| POST   | `/admin/statuses`              | `{ name }`              | `Status` (201) |
| PATCH  | `/admin/statuses/{id}`         | `{ name?, active? }`    | `Status` |
| POST   | `/admin/categories`            | `{ name }`              | `Category` (201) |
| PATCH  | `/admin/categories/{id}`       | `{ name?, active? }`    | `Category` |

Errors are read from `message` and `fieldErrors`.

## Mock data

The mock seeds 20 tickets, the four default statuses, and the ten default
categories on first run. Timestamps are relative to the current time, so the
two overdue examples stay overdue.

| Key                             | Contents                        |
| ------------------------------- | ------------------------------- |
| `it-helpdesk.mock.users`        | demo users and signups          |
| `it-helpdesk.mock.tickets`      | tickets                         |
| `it-helpdesk.mock.comments`     | ticket comments                 |
| `it-helpdesk.mock.history`      | status-change history           |
| `it-helpdesk.mock.statuses`     | statuses                        |
| `it-helpdesk.mock.categories`   | categories                      |
| `it-helpdesk.mock.settings`     | overdue-hours rule              |
| `it-helpdesk.mock.data-version` | seed version marker             |

To reset the demo data, clear `localStorage` for the site (DevTools →
Application → Local storage → Clear) or remove the keys above. The auth session
lives under `it-helpdesk.token` and `it-helpdesk.user`.

Mock passwords are plain text in `localStorage` because the data never leaves
the browser. Do not copy that pattern into the backend.

## Environment variables

See `.env.development` and `.env.example`.

- `VITE_USE_MOCK` — `false` (default) uses the Spring Boot API for auth,
  tickets, catalog, and admin users/statuses/categories; `true` uses the mock
  for everything. Dashboards compute stats from whichever ticket source is
  active; automation settings always use the mock.
- `VITE_API_URL` — defaults to `/api` to use the dev proxy. The proxy forwards
  `/api/*` and strips the `/api` prefix, so `/api/auth/login` reaches
  `/auth/login` on the backend. Set an absolute URL to bypass the proxy.
- `VITE_PROXY_TARGET` — backend origin for the dev proxy (default
  `http://localhost:8080`).

## Scripts

```bash
npm run dev      # dev server
npm run build    # type-check and production build
npm run lint     # eslint
npm run preview  # preview the production build
```

## Structure

```
src/
  api/          request client, one service per resource, types, mock API
  auth/         session storage, auth context, route guards, role helpers
  components/   shadcn ui primitives, app shell, dashboard and ticket pieces
  lib/          validation, formatting, error mapping, async data hook, cn
  pages/        auth, role dashboards, admin insights/settings, tickets, 404
```
