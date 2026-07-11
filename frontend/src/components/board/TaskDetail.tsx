import { useState, useEffect } from 'react';
import { useBoardStore } from '../../stores/boardStore';
import { useAuthStore } from '../../stores/authStore';
import api from '../../lib/api';
import type { Task, Comment, Priority } from '../../types';
import {
  X,
  Loader2,
  Send,
  Trash2,
  Calendar,
  User,
  Flag,
} from 'lucide-react';
import toast from 'react-hot-toast';

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

interface TaskDetailProps {
  task: Task;
  onClose: () => void;
}

export default function TaskDetail({ task: initialTask, onClose }: TaskDetailProps) {
  const { updateTask, deleteTask } = useBoardStore();
  const currentUser = useAuthStore((s) => s.user);
  const [task, setTask] = useState(initialTask);
  const [title, setTitle] = useState(initialTask.title);
  const [description, setDescription] = useState(initialTask.description || '');
  const [priority, setPriority] = useState<Priority>(initialTask.priority);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingComments, setLoadingComments] = useState(true);

  // Fetch full task with comments
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/tasks/${initialTask.id}`);
        setTask(res.data.task);
        setComments(res.data.task.comments || []);
      } catch {
        toast.error('Failed to load task');
      } finally {
        setLoadingComments(false);
      }
    })();
  }, [initialTask.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTask(task.id, {
        title: title.trim(),
        description: description.trim() || null,
        priority,
      });
      setTask(updated);
      toast.success('Saved');
    } catch {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this task?')) return;
    try {
      await deleteTask(task.id);
      toast.success('Task deleted');
      onClose();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await api.post(`/tasks/${task.id}/comments`, { content: newComment.trim() });
      setComments([...comments, res.data.comment]);
      setNewComment('');
    } catch {
      toast.error('Failed to add comment');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments(comments.filter((c) => c.id !== commentId));
    } catch {
      toast.error('Failed to delete comment');
    }
  };

  // Save on blur or Cmd+Enter
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      handleSave();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-bg-overlay z-40"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-bg border-l border-border
        z-50 flex flex-col animate-slide-in overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <span className="text-2xs text-text-tertiary font-mono uppercase tracking-wider">
            Task
          </span>
          <div className="flex items-center gap-1">
            <button onClick={handleDelete} className="btn-ghost text-text-tertiary hover:text-destructive p-1.5">
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="btn-ghost text-text-tertiary p-1.5">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5" onKeyDown={handleKeyDown}>
          {/* Title */}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleSave}
            className="w-full bg-transparent text-lg font-semibold text-text-primary
              border-none outline-none placeholder:text-text-tertiary"
            placeholder="Task title"
          />

          {/* Meta fields */}
          <div className="grid grid-cols-2 gap-3">
            {/* Priority */}
            <div>
              <label className="flex items-center gap-1.5 text-2xs text-text-tertiary mb-1">
                <Flag className="w-3 h-3" />
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value as Priority);
                }}
                onBlur={handleSave}
                className="w-full text-sm"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Assignee */}
            <div>
              <label className="flex items-center gap-1.5 text-2xs text-text-tertiary mb-1">
                <User className="w-3 h-3" />
                Assignee
              </label>
              <div className="text-sm text-text-secondary px-3 py-2 bg-bg-surface border border-border rounded">
                {task.assignee?.fullName || 'Unassigned'}
              </div>
            </div>

            {/* Due date */}
            {task.dueDate && (
              <div>
                <label className="flex items-center gap-1.5 text-2xs text-text-tertiary mb-1">
                  <Calendar className="w-3 h-3" />
                  Due date
                </label>
                <div className="text-sm text-text-secondary px-3 py-2 bg-bg-surface border border-border rounded">
                  {new Date(task.dueDate).toLocaleDateString()}
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="input-label">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={handleSave}
              rows={4}
              placeholder="Add a description..."
              className="w-full resize-none"
            />
          </div>

          {/* Labels */}
          {task.labels && task.labels.length > 0 && (
            <div>
              <label className="input-label">Labels</label>
              <div className="flex flex-wrap gap-1.5">
                {task.labels.map((tl) => (
                  <span
                    key={tl.label.id}
                    className="badge text-white text-2xs"
                    style={{ backgroundColor: tl.label.color }}
                  >
                    {tl.label.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Divider */}
          <div className="divider" />

          {/* Comments */}
          <div>
            <label className="input-label">Comments</label>

            {loadingComments ? (
              <div className="flex justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin text-text-tertiary" />
              </div>
            ) : comments.length === 0 ? (
              <p className="text-sm text-text-tertiary py-2">No comments yet</p>
            ) : (
              <div className="space-y-3 mb-4">
                {comments.map((comment) => (
                  <div key={comment.id} className="group">
                    <div className="flex items-center gap-2 mb-0.5">
                      <div className="w-5 h-5 rounded-full bg-bg-surface-active flex items-center
                        justify-center text-[9px] font-medium text-text-secondary">
                        {comment.user.fullName.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-text-primary">
                        {comment.user.fullName}
                      </span>
                      <span className="text-2xs text-text-tertiary">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </span>
                      {comment.userId === currentUser?.id && (
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity
                            text-text-tertiary hover:text-destructive p-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-text-secondary pl-7">{comment.content}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Add Comment */}
            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 text-sm"
              />
              <button
                type="submit"
                disabled={!newComment.trim()}
                className="btn-ghost p-2 text-accent disabled:text-text-tertiary"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border flex items-center justify-between">
          <span className="text-2xs text-text-tertiary">
            Created {new Date(task.createdAt).toLocaleDateString()}
          </span>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary text-sm"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save'}
          </button>
        </div>
      </div>
    </>
  );
}
