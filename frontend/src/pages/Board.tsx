import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBoardStore } from '../stores/boardStore';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useSocket } from '../hooks/useSocket';
import KanbanBoard from '../components/board/KanbanBoard';
import TaskDetail from '../components/board/TaskDetail';
import CreateTaskModal from '../components/board/CreateTaskModal';
import BoardFilters from '../components/board/BoardFilters';
import type { Task } from '../types';
import { ArrowLeft, Loader2, Users } from 'lucide-react';

export default function Board() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentBoard, fetchBoard, presence, isLoading } = useBoardStore();
  const { fetchMembers } = useWorkspaceStore();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createColumnId, setCreateColumnId] = useState<string | null>(null);

  // Connect WebSocket for real-time sync
  useSocket(id);

  useEffect(() => {
    if (id) {
      fetchBoard(id);
    }
  }, [id, fetchBoard]);

  useEffect(() => {
    if (currentBoard?.workspaceId) {
      fetchMembers(currentBoard.workspaceId);
    }
  }, [currentBoard?.workspaceId, fetchMembers]);

  useEffect(() => {
    const handleNewTask = () => {
      if (currentBoard?.columns && currentBoard.columns.length > 0) {
        setCreateColumnId(currentBoard.columns[0].id);
      }
    };
    window.addEventListener('open-new-task', handleNewTask);
    return () => window.removeEventListener('open-new-task', handleNewTask);
  }, [currentBoard]);

  if (isLoading || !currentBoard) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-5 h-5 animate-spin text-text-tertiary" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Board Header */}
      <div className="px-5 py-3 border-b border-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="btn-ghost p-1.5 text-text-tertiary"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2.5">
            {currentBoard.color && (
              <div
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: currentBoard.color }}
              />
            )}
            <h1 className="text-sm font-semibold text-text-primary">
              {currentBoard.name}
            </h1>
          </div>
        </div>

        {/* Presence */}
        {presence.length > 0 && (
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-text-tertiary" />
            <div className="flex -space-x-1.5">
              {presence.slice(0, 5).map((p) => (
                <div
                  key={p.userId}
                  className="w-6 h-6 rounded-full bg-bg-surface-active border-2 border-bg
                    flex items-center justify-center text-[9px] font-medium text-text-secondary"
                  title={p.email}
                >
                  {p.email.charAt(0).toUpperCase()}
                </div>
              ))}
              {presence.length > 5 && (
                <div className="w-6 h-6 rounded-full bg-bg-surface-active border-2 border-bg
                  flex items-center justify-center text-[9px] font-medium text-text-tertiary">
                  +{presence.length - 5}
                </div>
              )}
            </div>
            <span className="text-2xs text-text-tertiary">
              {presence.length} online
            </span>
          </div>
        )}
      </div>

      {/* Kanban Board */}
      <div className="flex-1 flex flex-col overflow-hidden pt-4 px-4">
        <BoardFilters />
        <div className="flex-1 overflow-hidden -mx-4">
          <KanbanBoard
            onTaskClick={(task) => setSelectedTask(task)}
            onAddTask={(columnId) => setCreateColumnId(columnId)}
          />
        </div>
      </div>

      {/* Task Detail Panel */}
      {selectedTask && (
        <TaskDetail
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
        />
      )}

      {/* Create Task Modal */}
      {createColumnId && id && (
        <CreateTaskModal
          boardId={id}
          columnId={createColumnId}
          onClose={() => setCreateColumnId(null)}
        />
      )}
    </div>
  );
}
