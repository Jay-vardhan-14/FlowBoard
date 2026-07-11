import type { Column as ColumnType, Task } from '../../types';
import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import TaskCard from './TaskCard';
import { Plus } from 'lucide-react';

interface ColumnProps {
  column: ColumnType;
  onTaskClick: (task: Task) => void;
  onAddTask: (columnId: string) => void;
}

export default function KanbanColumn({ column, onTaskClick, onAddTask }: ColumnProps) {
  const tasks = column.tasks || [];

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: 'column', column },
  });

  return (
    <div className="flex flex-col w-[280px] shrink-0">
      {/* Column Header */}
      <div className="flex items-center justify-between px-1 mb-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-text-secondary">{column.name}</h3>
          <span className="text-2xs text-text-tertiary bg-bg-surface px-1.5 py-0.5 rounded">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={() => onAddTask(column.id)}
          className="p-1 rounded text-text-tertiary hover:text-text-primary
            hover:bg-bg-surface-hover transition-colors"
          title="Add task"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Task List */}
      <div
        ref={setNodeRef}
        className={`flex-1 space-y-2 p-1 rounded min-h-[80px] transition-colors
          ${isOver ? 'bg-accent-muted' : ''}`}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
