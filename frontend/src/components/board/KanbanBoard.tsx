import { useState, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useBoardStore } from '../../stores/boardStore';
import KanbanColumn from './KanbanColumn';
import TaskCard from './TaskCard';
import type { Task } from '../../types';

interface KanbanBoardProps {
  onTaskClick: (task: Task) => void;
  onAddTask: (columnId: string) => void;
}

export default function KanbanBoard({ onTaskClick, onAddTask }: KanbanBoardProps) {
  const { columns, filters, moveTask } = useBoardStore();
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  // Filter tasks for display
  const displayColumns = columns.map(col => ({
    ...col,
    tasks: (col.tasks || []).filter(task => {
      if (filters.assigneeId && task.assigneeId !== filters.assigneeId) return false;
      if (filters.priority && task.priority !== filters.priority) return false;
      if (filters.searchQuery && !task.title.toLowerCase().includes(filters.searchQuery.toLowerCase())) return false;
      // Label filter (FR-24)
      if (filters.labelId && !(task.labels || []).some((tl) => tl.label.id === filters.labelId)) return false;
      // Due date filter (FR-24)
      if (filters.dueDateRange) {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const endOfToday = new Date(startOfToday.getTime() + 86400000);
        const endOfWeek = new Date(startOfToday.getTime() + 7 * 86400000);
        const due = task.dueDate ? new Date(task.dueDate) : null;
        switch (filters.dueDateRange) {
          case 'overdue':
            if (!due || due >= startOfToday) return false;
            break;
          case 'today':
            if (!due || due < startOfToday || due >= endOfToday) return false;
            break;
          case 'this_week':
            if (!due || due < startOfToday || due >= endOfWeek) return false;
            break;
          case 'no_date':
            if (due) return false;
            break;
        }
      }
      return true;
    })
  }));

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    const task = active.data.current?.task as Task | undefined;
    if (task) {
      setActiveTask(task);
    }
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeData = active.data.current;
    const overData = over.data.current;

    if (!activeData || activeData.type !== 'task') return;

    const activeTask = activeData.task as Task;
    const activeColumnId = activeTask.columnId;

    // Determine target column
    let overColumnId: string;
    if (overData?.type === 'column') {
      overColumnId = over.id as string;
    } else if (overData?.type === 'task') {
      overColumnId = (overData.task as Task).columnId;
    } else {
      return;
    }

    // Cross-column move: update the column state optimistically
    if (activeColumnId !== overColumnId) {
      useBoardStore.setState((state) => {
        const sourceCol = state.columns.find((c) => c.id === activeColumnId);
        const destCol = state.columns.find((c) => c.id === overColumnId);
        if (!sourceCol || !destCol) return state;

        const sourceTasks = [...(sourceCol.tasks || [])];
        const destTasks = [...(destCol.tasks || [])];

        const taskIndex = sourceTasks.findIndex((t) => t.id === activeTask.id);
        if (taskIndex === -1) return state;

        const [movedTask] = sourceTasks.splice(taskIndex, 1);
        movedTask.columnId = overColumnId;

        // Find insert index
        let overIndex = destTasks.length;
        if (overData?.type === 'task') {
          overIndex = destTasks.findIndex((t) => t.id === over.id);
          if (overIndex === -1) overIndex = destTasks.length;
        }

        destTasks.splice(overIndex, 0, movedTask);

        return {
          columns: state.columns.map((col) => {
            if (col.id === activeColumnId) return { ...col, tasks: sourceTasks };
            if (col.id === overColumnId) return { ...col, tasks: destTasks };
            return col;
          }),
        };
      });
    }
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveTask(null);

      if (!over) return;

      const activeData = active.data.current;
      if (!activeData || activeData.type !== 'task') return;

      const overData = over.data.current;
      const activeTaskData = activeData.task as Task;

      // Determine the column and position
      let targetColumnId: string;
      if (overData?.type === 'column') {
        targetColumnId = over.id as string;
      } else if (overData?.type === 'task') {
        targetColumnId = (overData.task as Task).columnId;
      } else {
        targetColumnId = activeTaskData.columnId;
      }

      // Find position in the target column
      const targetColumn = columns.find((c) => c.id === targetColumnId);
      if (!targetColumn) return;

      const targetTasks = targetColumn.tasks || [];
      let position: number;

      if (overData?.type === 'task' && over.id !== active.id) {
        position = targetTasks.findIndex((t) => t.id === over.id);
        if (position === -1) position = targetTasks.length;
      } else if (overData?.type === 'column') {
        position = targetTasks.length;
      } else {
        // Same column reorder
        const oldIndex = targetTasks.findIndex((t) => t.id === active.id);
        const newIndex = targetTasks.findIndex((t) => t.id === over.id);
        if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
          useBoardStore.setState((state) => ({
            columns: state.columns.map((col) => {
              if (col.id === targetColumnId) {
                return {
                  ...col,
                  tasks: arrayMove(col.tasks || [], oldIndex, newIndex),
                };
              }
              return col;
            }),
          }));
          position = newIndex;
        } else {
          return;
        }
      }

      // Persist to backend
      try {
        await moveTask(activeTaskData.id, targetColumnId, position);
      } catch {
        // Revert by re-fetching
        useBoardStore.getState().fetchBoard(activeTaskData.boardId);
      }
    },
    [columns, moveTask]
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 h-full overflow-x-auto p-4">
        {displayColumns.map((col) => (
          <KanbanColumn
            key={col.id}
            column={col}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="w-[280px] rotate-2 opacity-90">
            <TaskCard task={activeTask} onClick={() => {}} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
