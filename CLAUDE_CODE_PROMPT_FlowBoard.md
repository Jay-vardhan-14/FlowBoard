# Claude Code Prompt — FlowBoard
# Copy everything below this line and paste it into Claude Code

---

## PROJECT OVERVIEW

Build "FlowBoard" — a real-time collaborative project management platform (simplified Linear/Trello). Teams create workspaces, organize tasks on Kanban boards with drag-and-drop, and track progress through an analytics dashboard. Changes sync instantly across all connected clients via WebSockets. This is a resume portfolio project demonstrating production-grade full-stack engineering.

## CRITICAL: UI DESIGN RULES

**The UI must NOT look AI-generated.** This is the #1 priority for the frontend. Follow these rules religiously:

### DO (Linear / Notion / Vercel style):
- **System font stack everywhere**: `font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', sans-serif;` — do NOT import Google Fonts
- **One accent color ONLY**: `#2563EB` (blue-600) for interactive elements (buttons, links, active states). Everything else is grayscale
- **Typography creates hierarchy, not color**: Use weight (400 regular, 500 medium) and size (12px, 13px, 14px, 15px, 20px) to differentiate. Never colored headings
- **Subtle 1px borders, ZERO shadows**: Cards use `border: 1px solid #E5E7EB` (light) / `border: 1px solid #27272A` (dark). No box-shadow anywhere except dropdowns/modals (and those use `shadow-lg` only)
- **Small border-radius**: 6px on cards/inputs, 4px on buttons/badges. Never > 8px
- **Dense layout**: 13px–14px body text, line-height 1.4–1.5. Tight padding (8px–12px in cards, 12px–16px in sections). This is a productivity tool, not a marketing page
- **Muted status badges**: Soft desaturated backgrounds with same-hue text. Example: priority "high" = `bg-orange-50 text-orange-700 border border-orange-200` (light mode) / `bg-orange-950 text-orange-300 border border-orange-800` (dark mode)
- **16px–18px icons max**: Lucide icons, always 16px inline, 18px max standalone. Functional only, never decorative
- **Transitions: 150ms ease**: Quick, imperceptible. For hover states and panel slides only
- **Monochrome by default**: The interface should look almost black-and-white. Color appears only for: the accent blue, status badges, and user avatars
- **Light mode as default**: White/gray backgrounds (#FFFFFF, #FAFAFA, #F4F4F5). Dark mode as a toggle option

### DO NOT (AI-generated tells to avoid):
- ❌ NO gradients of any kind (not on backgrounds, not on text, not on buttons, not on cards)
- ❌ NO glassmorphism, backdrop-blur, frosted glass effects
- ❌ NO glow effects, neon colors, colored shadows (`box-shadow` with color)
- ❌ NO purple-to-blue color schemes (the #1 AI-generated tell)
- ❌ NO dark theme with bright neon accents
- ❌ NO oversized icons (20px+)
- ❌ NO border-radius > 8px on any element (no pill-shaped cards)
- ❌ NO floating animations, pulsing dots, shimmer effects, or bouncy transitions
- ❌ NO hero sections or large decorative headings
- ❌ NO card grids with drop-shadows and colored left-border accents
- ❌ NO `backdrop-filter: blur()` on any element
- ❌ NO emoji in the UI (use Lucide icons instead)

### Color system (Tailwind classes):
```
Light mode:
  Page bg:          bg-white
  Sidebar bg:       bg-zinc-50
  Card bg:          bg-white border border-zinc-200
  Primary text:     text-zinc-900
  Secondary text:   text-zinc-500
  Muted text:       text-zinc-400
  Borders:          border-zinc-200
  Hover bg:         hover:bg-zinc-100
  Active/selected:  bg-blue-50 text-blue-700
  Accent button:    bg-zinc-900 text-white hover:bg-zinc-800

Dark mode (add dark: prefix):
  Page bg:          dark:bg-zinc-950
  Sidebar bg:       dark:bg-zinc-900
  Card bg:          dark:bg-zinc-900 dark:border-zinc-800
  Primary text:     dark:text-zinc-100
  Secondary text:   dark:text-zinc-400
  Muted text:       dark:text-zinc-500
  Borders:          dark:border-zinc-800
  Hover bg:         dark:hover:bg-zinc-800
  Active/selected:  dark:bg-blue-950 dark:text-blue-300
  Accent button:    dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200
```

### Badge colors (desaturated, muted):
```
Priority none:    bg-zinc-100 text-zinc-600
Priority low:     bg-blue-50 text-blue-700 border-blue-200
Priority medium:  bg-amber-50 text-amber-700 border-amber-200
Priority high:    bg-orange-50 text-orange-700 border-orange-200
Priority urgent:  bg-red-50 text-red-700 border-red-200
```

### Visual reference:
Think of these products when building every component:
- **Sidebar**: Like Linear's sidebar — compact, text-only, no icons except for workspace logo. Active item has subtle bg tint, not a thick colored indicator
- **Kanban board**: Like Linear's board view — flat cards with thin borders, no shadows, minimal info per card (title + priority dot + assignee avatar)
- **Task detail**: Like Notion's page — slide-over panel from the right, fields as inline key-value pairs, not a form with labels above inputs
- **Dashboard**: Like Vercel's dashboard — KPI numbers in a row, one simple chart below, no decorative elements

## TECH STACK (do not change)

**Backend:** TypeScript, Node.js 20, Express 4, Prisma 5, Socket.io 4
**Database:** PostgreSQL 16
**Cache:** Redis 7
**Frontend:** TypeScript, React 18, Vite, Zustand, Tailwind CSS 3
**DnD:** @dnd-kit/core + @dnd-kit/sortable
**Auth:** JWT (jsonwebtoken) + bcrypt + Passport.js (Google OAuth strategy)
**Validation:** Zod (both backend and frontend)
**Icons:** lucide-react (16–18px only)
**Charts:** recharts (for dashboard, minimal styling)
**HTTP client:** axios (with JWT interceptors)
**Notifications:** react-hot-toast (minimal styling, no gradient toasts)
**Testing:** Jest + Supertest (backend), Vitest (frontend)
**Containerization:** Docker + Docker Compose
**CI/CD:** GitHub Actions

## PROJECT STRUCTURE

Create the exact structure from the PRD section 8. All source files use TypeScript (.ts / .tsx).

## BUILD ORDER (follow this sequence exactly)

### PHASE 1: Infrastructure & Auth

1. Create `docker-compose.yml`:
   - `db`: PostgreSQL 16
   - `redis`: Redis 7 Alpine
   - `backend`: Node.js app
   - `frontend`: Vite dev server (production: nginx)
   - Shared network, persistent volumes, health checks

2. Create `.env.example` with all env vars:
   ```
   DATABASE_URL=postgresql://postgres:postgres@db:5432/flowboard
   REDIS_URL=redis://redis:6379
   JWT_SECRET=your-secret-key
   JWT_REFRESH_SECRET=your-refresh-secret
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   GOOGLE_CALLBACK_URL=http://localhost:3000/api/v1/auth/google/callback
   CORS_ORIGIN=http://localhost:5173
   PORT=3000
   NODE_ENV=development
   ```

3. Create `backend/src/config.ts`:
   - Use Zod to parse and validate all env vars at startup
   - Fail fast with clear error if any required var is missing

4. Create Prisma schema `backend/prisma/schema.prisma`:
   - All models from PRD section 7.3: User, Workspace, WorkspaceMember, Board, Column, Task, Label, TaskLabel, Comment, ActivityLog
   - All relations, indexes, and constraints as specified
   - Use `@default(uuid())` for all IDs
   - Add `@@map()` for snake_case table names

5. Create seed script `backend/prisma/seed.ts`:
   - 2 demo users: admin@flowboard.io, member@flowboard.io (password: password123)
   - 1 demo workspace: "Engineering" with both users
   - 2 demo boards: "Sprint 24" and "Product Roadmap"
   - Default columns per board: To Do, In Progress, Review, Done
   - 8–12 sample tasks spread across columns with varied priorities, assignees, due dates
   - 3 sample labels: Bug (red), Feature (blue), Improvement (green)
   - Configure in package.json: `"prisma": { "seed": "ts-node prisma/seed.ts" }`

6. Backend setup `backend/src/index.ts`:
   - Express app with JSON body parsing, CORS, helmet
   - HTTP server + Socket.io attachment (CORS configured)
   - Mount all route files under `/api/v1/`
   - Global error handler middleware
   - Start server on configurable port

7. Create auth system:
   - `utils/jwt.ts`: generateAccessToken (1h), generateRefreshToken (7d), verifyToken
   - `utils/password.ts`: hashPassword, comparePassword (bcrypt, 12 rounds)
   - `middleware/auth.ts`: extractTokenFromHeader, verifyJWT, attach user to req
   - `middleware/rbac.ts`: `requireRole(...roles)` factory — checks workspace membership role
   - `services/auth.service.ts`: register, login, refreshToken, getProfile, updateProfile, googleAuth
   - `routes/auth.routes.ts`: POST /register, /login, /refresh, GET /google, /google/callback, /me, PATCH /me
   - Google OAuth with Passport.js: google strategy, serialize/deserialize, create-or-link user on callback

8. Create `routes/health.routes.ts`:
   - GET /health → { status: "ok", timestamp }
   - GET /health/ready → check DB + Redis connectivity

9. Create validation middleware:
   - `middleware/validate.ts`: takes a Zod schema, validates req.body/params/query, returns 422 with structured errors on failure
   - `schemas/auth.schema.ts`: registerSchema, loginSchema

10. Write `tests/auth.test.ts`:
    - Register with valid data → 201 + tokens
    - Register duplicate email → 409
    - Login valid → 200 + tokens
    - Login invalid → 401
    - Token refresh → new access token
    - /me with valid token → user profile
    - /me without token → 401

### PHASE 2: Workspaces & Boards

11. Create workspace service and routes:
    - `services/workspace.service.ts`: create (auto-add creator as owner), list (user's workspaces), getById (with member count), update, delete (owner only), addMember, updateMemberRole, removeMember, listMembers
    - `routes/workspace.routes.ts`: all workspace endpoints from PRD
    - `schemas/workspace.schema.ts`: createWorkspace, updateWorkspace, inviteMember, updateRole
    - `utils/slug.ts`: generateSlug (URL-safe, check uniqueness, append random suffix on collision)
    - RBAC checks: only owner can delete, only owner/admin can manage members, all members can view

12. Create board service and routes:
    - `services/board.service.ts`: create (with 4 default columns), list (within workspace), getById (with columns + tasks), update, archive, updateColumns (reorder/rename/add/remove)
    - `routes/board.routes.ts`: all board endpoints
    - `schemas/board.schema.ts`: createBoard, updateBoard, updateColumns
    - When creating a board, auto-create 4 columns: To Do (pos 0), In Progress (pos 1), Review (pos 2), Done (pos 3)

13. Write tests:
    - `tests/workspace.test.ts`: CRUD, member management, RBAC (viewer can't add members, member can't delete workspace), slug generation
    - `tests/board.test.ts`: CRUD, default columns created, column reordering, archive

### PHASE 3: Tasks & Real-Time

14. Create task service and routes:
    - `services/task.service.ts`:
      - create: validate column belongs to board, set position to end of column
      - list: with filters (assignee, priority, label, due date), pagination
      - getById: with comments and activity
      - update: partial update of any field
      - move: change column_id + position, reorder other tasks in both source and target columns
      - delete: with cascade
      - addComment: create comment + activity log entry
      - getComments: chronological list
    - `routes/task.routes.ts`: all task endpoints
    - `schemas/task.schema.ts`: createTask, updateTask, moveTask, createComment
    - Position management: when a task moves, recalculate positions for all tasks in affected columns (use integers with gaps: 0, 1000, 2000 for initial, rebalance when gap < 1)

15. Create activity service:
    - `services/activity.service.ts`: log(taskId, boardId, userId, action, details)
    - Auto-log on: task created, task moved (with from/to columns), task assigned, task completed, priority changed, comment added

16. Create WebSocket system:
    - `websocket/index.ts`:
      - Initialize Socket.io with CORS
      - Auth middleware: extract JWT from handshake, verify, attach user
      - On connection: register event handlers
    - `websocket/boardHandler.ts`:
      - `board:join` → join Socket.io room `board:{boardId}`, verify workspace membership
      - `board:leave` → leave room
      - `task:create` → validate, save to DB, broadcast `task:created` to room (exclude sender)
      - `task:update` → validate, save, broadcast `task:updated`
      - `task:move` → validate, update positions, broadcast `task:moved`
      - `task:delete` → validate, delete, broadcast `task:deleted`
      - All handlers: try/catch with `error` event emission on failure
    - `websocket/presenceHandler.ts`:
      - Track which users are in which board rooms (Redis SET per board)
      - On join: add to SET, broadcast `user:joined` to room
      - On leave/disconnect: remove from SET, broadcast `user:left`
      - `board:presence` → return current SET members

17. Write tests:
    - `tests/task.test.ts`: CRUD, position management, filters, comments, activity logging
    - `tests/websocket.test.ts`: connect with valid JWT, join room, create task broadcasts to other clients, move task broadcasts, unauthorized actions rejected

### PHASE 4: Frontend Core

18. Set up React frontend:
    - Vite + React 18 + TypeScript
    - Install: tailwindcss, @dnd-kit/core, @dnd-kit/sortable, zustand, axios, socket.io-client, lucide-react, recharts, react-hot-toast, react-router-dom
    - Configure Tailwind with the color system from the design rules above
    - `tailwind.config.js`: enable dark mode via `class` strategy

19. Create `frontend/src/index.css`:
    ```css
    @tailwind base;
    @tailwind components;
    @tailwind utilities;

    /* Design tokens — NO decorative styles */
    :root {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      font-size: 14px;
      line-height: 1.5;
    }

    /* Scrollbar styling — thin, subtle */
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #d4d4d8; border-radius: 3px; }
    .dark ::-webkit-scrollbar-thumb { background: #3f3f46; }
    ```
    NOTHING ELSE in this file. No gradients, no animations, no custom components.

20. Create API client `frontend/src/api/client.ts`:
    - Axios instance with `baseURL: '/api/v1'` (proxied by Vite in dev, nginx in prod)
    - Request interceptor: attach JWT from localStorage
    - Response interceptor: on 401, clear token, redirect to /login
    - Typed API functions for every endpoint (workspace, board, task, auth, analytics)

21. Create Zustand stores:
    - `store/authStore.ts`: user, token, login(), logout(), setUser()
    - `store/workspaceStore.ts`: workspaces[], activeWorkspace, setWorkspaces(), setActive()
    - `store/boardStore.ts`: board (with columns + tasks), updateTask(), moveTask(), addTask(), removeTask() — these are used for both HTTP responses AND WebSocket events for optimistic updates

22. Create WebSocket hook `hooks/useSocket.ts`:
    - Connect on mount (with JWT in handshake auth)
    - Auto-reconnect on disconnect (Socket.io handles this)
    - Return: socket instance, isConnected state

23. Create `hooks/useBoard.ts`:
    - Fetch board data via HTTP on mount
    - Join board room via WebSocket
    - Listen for `task:created/updated/moved/deleted` events → update Zustand store
    - Cleanup: leave room on unmount
    - Handle optimistic updates: update store immediately, revert on server error

24. Create shared UI components in `components/ui/`:
    - `Button.tsx`: variants (primary, secondary, ghost, danger), sizes (sm, md). Primary = `bg-zinc-900 text-white`. NO gradients, NO colored shadows
    - `Input.tsx`: `border border-zinc-300 rounded-md px-3 py-1.5 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500`. Clean and simple
    - `Badge.tsx`: size variants, color variants matching the badge system above. ALWAYS 1px border + muted bg
    - `Modal.tsx`: centered overlay with `bg-black/50` backdrop. Modal card: `bg-white rounded-lg border border-zinc-200 shadow-lg`. No glassmorphism
    - `DropdownMenu.tsx`: simple positioned div with `border border-zinc-200 shadow-lg rounded-md bg-white`. Items with `hover:bg-zinc-100`
    - `Avatar.tsx`: circle with user initials (colored bg derived from name hash) or img. 24px–32px max
    - `Spinner.tsx`: simple spinning border, 16px, text-zinc-400

25. Create layout components:
    - `layout/AppLayout.tsx`: flex container — sidebar (240px, fixed) + main content (flex-1, scroll)
    - `layout/Sidebar.tsx`:
      - Workspace switcher at top (dropdown, shows workspace name + avatar)
      - Navigation links: Dashboard, Boards section header
      - Board list under workspace (indented, text-only, active item has `bg-zinc-100` tint)
      - User section at bottom (avatar, name, settings link, sign out)
      - Collapsed state at 768px breakpoint
      - Style: `bg-zinc-50 border-r border-zinc-200` (NO shadow on sidebar)
    - `layout/CommandPalette.tsx`:
      - Opens on `Cmd+K` / `Ctrl+K`
      - Overlay with search input at top
      - Results grouped: Boards, Tasks, Actions
      - Keyboard navigation (up/down arrows, Enter to select)
      - Style: like Linear/Notion command palette — centered, `max-w-lg`, `shadow-lg`, simple borders

26. Create auth pages:
    - `pages/LoginPage.tsx`: centered card (max-w-sm), email + password inputs, login button, "Continue with Google" button (outlined, with Google icon), link to register. **NO background gradients, NO decorative elements. Just a clean white card on a zinc-50 background.**
    - `pages/RegisterPage.tsx`: same layout, name + email + password + confirm password
    - Public routes (redirect to dashboard if authenticated)

27. Create Kanban board:
    - `pages/BoardPage.tsx`: fetches board, renders KanbanBoard, manages WebSocket connection
    - `components/board/KanbanBoard.tsx`:
      - DnD context from @dnd-kit
      - Horizontal flex of Column components
      - DragOverlay for the currently dragged card (subtle shadow allowed on drag overlay ONLY)
      - Sensors: pointer + keyboard for accessibility
    - `components/board/Column.tsx`:
      - Column header: name (text-sm font-medium text-zinc-500), task count, add button (+)
      - Droppable zone with SortableContext
      - Vertical stack of TaskCard components
      - Style: NO background color on columns. Just a vertical group with a subtle `border-r border-zinc-100` separator between columns, or no separator at all (whitespace is enough)
    - `components/board/TaskCard.tsx`:
      - Compact card: title (14px, font-medium), priority indicator (tiny 6px colored dot, not a badge), assignee avatar (20px), due date if set (text-xs text-zinc-400)
      - Style: `bg-white border border-zinc-200 rounded-md px-3 py-2.5`. On hover: `border-zinc-300`. NO shadow. Cursor grab
      - When dragging: add `shadow-md opacity-90` to the DragOverlay clone ONLY (not the source card)
      - Clicking the card opens TaskDetail panel
    - `components/board/TaskDetail.tsx`:
      - Slide-over panel from right (width: 480px, `border-l border-zinc-200`)
      - NOT a modal — it's a side panel that overlays the board
      - Title: editable inline (click to edit, blur to save)
      - Fields displayed as inline key-value rows (like Notion properties):
        ```
        Status      │ In Progress (dropdown)
        Priority    │ High (dropdown)
        Assignee    │ John Doe (dropdown with avatar)
        Due date    │ Jul 15, 2026 (date picker)
        Labels      │ Bug, Feature (multi-select)
        ```
      - Description: markdown textarea (simple, no rich editor)
      - Comments section below
      - Activity log at bottom (collapsible)
      - Close button (X) top right
    - `components/board/NewTaskModal.tsx`:
      - Opens on "+" click or `N` keyboard shortcut
      - Simple modal: title input (autofocused), column dropdown (pre-selected to current column), priority dropdown, assignee dropdown, optional due date
      - Submit creates task via API + WebSocket
    - `components/board/BoardFilters.tsx`:
      - Horizontal filter bar above the board
      - Filter by: assignee (avatar dropdown), priority (badge dropdown), label (multi-select)
      - Search input (icon + text)
      - Style: compact, inline, no decorative borders. Just `gap-2 flex items-center`

28. Create dashboard:
    - `pages/DashboardPage.tsx`:
      - Workspace name at top (text-xl font-medium)
      - Stats row: 4 cards in a grid — Tasks completed (this week), Overdue, In Progress, Total
        Each card: just a number (text-2xl font-medium) + label (text-sm text-zinc-500). NO icons, NO colored backgrounds, NO decorative borders. Just `border border-zinc-200 rounded-md p-4`
      - Completion chart below: recharts BarChart, monochrome (zinc-800 bars), minimal grid lines, no legend (just axis labels)
      - Board progress: list of boards with inline progress bars (thin, 4px height, zinc-200 track, zinc-800 fill)
      - Assignee breakdown: simple table (avatar + name + task count + completed %). NO colored charts for this section
    - Style the recharts chart to match:
      ```tsx
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#71717a' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 12, fill: '#71717a' }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ border: '1px solid #e4e4e7', borderRadius: 6, fontSize: 13 }} />
          <Bar dataKey="completed" fill="#18181b" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      ```

29. Create workspace settings:
    - `pages/SettingsPage.tsx`:
      - Workspace name + description edit
      - Member list with role dropdowns
      - Invite form (email input + role selector + invite button)
      - Danger zone: delete workspace (red text, confirmation modal)
    - Style: grouped sections like Apple Settings. Each section has a text-sm text-zinc-500 label, then the content below. Separated by `border-b border-zinc-100` dividers

30. Wire up routing in `App.tsx`:
    - Public: /login, /register
    - Protected: /dashboard, /boards/:id, /settings
    - Redirect / → /dashboard
    - 404 → redirect to /dashboard
    - `ProtectedRoute` wrapper: redirect to /login if no token
    - `AppLayout` wraps all protected routes (sidebar + content)

### PHASE 5: Polish & Analytics

31. Create workspace analytics endpoint and wire to dashboard:
    - `services/analytics.service.ts`:
      - `getWorkspaceDashboard(workspaceId)`: tasks completed this week, overdue count, in-progress count, total tasks, tasks completed per day (last 30 days), per-board progress (% done), per-assignee breakdown (task count, completed count)
      - Use PostgreSQL aggregate queries with window functions where appropriate
      - Cache results in Redis (60s TTL) for performance
    - `routes/analytics.routes.ts`: GET /workspaces/:id/dashboard

32. Add `react-hot-toast`:
    - Toaster in App.tsx with minimal styling: `{ style: { fontSize: '13px', borderRadius: '6px', border: '1px solid #e4e4e7' } }`
    - Success/error toasts on: task create/update/delete, board create, member invite, settings save
    - NO gradient toasts, NO colored backgrounds. Default white with border

33. Implement keyboard shortcuts:
    - `N` → open NewTaskModal (when not in an input)
    - `E` → open TaskDetail for focused/hovered task
    - `Cmd+K` → CommandPalette
    - `Escape` → close any open panel/modal
    - Use a global keyboard event listener in AppLayout

34. Add online presence to board:
    - Small avatar stack (max 3 + "+N") in board header
    - 8px green dot on avatars of online users
    - Uses `usePresence` hook connected to WebSocket

### PHASE 6: DevOps & Documentation

35. Create `backend/Dockerfile`:
    - Multi-stage: install deps → build TypeScript → production image (node:20-alpine)
    - Non-root user, health check, expose port 3000

36. Create `frontend/Dockerfile`:
    - Multi-stage: install deps → Vite build → nginx:alpine
    - `frontend/nginx.conf`: SPA routing (try_files), /api proxy to backend, gzip, cache headers

37. Optimize `docker-compose.yml`:
    - Health checks for all services
    - Restart policies (unless-stopped)
    - env_file references
    - Proper dependency ordering

38. Create `.github/workflows/ci.yml`:
    - `backend-test`: jest with PostgreSQL + Redis services, npm cache
    - `frontend-build`: install + build, npm cache
    - `docker-build`: smoke test building images

39. Write comprehensive `README.md`:
    - Project description (one paragraph)
    - Tech stack table
    - Features with checkmarks
    - Architecture diagram (ASCII)
    - Prerequisites (Docker, optionally Google OAuth credentials)
    - Quick start: `docker-compose up --build` + `npx prisma db seed`
    - Screenshots section
    - API endpoint table
    - WebSocket events documentation
    - Environment variables table
    - Testing instructions
    - Deployment guide
    - License (MIT)

## QUALITY REQUIREMENTS

### Backend:
- TypeScript strict mode (`strict: true` in tsconfig)
- All functions have explicit return types
- Zod validation on every API input
- Proper HTTP status codes: 200/201/204 for success, 400/401/403/404/409/422/429/500 for errors
- Structured error responses: `{ error: { code: "VALIDATION_ERROR", message: "...", details: [...] } }`
- Async error handling: use express-async-errors or try-catch wrapper
- Logging: use `pino` for structured JSON logs (not console.log)
- Database transactions for multi-step operations (task move + position recalculation)
- Input sanitization (no XSS via task titles/descriptions)

### Frontend:
- TypeScript strict mode
- All API responses typed with interfaces matching backend schemas
- Error boundaries on route level
- Loading skeletons (not spinners) for initial page loads — use zinc-200 animated pulse blocks
- Empty states with helpful messages: "No tasks yet. Press N to create your first task."
- Optimistic updates with rollback on every mutating action
- `react-hot-toast` for all user-facing feedback (no alert(), no console.error())
- No `any` types anywhere

### Design (enforce on every component):
- Run the "would a Linear designer approve this?" test on every component
- Screenshot the UI in both light and dark mode before considering a page done
- If any element has a gradient, glow, or shadow (except dropdown/modal shadow-lg), remove it
- If any icon is > 18px, shrink it
- If any border-radius is > 8px, reduce it
- If any text uses a color that isn't zinc-X00 or blue-X00, question why

## FINAL CHECKLIST

- [ ] `docker-compose up --build` starts all services
- [ ] `npx prisma db seed` creates demo data
- [ ] Register + login works (email/password)
- [ ] Google OAuth works (if credentials configured)
- [ ] Create workspace, invite member, assign roles
- [ ] Create board with default columns
- [ ] Create tasks, drag-and-drop between columns
- [ ] Real-time sync: open 2 browser tabs, changes in one appear instantly in the other
- [ ] Task detail panel: edit title, priority, assignee, description inline
- [ ] Comments and activity log work
- [ ] Dashboard shows correct metrics
- [ ] Command palette (Cmd+K) searches boards and tasks
- [ ] Keyboard shortcuts (N, E, Escape) work
- [ ] Online presence shows in board header
- [ ] Light mode and dark mode both look clean
- [ ] UI passes the "not AI-generated" test: no gradients, no glows, no oversized icons, no purple-blue schemes
- [ ] All backend tests pass with 80%+ coverage
- [ ] CI pipeline passes
- [ ] README is comprehensive
- [ ] No `any` types, no console.log, no hardcoded secrets
