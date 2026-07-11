// --- User ---
export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  authProvider: string;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

// --- Workspace ---
export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  ownerId: string;
  role?: string;
  createdAt: string;
  updatedAt: string;
  _count?: { members: number; boards: number };
}

export interface WorkspaceMember {
  id: string;
  role: string;
  joinedAt: string;
  user: Pick<User, 'id' | 'email' | 'fullName' | 'avatarUrl'>;
}

// --- Board ---
export interface Board {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  color: string | null;
  isArchived: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
  columns?: Column[];
  _count?: { tasks: number };
}

export interface Column {
  id: string;
  boardId: string;
  name: string;
  position: number;
  tasks?: Task[];
}

// --- Task ---
export interface Task {
  id: string;
  boardId: string;
  columnId: string;
  title: string;
  description: string | null;
  priority: Priority;
  assigneeId: string | null;
  dueDate: string | null;
  position: number;
  createdById: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: Pick<User, 'id' | 'email' | 'fullName' | 'avatarUrl'> | null;
  createdBy?: Pick<User, 'id' | 'email' | 'fullName' | 'avatarUrl'>;
  labels?: TaskLabel[];
  comments?: Comment[];
  _count?: { comments: number };
}

export type Priority = 'none' | 'low' | 'medium' | 'high' | 'urgent';

export interface TaskLabel {
  label: Label;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

// --- Comment ---
export interface Comment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  user: Pick<User, 'id' | 'email' | 'fullName' | 'avatarUrl'>;
}

// --- Activity ---
export interface Activity {
  id: string;
  userId: string;
  action: string;
  taskId: string | null;
  boardId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
  user: Pick<User, 'id' | 'email' | 'fullName' | 'avatarUrl'>;
  task?: { id: string; title: string } | null;
}

// --- Presence ---
export interface PresenceUser {
  userId: string;
  email: string;
  joinedAt: number;
}
