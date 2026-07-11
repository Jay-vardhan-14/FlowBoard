# Product Requirements Document (PRD)
# FlowBoard — Real-Time Collaborative Project Management Platform

**Version:** 1.0
**Author:** [Your Name]
**Date:** June 2026
**Status:** In Development

---

## 1. Executive Summary

FlowBoard is a real-time collaborative project management platform where teams create workspaces, organize tasks on Kanban boards, and track progress through a live analytics dashboard. Changes sync instantly across all connected clients via WebSockets. The platform features OAuth authentication, role-based workspace permissions, and is deployed with Docker and CI/CD.

This project demonstrates production-grade full-stack engineering: React with real-time state management, Node.js/Express backend with WebSocket integration, PostgreSQL with query optimization, Redis caching, containerized deployment, and a polished UI that follows the design language of tools like Linear, Notion, and Apple — clean, typographically driven, zero visual noise.

---

## 2. Problem Statement

Teams need a lightweight, fast project tracker that doesn't overwhelm with features. Existing tools (Jira, Asana) are bloated for small-to-mid teams. Trello is simple but lacks real-time sync and analytics. FlowBoard sits in the sweet spot: Kanban simplicity with real-time collaboration and actionable metrics.

---

## 3. Design Philosophy — "Not AI-Generated"

**The UI must look like a human designer built it, not a chatbot.** This means:

### What to do (Linear / Notion / Apple style):

- **Typography drives hierarchy, not color.** Use font weight (400 vs 500) and size (13px vs 15px vs 20px) to create structure. Avoid colored headings.
- **Whitespace is a feature.** Generous padding (16px–24px), breathing room between elements. Nothing should feel cramped.
- **One accent color.** A single muted blue (#2563EB or similar) for interactive elements. Everything else is grayscale.
- **Subtle borders, not shadows.** Use 1px `#E5E7EB` (light) or `#27272A` (dark) borders. No box-shadows on cards. No drop-shadows on buttons.
- **No gradients anywhere.** Flat, solid colors only. Gradients instantly signal "AI-generated template."
- **No glassmorphism, no glow effects, no neon.** These are the biggest tells.
- **Small, precise icons.** Use Lucide icons at 16–18px. Never larger than 20px. Icons are functional, not decorative.
- **Muted color palette for status badges.** Soft, desaturated background tints with darker text of the same hue. Never bright/saturated pills.
- **Transitions: 150ms ease, max.** Quick, barely-perceptible. Not bouncy, not springy, not dramatic.
- **System font stack.** `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`. Don't import Google Fonts — real products use system fonts for speed.
- **Dense information display.** Show more data in less space. Compact tables, tight line-heights (1.4–1.5). This is a productivity tool, not a landing page.
- **Keyboard shortcuts.** `Cmd+K` command palette, `N` for new task, `E` for edit. Power-user features signal professional-grade software.

### What to avoid (AI-generated tells):

- ❌ Gradient backgrounds or gradient text
- ❌ Glassmorphism / frosted glass / backdrop-blur on cards
- ❌ Neon glow, colored shadows, or `box-shadow: 0 0 20px rgba(purple)`
- ❌ Oversized icons (24px+) used decoratively
- ❌ Rounded-everything (border-radius > 8px on cards)
- ❌ Dark theme with bright accent colors on every element
- ❌ "Hero sections" with large headings and gradient CTAs
- ❌ Excessive animations (floating elements, pulsing dots, shimmer effects)
- ❌ Card grids with drop shadows and colored left borders
- ❌ Purple-to-blue gradients (the single most common AI-generated pattern)

### Reference products to study:

1. **Linear** (linear.app) — The gold standard. Monochrome, typography-led, dense, fast.
2. **Notion** — Clean whitespace, minimal chrome, content-first.
3. **Vercel Dashboard** — Monochrome with a single blue accent, system fonts, dense data.
4. **Apple Settings/System Preferences** — Grouped sections, consistent spacing, zero decoration.
5. **GitHub** — Dense, functional, no-nonsense. Tables, lists, inline actions.

---

## 4. Target Users & Roles

| Role | Permissions | Description |
|------|------------|-------------|
| **Owner** | Full control: workspace settings, billing, member management, all boards | Creator of the workspace |
| **Admin** | Create/archive boards, manage members, edit all tasks | Workspace administrator |
| **Member** | Create/edit/move tasks on boards they have access to, comment | Regular team member |
| **Viewer** | View boards and tasks, add comments only | Read-only stakeholder |

---

## 5. Functional Requirements

### 5.1 Authentication

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | Email + password registration with bcrypt hashing | P0 |
| FR-02 | Email + password login returning JWT (access + refresh tokens) | P0 |
| FR-03 | Google OAuth 2.0 login (via Passport.js or similar) | P1 |
| FR-04 | JWT access tokens (1h expiry) with refresh token rotation (7d) | P0 |
| FR-05 | Password reset via email (optional, P2) | P2 |

### 5.2 Workspaces

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-06 | User can create a workspace with a name and optional description | P0 |
| FR-07 | User can invite members to a workspace via email | P1 |
| FR-08 | Owner/Admin can assign roles (admin, member, viewer) to workspace members | P0 |
| FR-09 | User can belong to multiple workspaces | P0 |
| FR-10 | Workspace switcher in the sidebar | P0 |
| FR-11 | Owner can delete a workspace (with confirmation) | P1 |

### 5.3 Boards

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-12 | Create boards within a workspace (name, optional color tag) | P0 |
| FR-13 | Each board has configurable columns (default: To Do, In Progress, Review, Done) | P0 |
| FR-14 | Admin/Owner can add, rename, reorder, and delete columns | P1 |
| FR-15 | Board list view in sidebar, grouped under workspace | P0 |
| FR-16 | Archive boards (soft delete) | P1 |

### 5.4 Tasks (Cards)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-17 | Create task with: title (required), description (markdown), priority (none/low/medium/high/urgent), assignee, due date, labels | P0 |
| FR-18 | Drag-and-drop tasks between columns and within columns (reorder) | P0 |
| FR-19 | Click task to open detail panel (slide-over, not a new page) | P0 |
| FR-20 | Edit all task fields inline in the detail panel | P0 |
| FR-21 | Delete task (with confirmation) | P0 |
| FR-22 | Task comments: add, view in chronological order | P1 |
| FR-23 | Task activity log: "John moved this task from To Do to In Progress" | P1 |
| FR-24 | Filter tasks by: assignee, priority, label, due date | P1 |
| FR-25 | Search tasks by title across the current board | P1 |
| FR-26 | Keyboard shortcut `N` opens new task modal, `E` opens edit on selected task | P1 |

### 5.5 Real-Time Sync (WebSocket)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-27 | When a user creates/updates/deletes/moves a task, all other users viewing the same board see the change instantly (< 200ms) | P0 (Critical) |
| FR-28 | When a user moves a task via drag-and-drop, other users see the card animate to its new position | P0 |
| FR-29 | Online presence indicator: show which users are currently viewing the board | P1 |
| FR-30 | Optimistic updates: UI updates immediately, syncs with server in background, rolls back on failure | P0 |
| FR-31 | Reconnection logic: auto-reconnect on WebSocket disconnect, resync board state | P1 |

### 5.6 Dashboard & Analytics

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-32 | Workspace dashboard showing: tasks completed this week, overdue count, tasks by priority breakdown, tasks by assignee | P0 |
| FR-33 | Completion trend chart: tasks completed per day over the last 30 days | P1 |
| FR-34 | Per-board progress bar: percentage of tasks in "Done" column | P0 |
| FR-35 | Average time-to-completion metric per board | P2 |

### 5.7 Command Palette

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-36 | `Cmd+K` / `Ctrl+K` opens a command palette | P1 |
| FR-37 | Search for: boards, tasks, team members | P1 |
| FR-38 | Quick actions: create task, switch board, go to dashboard | P1 |

---

## 6. Non-Functional Requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-01 | WebSocket sync latency | < 200ms (P95) |
| NFR-02 | API response time | < 300ms for CRUD operations |
| NFR-03 | Concurrent WebSocket connections | 50+ per board |
| NFR-04 | Page load (initial) | < 2 seconds (LCP) |
| NFR-05 | Drag-and-drop frame rate | 60fps (no jank) |
| NFR-06 | Database query performance | All queries < 50ms with proper indexing |
| NFR-07 | Test coverage | > 80% backend |
| NFR-08 | Uptime | 99%+ over 30 days |
| NFR-09 | Accessibility | WCAG 2.1 AA on all interactive elements |

---

## 7. Technical Architecture

### 7.1 System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                   CLIENT (React + Vite)                   │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │ Board    │ │ Task     │ │ Dashboard│ │ Command    │  │
│  │ (Kanban) │ │ Detail   │ │          │ │ Palette    │  │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └─────┬──────┘  │
│       │  HTTP (REST)│            │  WebSocket   │         │
└───────┼─────────────┼────────────┼──────────────┼─────────┘
        │             │            │              │
        ▼             ▼            ▼              ▼
┌──────────────────────────────────────────────────────────┐
│                 SERVER (Node.js + Express)                │
│                                                          │
│  ┌────────────┐  ┌────────────┐  ┌─────────────────┐    │
│  │ REST API   │  │ WebSocket  │  │ Auth Middleware  │    │
│  │ Routes     │  │ (Socket.io)│  │ (JWT + OAuth)   │    │
│  └─────┬──────┘  └─────┬──────┘  └────────┬────────┘    │
│        │               │                   │             │
│  ┌─────┴───────────────┴───────────────────┴──────────┐  │
│  │              Service Layer                          │  │
│  │  workspace · board · task · analytics · auth        │  │
│  └──────────────────────┬──────────────────────────────┘  │
└─────────────────────────┼────────────────────────────────┘
                          │
        ┌─────────────────┼──────────────────┐
        │                 │                  │
        ▼                 ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ PostgreSQL   │  │ Redis        │  │ Google OAuth  │
│              │  │              │  │ (external)    │
│ • Users      │  │ • Session    │  │               │
│ • Workspaces │  │ • Cache      │  │               │
│ • Boards     │  │ • Pub/Sub    │  │               │
│ • Tasks      │  │   (WS rooms) │  │               │
│ • Comments   │  │ • Rate limit │  │               │
│ • Activity   │  │              │  │               │
└──────────────┘  └──────────────┘  └──────────────┘
```

### 7.2 Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | React 18 + Vite + Zustand | Zustand over Redux for simpler state; fast HMR with Vite |
| **Styling** | Tailwind CSS 3 | Utility-first, no custom CSS files, rapid prototyping |
| **Drag & Drop** | @dnd-kit/core + @dnd-kit/sortable | Modern, accessible, performant DnD library |
| **Backend** | Node.js 20 + Express 4 | Industry standard, massive ecosystem |
| **ORM** | Prisma 5 | Type-safe queries, auto-generated client, easy migrations |
| **Real-Time** | Socket.io 4 | Reliable WebSocket with fallback, room support, reconnection |
| **Database** | PostgreSQL 16 | Relational integrity for workspace/board/task hierarchy |
| **Cache** | Redis 7 | WebSocket pub/sub for multi-instance sync, rate limiting, session cache |
| **Auth** | JWT (jsonwebtoken) + bcrypt + Passport.js (Google OAuth) | Standard, well-supported |
| **Validation** | Zod | Runtime type validation on API inputs |
| **Containerization** | Docker + Docker Compose | Reproducible dev/prod environments |
| **CI/CD** | GitHub Actions | Free for public repos |
| **Testing** | Jest + Supertest (backend), Vitest (frontend) | Fast, good DX |

### 7.3 Database Schema

```sql
-- Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),         -- NULL for OAuth-only users
    full_name VARCHAR(100) NOT NULL,
    avatar_url VARCHAR(500),
    auth_provider VARCHAR(20) DEFAULT 'local'
        CHECK (auth_provider IN ('local', 'google')),
    google_id VARCHAR(255) UNIQUE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workspaces
CREATE TABLE workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    slug VARCHAR(100) UNIQUE NOT NULL,  -- URL-friendly identifier
    owner_id UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workspace Members (junction table with role)
CREATE TABLE workspace_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'member'
        CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(workspace_id, user_id)
);

-- Boards
CREATE TABLE boards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    color VARCHAR(7),                   -- hex color for sidebar indicator
    is_archived BOOLEAN DEFAULT false,
    position INTEGER NOT NULL DEFAULT 0, -- ordering within workspace
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Columns (within boards)
CREATE TABLE columns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    position INTEGER NOT NULL DEFAULT 0, -- ordering within board
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tasks (cards)
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    column_id UUID NOT NULL REFERENCES columns(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,                    -- markdown supported
    priority VARCHAR(10) DEFAULT 'none'
        CHECK (priority IN ('none', 'low', 'medium', 'high', 'urgent')),
    assignee_id UUID REFERENCES users(id),
    due_date DATE,
    position INTEGER NOT NULL DEFAULT 0, -- ordering within column
    created_by UUID NOT NULL REFERENCES users(id),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Labels
CREATE TABLE labels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name VARCHAR(30) NOT NULL,
    color VARCHAR(7) NOT NULL,          -- hex color
    UNIQUE(workspace_id, name)
);

-- Task-Label junction
CREATE TABLE task_labels (
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    label_id UUID NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
    PRIMARY KEY(task_id, label_id)
);

-- Comments
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Activity Log
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    board_id UUID REFERENCES boards(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    action VARCHAR(50) NOT NULL,        -- 'created', 'moved', 'assigned', 'completed', etc.
    details JSONB,                      -- { from_column: "To Do", to_column: "In Progress" }
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX idx_workspace_members_workspace ON workspace_members(workspace_id);
CREATE INDEX idx_boards_workspace ON boards(workspace_id);
CREATE INDEX idx_tasks_board ON tasks(board_id);
CREATE INDEX idx_tasks_column ON tasks(column_id);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_comments_task ON comments(task_id);
CREATE INDEX idx_activity_task ON activity_logs(task_id);
CREATE INDEX idx_activity_board ON activity_logs(board_id);
CREATE INDEX idx_activity_created ON activity_logs(created_at);
```

### 7.4 API Endpoints

```
Authentication:
  POST   /api/v1/auth/register              - Register with email/password
  POST   /api/v1/auth/login                 - Login, receive tokens
  POST   /api/v1/auth/refresh               - Refresh access token
  GET    /api/v1/auth/google                 - Initiate Google OAuth
  GET    /api/v1/auth/google/callback        - Google OAuth callback
  GET    /api/v1/auth/me                     - Current user profile
  PATCH  /api/v1/auth/me                     - Update profile

Workspaces:
  POST   /api/v1/workspaces                  - Create workspace
  GET    /api/v1/workspaces                  - List user's workspaces
  GET    /api/v1/workspaces/:id              - Workspace details
  PATCH  /api/v1/workspaces/:id              - Update workspace
  DELETE /api/v1/workspaces/:id              - Delete workspace (owner only)
  POST   /api/v1/workspaces/:id/members      - Invite member
  PATCH  /api/v1/workspaces/:id/members/:uid  - Change member role
  DELETE /api/v1/workspaces/:id/members/:uid  - Remove member
  GET    /api/v1/workspaces/:id/members      - List members

Boards:
  POST   /api/v1/workspaces/:wid/boards      - Create board
  GET    /api/v1/workspaces/:wid/boards      - List boards in workspace
  GET    /api/v1/boards/:id                  - Board with columns and tasks
  PATCH  /api/v1/boards/:id                  - Update board
  DELETE /api/v1/boards/:id                  - Archive board
  PATCH  /api/v1/boards/:id/columns          - Update column order/names

Tasks:
  POST   /api/v1/boards/:bid/tasks           - Create task
  GET    /api/v1/boards/:bid/tasks           - List tasks (with filters)
  PATCH  /api/v1/tasks/:id                   - Update task
  PATCH  /api/v1/tasks/:id/move              - Move task (column + position)
  DELETE /api/v1/tasks/:id                   - Delete task
  POST   /api/v1/tasks/:id/comments          - Add comment
  GET    /api/v1/tasks/:id/comments          - List comments
  GET    /api/v1/tasks/:id/activity          - Task activity log

Analytics:
  GET    /api/v1/workspaces/:id/dashboard    - Workspace dashboard metrics
  GET    /api/v1/boards/:id/analytics        - Board-level analytics

System:
  GET    /api/v1/health                      - Health check
```

### 7.5 WebSocket Events

```
Client → Server:
  board:join          { boardId }                    - Join board room
  board:leave         { boardId }                    - Leave board room
  task:create         { boardId, columnId, task }    - Create task
  task:update         { taskId, changes }            - Update task fields
  task:move           { taskId, toColumnId, position }- Move task
  task:delete         { taskId }                     - Delete task

Server → Client:
  task:created        { task }                       - New task broadcast
  task:updated        { taskId, changes }            - Task change broadcast
  task:moved          { taskId, fromCol, toCol, pos }- Task move broadcast
  task:deleted        { taskId }                     - Task deletion broadcast
  board:presence      { users[] }                    - Online users list
  user:joined         { user }                       - User came online
  user:left           { userId }                     - User went offline
  error               { message }                    - Error notification
```

---

## 8. Project Structure

```
flowboard/
├── README.md
├── docker-compose.yml
├── .env.example
├── .gitignore
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── index.ts                  # Entry: Express + Socket.io setup
│   │   ├── config.ts                 # Environment config (zod-validated)
│   │   ├── middleware/
│   │   │   ├── auth.ts               # JWT verification middleware
│   │   │   ├── rbac.ts               # Role-based access checks
│   │   │   ├── validate.ts           # Zod schema validation middleware
│   │   │   ├── rateLimiter.ts        # Redis-based rate limiting
│   │   │   └── errorHandler.ts       # Global error handler
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── workspace.routes.ts
│   │   │   ├── board.routes.ts
│   │   │   ├── task.routes.ts
│   │   │   ├── analytics.routes.ts
│   │   │   └── health.routes.ts
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   ├── workspace.service.ts
│   │   │   ├── board.service.ts
│   │   │   ├── task.service.ts
│   │   │   ├── analytics.service.ts
│   │   │   └── activity.service.ts
│   │   ├── websocket/
│   │   │   ├── index.ts              # Socket.io init + auth middleware
│   │   │   ├── boardHandler.ts       # Board room join/leave + events
│   │   │   └── presenceHandler.ts    # Online user tracking
│   │   ├── schemas/                  # Zod validation schemas
│   │   │   ├── auth.schema.ts
│   │   │   ├── workspace.schema.ts
│   │   │   ├── board.schema.ts
│   │   │   └── task.schema.ts
│   │   └── utils/
│   │       ├── jwt.ts
│   │       ├── password.ts
│   │       └── slug.ts
│   └── tests/
│       ├── setup.ts
│       ├── auth.test.ts
│       ├── workspace.test.ts
│       ├── board.test.ts
│       ├── task.test.ts
│       ├── websocket.test.ts
│       └── analytics.test.ts
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── tsconfig.json
│   ├── index.html
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── index.css                 # Tailwind base + design tokens
│       ├── api/
│       │   └── client.ts             # Axios instance with interceptors
│       ├── store/
│       │   ├── authStore.ts          # Zustand auth state
│       │   ├── boardStore.ts         # Zustand board + task state
│       │   └── workspaceStore.ts     # Zustand workspace state
│       ├── hooks/
│       │   ├── useSocket.ts          # WebSocket connection hook
│       │   ├── useBoard.ts           # Board data + real-time sync
│       │   └── usePresence.ts        # Online users hook
│       ├── lib/
│       │   ├── socket.ts             # Socket.io client singleton
│       │   └── utils.ts              # cn(), formatDate, etc.
│       ├── pages/
│       │   ├── LoginPage.tsx
│       │   ├── RegisterPage.tsx
│       │   ├── DashboardPage.tsx
│       │   ├── BoardPage.tsx
│       │   └── SettingsPage.tsx
│       └── components/
│           ├── layout/
│           │   ├── AppLayout.tsx      # Sidebar + main content
│           │   ├── Sidebar.tsx
│           │   └── CommandPalette.tsx
│           ├── board/
│           │   ├── KanbanBoard.tsx    # Board with DnD context
│           │   ├── Column.tsx         # Single column with droppable zone
│           │   ├── TaskCard.tsx       # Draggable task card
│           │   ├── TaskDetail.tsx     # Slide-over detail panel
│           │   ├── NewTaskModal.tsx
│           │   └── BoardFilters.tsx
│           ├── dashboard/
│           │   ├── StatsCards.tsx
│           │   ├── CompletionChart.tsx
│           │   └── AssigneeBreakdown.tsx
│           ├── workspace/
│           │   ├── WorkspaceSwitcher.tsx
│           │   ├── MemberList.tsx
│           │   └── InviteModal.tsx
│           ├── auth/
│           │   ├── LoginForm.tsx
│           │   └── RegisterForm.tsx
│           └── ui/                   # Shared primitives
│               ├── Button.tsx
│               ├── Input.tsx
│               ├── Badge.tsx
│               ├── Modal.tsx
│               ├── DropdownMenu.tsx
│               ├── Avatar.tsx
│               └── Spinner.tsx
└── docs/
    ├── architecture.md
    └── setup-guide.md
```

---

## 9. Resume Presentation

### How to describe this project on your resume:

**FlowBoard — Real-Time Collaborative Project Management Platform** | React, Node.js, Express, PostgreSQL, Socket.io, Redis, Docker
*[GitHub Link] | [Live Demo Link]*

- Built a real-time Kanban platform supporting 50+ concurrent WebSocket connections with sub-200ms sync latency, enabling instant task updates across all connected clients via Socket.io room-based broadcasting
- Implemented drag-and-drop task management with optimistic UI updates and automatic rollback on server failure, maintaining 60fps during interactions using @dnd-kit with virtualized rendering
- Designed workspace-level RBAC with 4 permission tiers (owner/admin/member/viewer) enforced through Express middleware, achieving zero unauthorized access in 40+ automated permission tests
- Built analytics dashboard with completion trends, overdue tracking, and per-assignee breakdowns using PostgreSQL window functions, serving aggregated metrics in < 100ms via Redis caching
- Deployed with Docker Compose and GitHub Actions CI/CD pipeline running 80+ automated tests (90%+ coverage), maintaining 99%+ uptime over 30 days on a $10/month cloud instance

---

## 10. Development Milestones

| Phase | Duration | Deliverables |
|-------|----------|-------------|
| **Phase 1: Foundation** | Week 1 | Docker setup, Prisma schema + migrations, auth system (register/login/JWT/Google OAuth), health endpoints, test harness |
| **Phase 2: Workspaces & Boards** | Week 2 | Workspace CRUD, member management, board CRUD, column management, role-based middleware |
| **Phase 3: Tasks & Real-Time** | Week 3 | Task CRUD, drag-and-drop reordering, Socket.io integration, room-based broadcasting, optimistic updates, presence |
| **Phase 4: Frontend Core** | Week 4 | React app scaffolding, auth pages, sidebar, Kanban board with DnD, task detail panel, real-time sync |
| **Phase 5: Dashboard & Polish** | Week 5 | Analytics dashboard, command palette, keyboard shortcuts, filters, comments, activity log |
| **Phase 6: DevOps & Launch** | Week 6 | Dockerfiles, nginx config, CI/CD pipeline, seed script, README, deployment |

---

## 11. Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| WebSocket sync latency (P95) | < 200ms | Server-side event timing |
| API response time (P95) | < 300ms | Express middleware timer |
| Drag-and-drop smoothness | 60fps | Chrome DevTools Performance tab |
| Concurrent connections per board | 50+ | Load test with Socket.io |
| Database query time | < 50ms | Prisma query logging |
| Test coverage | > 80% | Jest coverage report |
| System uptime | > 99% | Health check monitoring |
| Initial page load (LCP) | < 2s | Lighthouse audit |

---

*This PRD serves as the complete specification for building FlowBoard. The design philosophy section (§3) is critical — it defines the visual standard that separates this project from AI-generated template projects. Every UI decision must pass the test: "Would a designer at Linear or Notion approve this?"*
