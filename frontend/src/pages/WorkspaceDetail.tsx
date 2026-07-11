import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useBoardStore } from '../stores/boardStore';
import { Plus, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const BOARD_COLORS = [
  '#3B82F6', '#8B5CF6', '#EC4899', '#EF4444',
  '#F59E0B', '#22C55E', '#06B6D4', '#6366F1',
];

export default function WorkspaceDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { fetchWorkspace, currentWorkspace } = useWorkspaceStore();
  const { boards, fetchBoards, createBoard, isLoading } = useBoardStore();
  const [showCreate, setShowCreate] = useState(false);
  const [boardName, setBoardName] = useState('');
  const [boardColor, setBoardColor] = useState(BOARD_COLORS[0]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (id) {
      fetchWorkspace(id);
      fetchBoards(id);
    }
  }, [id, fetchWorkspace, fetchBoards]);

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !boardName.trim()) return;
    setCreating(true);
    try {
      const board = await createBoard(id, boardName.trim(), boardColor);
      toast.success('Board created');
      navigate(`/boards/${board.id}`);
    } catch {
      toast.error('Failed to create board');
    } finally {
      setCreating(false);
      setShowCreate(false);
      setBoardName('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">
            {currentWorkspace?.name || 'Workspace'}
          </h1>
          <p className="text-sm text-text-secondary mt-0.5">
            {boards.length} board{boards.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          New Board
        </button>
      </div>

      {/* Create Board */}
      {showCreate && (
        <div className="card mb-6 animate-fade-in">
          <form onSubmit={handleCreateBoard}>
            <div className="mb-3">
              <label htmlFor="board-name" className="input-label">Board name</label>
              <input
                id="board-name"
                type="text"
                value={boardName}
                onChange={(e) => setBoardName(e.target.value)}
                placeholder="e.g. Sprint 42"
                required
                autoFocus
                className="w-full"
              />
            </div>
            <div className="mb-4">
              <label className="input-label">Color</label>
              <div className="flex gap-2">
                {BOARD_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setBoardColor(c)}
                    className={`w-7 h-7 rounded-full transition-all
                      ${c === boardColor
                        ? 'ring-2 ring-offset-2 ring-offset-bg ring-accent scale-110'
                        : 'hover:scale-105'
                      }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={creating} className="btn-primary">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Board'}
              </button>
              <button
                type="button"
                onClick={() => { setShowCreate(false); setBoardName(''); }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Board Grid */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-5 h-5 animate-spin text-text-tertiary" />
        </div>
      ) : boards.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-text-secondary">No boards yet</p>
          <p className="text-sm text-text-tertiary mt-1">Create a board to start tracking tasks</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {boards.map((board) => (
            <button
              key={board.id}
              onClick={() => navigate(`/boards/${board.id}`)}
              className="text-left card hover:border-border-hover transition-all group"
            >
              {/* Color bar */}
              <div
                className="w-full h-1 rounded-full mb-3"
                style={{ backgroundColor: board.color || '#3B82F6' }}
              />
              <h3 className="text-sm font-medium text-text-primary group-hover:text-accent transition-colors">
                {board.name}
              </h3>
              {board.description && (
                <p className="text-2xs text-text-tertiary mt-1 line-clamp-2">{board.description}</p>
              )}
              <p className="text-2xs text-text-tertiary mt-2">
                {board._count?.tasks ?? 0} tasks
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
