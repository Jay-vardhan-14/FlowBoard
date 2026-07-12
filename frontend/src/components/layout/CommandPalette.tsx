import { useEffect, useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, LayoutGrid, FolderKanban, CheckSquare, Users } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useBoardStore } from '../../stores/boardStore';

export default function CommandPalette({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const { currentWorkspace, workspaces, members } = useWorkspaceStore();
  const { boards, columns } = useBoardStore();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
    }
  }, [isOpen]);

  // Aggregate all tasks from board columns
  const allTasks = useMemo(() => {
    return columns.flatMap((col) => (col.tasks || []).map((t) => ({ ...t, columnName: col.name })));
  }, [columns]);

  if (!isOpen) return null;

  const lowerQuery = query.toLowerCase();

  const filteredBoards = currentWorkspace
    ? boards.filter((b) => b.name.toLowerCase().includes(lowerQuery))
    : [];

  const filteredWorkspaces = workspaces.filter((w) =>
    w.name.toLowerCase().includes(lowerQuery)
  );

  const filteredTasks = query
    ? allTasks.filter((t) => t.title.toLowerCase().includes(lowerQuery))
    : [];

  const filteredMembers = query
    ? members.filter(
        (m) =>
          m.user.fullName.toLowerCase().includes(lowerQuery) ||
          m.user.email.toLowerCase().includes(lowerQuery)
      )
    : [];

  const handleAction = (callback: () => void) => {
    callback();
    onClose();
  };

  const hasResults =
    filteredBoards.length > 0 ||
    filteredWorkspaces.length > 0 ||
    filteredTasks.length > 0 ||
    filteredMembers.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] bg-black/40">
      <div 
        className="fixed inset-0" 
        onClick={onClose} 
      />
      <div className="relative w-full max-w-lg bg-bg-surface rounded-lg border border-border shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center px-4 py-3 border-b border-border">
          <Search className="w-5 h-5 text-text-tertiary mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-text-primary text-sm placeholder:text-text-tertiary"
            placeholder="Search boards, tasks, members…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="hidden sm:inline-block text-2xs px-1.5 py-0.5 rounded bg-bg border border-border text-text-tertiary">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {query === '' && (
            <div className="px-3 py-2 text-xs font-medium text-text-tertiary">
              Suggestions
            </div>
          )}

          {/* Boards */}
          {filteredBoards.length > 0 && (
            <div className="mb-3">
              <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary flex items-center gap-1.5">
                <LayoutGrid className="w-3 h-3" /> Boards
              </div>
              {filteredBoards.slice(0, 8).map((board) => (
                <button
                  key={board.id}
                  onClick={() => handleAction(() => navigate(`/boards/${board.id}`))}
                  className="w-full flex items-center px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-surface-hover rounded"
                >
                  <span className="truncate">{board.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Tasks (FR-37) */}
          {filteredTasks.length > 0 && (
            <div className="mb-3">
              <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary flex items-center gap-1.5">
                <CheckSquare className="w-3 h-3" /> Tasks
              </div>
              {filteredTasks.slice(0, 8).map((task) => (
                <button
                  key={task.id}
                  onClick={() => handleAction(() => navigate(`/boards/${task.boardId}`))}
                  className="w-full flex items-center justify-between px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-surface-hover rounded"
                >
                  <span className="truncate">{task.title}</span>
                  <span className="text-2xs text-text-tertiary ml-2 shrink-0">{task.columnName}</span>
                </button>
              ))}
            </div>
          )}

          {/* Team Members (FR-37) */}
          {filteredMembers.length > 0 && (
            <div className="mb-3">
              <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary flex items-center gap-1.5">
                <Users className="w-3 h-3" /> Members
              </div>
              {filteredMembers.slice(0, 8).map((m) => (
                <div
                  key={m.id}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-text-secondary rounded"
                >
                  <div className="w-6 h-6 rounded-full bg-accent-muted flex items-center justify-center text-[10px] font-medium text-accent shrink-0">
                    {m.user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-text-primary truncate block">{m.user.fullName}</span>
                    <span className="text-2xs text-text-tertiary truncate block">{m.user.email}</span>
                  </div>
                  <span className="text-2xs text-text-tertiary capitalize shrink-0">{m.role}</span>
                </div>
              ))}
            </div>
          )}

          {/* Workspaces */}
          {filteredWorkspaces.length > 0 && (
            <div className="mb-3">
              <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary flex items-center gap-1.5">
                <FolderKanban className="w-3 h-3" /> Workspaces
              </div>
              {filteredWorkspaces.map((ws) => (
                <button
                  key={ws.id}
                  onClick={() => handleAction(() => navigate(`/workspaces/${ws.id}`))}
                  className="w-full flex items-center px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-surface-hover rounded"
                >
                  <span className="truncate">{ws.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* No results */}
          {query && !hasResults && (
            <div className="px-3 py-6 text-center text-sm text-text-tertiary">
              No results for &ldquo;{query}&rdquo;
            </div>
          )}

          {/* Quick Actions */}
          <div className="mb-3 border-t border-border mt-1 pt-2">
            <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary">
              Actions
            </div>
            {currentWorkspace && (
              <button
                onClick={() => handleAction(() => navigate(`/workspaces/${currentWorkspace.id}`))}
                className="w-full flex items-center px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-surface-hover rounded"
              >
                Go to Dashboard
              </button>
            )}
            <button
              onClick={() => handleAction(() => navigate('/workspaces'))}
              className="w-full flex items-center px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-surface-hover rounded"
            >
              Switch Workspace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
