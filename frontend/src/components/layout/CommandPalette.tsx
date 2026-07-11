import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useBoardStore } from '../../stores/boardStore';

export default function CommandPalette({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const { currentWorkspace, workspaces } = useWorkspaceStore();
  const { boards } = useBoardStore();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredBoards = currentWorkspace
    ? boards.filter((b) => b.name.toLowerCase().includes(query.toLowerCase()))
    : [];

  const filteredWorkspaces = workspaces.filter((w) =>
    w.name.toLowerCase().includes(query.toLowerCase())
  );

  const handleAction = (callback: () => void) => {
    callback();
    onClose();
  };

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
            placeholder="Type a command or search..."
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

          {currentWorkspace && filteredBoards.length > 0 && (
            <div className="mb-4">
              <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary">
                Boards
              </div>
              {filteredBoards.map((board) => (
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

          {filteredWorkspaces.length > 0 && (
            <div className="mb-4">
              <div className="px-3 py-1.5 text-xs font-medium text-text-tertiary">
                Workspaces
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

          <div className="mb-4">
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
