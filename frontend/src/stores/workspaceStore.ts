import { create } from 'zustand';
import api from '../lib/api';
import type { Workspace, WorkspaceMember } from '../types';

interface WorkspaceState {
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  members: WorkspaceMember[];
  isLoading: boolean;

  fetchWorkspaces: () => Promise<void>;
  fetchWorkspace: (id: string) => Promise<void>;
  createWorkspace: (name: string, description?: string) => Promise<Workspace>;
  fetchMembers: (workspaceId: string) => Promise<void>;
  inviteMember: (workspaceId: string, email: string, role: string) => Promise<void>;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: [],
  currentWorkspace: null,
  members: [],
  isLoading: false,

  fetchWorkspaces: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get('/workspaces');
      set({ workspaces: res.data.workspaces, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchWorkspace: async (id) => {
    const res = await api.get(`/workspaces/${id}`);
    set({ currentWorkspace: res.data.workspace });
  },

  createWorkspace: async (name, description) => {
    const res = await api.post('/workspaces', { name, description });
    const workspace = res.data.workspace;
    set({ workspaces: [...get().workspaces, workspace] });
    return workspace;
  },

  fetchMembers: async (workspaceId) => {
    const res = await api.get(`/workspaces/${workspaceId}/members`);
    set({ members: res.data.members });
  },

  inviteMember: async (workspaceId, email, role) => {
    const res = await api.post(`/workspaces/${workspaceId}/members`, { email, role });
    set({ members: [...get().members, res.data.member] });
  },

  setCurrentWorkspace: (workspace) => set({ currentWorkspace: workspace }),
}));
