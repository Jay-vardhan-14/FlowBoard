import { create } from 'zustand';
import api from '../lib/api';
import type { Board, Column, Task, PresenceUser } from '../types';

interface BoardState {
  boards: Board[];
  currentBoard: Board | null;
  columns: Column[];
  presence: PresenceUser[];
  isLoading: boolean;
  filters: {
    assigneeId: string | null;
    priority: string | null;
    searchQuery: string;
    labelId: string | null;
    dueDateRange: string | null;
  };

  fetchBoards: (workspaceId: string) => Promise<void>;
  fetchBoard: (boardId: string) => Promise<void>;
  createBoard: (workspaceId: string, name: string, color?: string) => Promise<Board>;

  // Task operations (optimistic)
  createTask: (boardId: string, data: Record<string, unknown>) => Promise<Task>;
  updateTask: (taskId: string, data: Record<string, unknown>) => Promise<Task>;
  moveTask: (taskId: string, columnId: string, position: number) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;

  // WebSocket sync
  onTaskCreated: (task: Task) => void;
  onTaskUpdated: (task: Task) => void;
  onTaskMoved: (data: { task: Task; previousColumnId: string }) => void;
  onTaskDeleted: (data: { taskId: string; columnId: string }) => void;
  setPresence: (users: PresenceUser[]) => void;

  setCurrentBoard: (board: Board | null) => void;
  setFilter: (key: keyof BoardState['filters'], value: string | null) => void;
  clearFilters: () => void;
}

export const useBoardStore = create<BoardState>((set, get) => ({
  boards: [],
  currentBoard: null,
  columns: [],
  presence: [],
  isLoading: false,
  filters: {
    assigneeId: null,
    priority: null,
    searchQuery: '',
    labelId: null,
    dueDateRange: null,
  },

  fetchBoards: async (workspaceId) => {
    set({ isLoading: true });
    try {
      const res = await api.get(`/workspaces/${workspaceId}/boards`);
      set({ boards: res.data.boards, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchBoard: async (boardId) => {
    set({ isLoading: true });
    try {
      const res = await api.get(`/boards/${boardId}`);
      const board = res.data.board;
      set({
        currentBoard: board,
        columns: board.columns || [],
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  createBoard: async (workspaceId, name, color) => {
    const res = await api.post(`/workspaces/${workspaceId}/boards`, { name, color });
    const board = res.data.board;
    set({ boards: [...get().boards, board] });
    return board;
  },

  createTask: async (boardId, data) => {
    const res = await api.post(`/boards/${boardId}/tasks`, data);
    return res.data.task;
  },

  updateTask: async (taskId, data) => {
    const res = await api.patch(`/tasks/${taskId}`, data);
    return res.data.task;
  },

  moveTask: async (taskId, columnId, position) => {
    await api.patch(`/tasks/${taskId}/move`, { columnId, position });
  },

  deleteTask: async (taskId) => {
    await api.delete(`/tasks/${taskId}`);
  },

  // --- WebSocket sync handlers ---

  onTaskCreated: (task) => {
    set((state) => {
      const columns = state.columns.map((col) => {
        if (col.id === task.columnId) {
          return {
            ...col,
            tasks: [...(col.tasks || []), task].sort((a, b) => a.position - b.position),
          };
        }
        return col;
      });
      return { columns };
    });
  },

  onTaskUpdated: (task) => {
    set((state) => {
      const columns = state.columns.map((col) => ({
        ...col,
        tasks: (col.tasks || []).map((t) => (t.id === task.id ? task : t)),
      }));
      return { columns };
    });
  },

  onTaskMoved: ({ task, previousColumnId }) => {
    set((state) => {
      const columns = state.columns.map((col) => {
        if (col.id === previousColumnId) {
          return {
            ...col,
            tasks: (col.tasks || []).filter((t) => t.id !== task.id),
          };
        }
        if (col.id === task.columnId) {
          const tasks = [...(col.tasks || []).filter((t) => t.id !== task.id), task];
          return {
            ...col,
            tasks: tasks.sort((a, b) => a.position - b.position),
          };
        }
        return col;
      });
      return { columns };
    });
  },

  onTaskDeleted: ({ taskId, columnId }) => {
    set((state) => {
      const columns = state.columns.map((col) => {
        if (col.id === columnId) {
          return {
            ...col,
            tasks: (col.tasks || []).filter((t) => t.id !== taskId),
          };
        }
        return col;
      });
      return { columns };
    });
  },

  setPresence: (users) => set({ presence: users }),
  setCurrentBoard: (board) => set({ currentBoard: board }),
  setFilter: (key, value) =>
    set((state) => ({ filters: { ...state.filters, [key]: value } })),
  clearFilters: () =>
    set({ filters: { assigneeId: null, priority: null, searchQuery: '', labelId: null, dueDateRange: null } }),
}));
