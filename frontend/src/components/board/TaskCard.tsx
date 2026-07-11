import type { Task, Priority } from '../../types';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  MessageSquare,
  Calendar,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Minus,
  Flame,
} from 'lucide-react';

const PRIORITY_CONFIG: Record<Priority, { icon: React.ReactNode; color: string; label: string }> = {
  urgent: { icon: <Flame className="w-3 h-3" />, color: 'text-red-500', label: 'Urgent' },
  high: { icon: <ArrowUp className="w-3 h-3" />, color: 'text-orange-400', label: 'High' },
  medium: { icon: <Minus className="w-3 h-3" />, color: 'text-yellow-400', label: 'Medium' },
  low: { icon: <ArrowDown className="w-3 h-3" />, color: 'text-blue-400', label: 'Low' },
  none: { icon: null, color: 'text-text-tertiary', label: 'None' },
};

interface TaskCardProps {
  task: Task;
  onClick: () => void;
}

export default function TaskCard({ task, onClick }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: 'task', task } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const priority = PRIORITY_CONFIG[task.priority];

  const isOverdue =
    task.dueDate && !task.completedAt && new Date(task.dueDate) < new Date();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`card cursor-pointer group transition-all duration-150
        hover:border-border-hover
        ${isDragging ? 'opacity-50 shadow-lg ring-1 ring-accent/30' : ''}
      `}
    >
      {/* Labels */}
      {task.labels && task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.labels.map((tl) => (
            <span
              key={tl.label.id}
              className="inline-block w-8 h-1.5 rounded-full"
              style={{ backgroundColor: tl.label.color }}
              title={tl.label.name}
            />
          ))}
        </div>
      )}

      {/* Title */}
      <p className="text-sm text-text-primary leading-snug">{task.title}</p>

      {/* Meta row */}
      <div className="flex items-center gap-3 mt-2.5 text-2xs text-text-tertiary">
        {/* Priority */}
        {task.priority !== 'none' && (
          <span className={`flex items-center gap-0.5 ${priority.color}`} title={priority.label}>
            {priority.icon}
          </span>
        )}

        {/* Due date */}
        {task.dueDate && (
          <span
            className={`flex items-center gap-1 ${isOverdue ? 'text-destructive' : ''}`}
            title={new Date(task.dueDate).toLocaleDateString()}
          >
            {isOverdue ? (
              <AlertTriangle className="w-3 h-3" />
            ) : (
              <Calendar className="w-3 h-3" />
            )}
            {new Date(task.dueDate).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })}
          </span>
        )}

        {/* Comment count */}
        {(task._count?.comments ?? 0) > 0 && (
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" />
            {task._count?.comments}
          </span>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Assignee avatar */}
        {task.assignee && (
          <div
            className="w-5 h-5 rounded-full bg-bg-surface-active flex items-center justify-center
              text-[9px] font-medium text-text-secondary"
            title={task.assignee.fullName}
          >
            {task.assignee.fullName.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
    </div>
  );
}
