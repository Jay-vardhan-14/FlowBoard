# FlowBoard

A real-time collaborative project management platform — teams create workspaces, organize
tasks on Kanban boards with drag-and-drop, and track progress through a live analytics
dashboard. Task changes broadcast instantly to every client viewing a board over WebSockets.
Built as a production-grade full-stack portfolio project with a deliberately un-templated,
Linear/Notion-style UI (system fonts, light-mode default, a single blue accent, no gradients
or shadows).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TypeScript, Zustand, Tailwind CSS 3, @dnd-kit, recharts |
| Backend | Node.js 20, Express 4, TypeScript, Socket.io 4 |
| ORM / DB | Prisma 5, PostgreSQL 16 |
| Cache / realtime | Redis 7 (rate limiting, presence) |
| Auth | JWT (access + refresh) + bcrypt, Google OAuth (Passport.js) |
| Validation | Zod |
| Testing | Jest + Supertest (backend), Vitest + Testing Library (frontend) |
| DevOps | Docker, Docker Compose, nginx, GitHub Actions |

## Features

- [x] Email/password auth with JWT access + refresh tokens; Google OAuth strategy
- [x] Workspaces with 4-tier RBAC (owner / admin / member / viewer)
- [x] Boards with default columns (To Do, In Progress, Review, Done)
- [x] Tasks: priority, assignee, due date, labels, markdown description, comments, activity log
- [x] Drag-and-drop across and within columns (gap-based integer positioning)
- [x] Real-time board sync: task create/update/move/delete broadcast to all viewers
- [x] Online presence and typing indicators per board
- [x] Analytics dashboard: completion trend, overdue count, per-board progress, per-assignee breakdown
- [x] `Cmd/Ctrl+K` command palette (searches boards **and** tasks)
- [x] Board filters (assignee / priority / search)
- [x] Redis-backed rate limiting (global + strict auth limiter)

## Architecture

```
                    Browser (React SPA)
                          │
              ┌───────────┴───────────┐
              │ nginx (frontend)      │   serves static build,
              │  :5173 → :80          │   proxies /api and /socket.io
              └───────────┬───────────┘
                          │
                    Express + Socket.io (backend :3000)
        ┌─────────────────┼──────────────────┐
        │                 │                   │
   PostgreSQL 16       Redis 7          Google OAuth
   (Prisma models)   (rate limit,       (external)
                      presence)
```

**Realtime model (note):** task mutations go through the REST API. After a successful write,
the route broadcasts the change to the board's Socket.io room (`io.to('board:{id}').emit(...)`)
so other clients update. WebSocket is broadcast-only for fan-out — clients do **not** emit task
mutations directly. This is a deliberate, accepted deviation from a client-emitted event design:
it keeps a single source of truth (the REST handler + DB transaction) and avoids duplicating
validation/authorization across two entry points.

## Prerequisites

- Docker + Docker Compose
- (Optional) Google OAuth credentials, only if you want to exercise Google sign-in

## Quick Start

```bash
git clone https://github.com/Jay-vardhan-14/FlowBoard.git
cd FlowBoard
cp .env.example .env          # required — compose reads .env at the repo root
docker-compose up --build
```

That's it. The backend container applies the Prisma schema (`prisma db push`) and seeds demo
data automatically on first boot, then starts the server. When all containers report healthy,
open **http://localhost:5173**.

A cold build (Docker layer cache pruned) reaches a fully working, seeded, reachable app in about
**90 seconds** on a typical laptop — measured end-to-end from `docker-compose up --build` to a
successful login against the seeded data. Subsequent `up` starts in a few seconds.

### Demo credentials (seeded)

| Email | Password | Role |
|-------|----------|------|
| `admin@flowboard.io` | `password123` | owner |
| `member@flowboard.io` | `password123` | member |

Seeded data: 1 workspace ("Engineering"), 2 boards ("Sprint 24", "Product Roadmap"), 10 tasks,
3 labels, sample comments. Seeding is guarded — it runs only when the database is empty, so
restarts never wipe data you create.

## API Endpoints

All under `/api/v1`.

```
Auth
  POST   /auth/register              register (email/password)
  POST   /auth/login                 login → { user, tokens }
  POST   /auth/refresh               rotate access token
  GET    /auth/google                begin Google OAuth
  GET    /auth/google/callback       OAuth callback
  GET    /auth/me                    current profile
  PATCH  /auth/me                    update profile

Workspaces
  POST   /workspaces                 create
  GET    /workspaces                 list mine
  GET    /workspaces/:id             details
  PATCH  /workspaces/:id             update
  DELETE /workspaces/:id             delete (owner only)
  GET/POST/PATCH/DELETE /workspaces/:id/members[...]   member management
  GET    /workspaces/:id/dashboard   analytics

Boards
  POST   /workspaces/:wid/boards     create (with default columns)
  GET    /workspaces/:wid/boards     list in workspace
  GET    /boards/:id                 board with columns + tasks
  PATCH  /boards/:id                 update
  DELETE /boards/:id                 archive

Tasks
  POST   /boards/:bid/tasks          create
  GET    /boards/:bid/tasks          list (filters)
  PATCH  /tasks/:id                  update
  PATCH  /tasks/:id/move             move (column + position)
  DELETE /tasks/:id                  delete
  POST   /tasks/:id/comments         add comment
  GET    /tasks/:id/comments         list comments
  GET    /tasks/:id/activity         activity log

System
  GET    /health                     liveness
```

## WebSocket Events

Namespace: default. Auth: JWT passed in the Socket.io handshake.

```
Client → Server
  board:join      { boardId }        join a board room (membership verified)
  board:leave     { boardId }        leave the room
  task:typing     { boardId, taskId } typing indicator

Server → Client
  board:joined    { boardId }
  presence:update { boardId, users[] }         online users in the room
  task:created    { task }                     broadcast after REST create
  task:updated    { task }                     broadcast after REST update
  task:moved      { taskId, columnId, position }
  task:deleted    { taskId }
  comment:created { taskId, comment }
  task:typing / task:stopTyping { userId, taskId }
  error           { message }
```

## Environment Variables

Copy `.env.example` → `.env`. In Docker, `DATABASE_URL`, `REDIS_URL`, and `NODE_ENV` are
overridden in `docker-compose.yml` to point at the in-network `db`/`redis` services, so the
`.env` values are used mainly for host-local development.

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | Access-token signing secret |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials (optional) |
| `GOOGLE_CALLBACK_URL` | OAuth redirect URI |
| `CORS_ORIGIN` | Allowed frontend origin |
| `PORT` | Backend port (default 3000) |
| `NODE_ENV` | `development` / `production` / `test` |

## Testing

```bash
# Backend — needs Postgres + Redis (docker-compose up -d db redis)
cd backend && npm ci && npx prisma generate && npx prisma db push && npm test

# Frontend
cd frontend && npm ci && npm test
```

Current suite (verified): **backend 70 tests across 6 suites**, **frontend 18 tests across 5
files** — all passing. CI runs both on every push/PR (see below).

## CI/CD

`.github/workflows/ci.yml` runs three jobs on push and PR to `main`:

- **backend-test** — spins up Postgres + Redis service containers, applies the schema, runs Jest
- **frontend-build** — installs, runs `npm run build`, runs Vitest
- **docker-build** — smoke-builds both Docker images

## Local Development (without Docker)

```bash
docker-compose up -d db redis     # just the datastores
cd backend  && npm ci && npx prisma db push && npm run seed && npm run dev
cd frontend && npm ci && npm run dev
```

Backend on http://localhost:3000, frontend on http://localhost:5173 (Vite proxies `/api` and
`/socket.io` to the backend).

## License

MIT
