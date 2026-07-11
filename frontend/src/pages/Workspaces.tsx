import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { Plus, Loader2, Users, Kanban } from 'lucide-react';

export default function Workspaces() {
  const navigate = useNavigate();
  const { workspaces, fetchWorkspaces, createWorkspace, setCurrentWorkspace, isLoading } =
    useWorkspaceStore();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const ws = await createWorkspace(name.trim());
      setCurrentWorkspace(ws);
      navigate(`/workspaces/${ws.id}`);
    } finally {
      setCreating(false);
      setShowCreate(false);
      setName('');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Workspaces</h1>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage your teams and projects
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          New Workspace
        </button>
      </div>

      {/* Create Dialog */}
      {showCreate && (
        <div className="card mb-6 animate-fade-in">
          <form onSubmit={handleCreate} className="flex items-end gap-3">
            <div className="flex-1">
              <label htmlFor="ws-name" className="input-label">Workspace name</label>
              <input
                id="ws-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Engineering"
                required
                autoFocus
                className="w-full"
              />
            </div>
            <button type="submit" disabled={creating} className="btn-primary h-[38px]">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
            </button>
            <button
              type="button"
              onClick={() => { setShowCreate(false); setName(''); }}
              className="btn-secondary h-[38px]"
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Workspace List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-5 h-5 animate-spin text-text-tertiary" />
        </div>
      ) : workspaces.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-text-secondary">No workspaces yet</p>
          <p className="text-sm text-text-tertiary mt-1">Create one to get started</p>
        </div>
      ) : (
        <div className="space-y-2">
          {workspaces.map((ws) => (
            <button
              key={ws.id}
              onClick={() => {
                setCurrentWorkspace(ws);
                navigate(`/workspaces/${ws.id}`);
              }}
              className="w-full text-left card hover:border-border-hover transition-colors group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-text-primary group-hover:text-accent transition-colors">
                    {ws.name}
                  </h2>
                  {ws.description && (
                    <p className="text-2xs text-text-tertiary mt-0.5 truncate max-w-md">
                      {ws.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-4 text-text-tertiary">
                  <span className="flex items-center gap-1 text-2xs">
                    <Users className="w-3.5 h-3.5" />
                    {ws._count?.members ?? 0}
                  </span>
                  <span className="flex items-center gap-1 text-2xs">
                    <Kanban className="w-3.5 h-3.5" />
                    {ws._count?.boards ?? 0}
                  </span>
                  <span className="badge bg-bg-surface-active text-text-secondary">
                    {ws.role}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
