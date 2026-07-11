import { useState } from 'react';
import { useBoardStore } from '../../stores/boardStore';
import type { Priority } from '../../types';
import { X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

interface CreateTaskModalProps {
  boardId: string;
  columnId: string;
  onClose: () => void;
}

export default function CreateTaskModal({ boardId, columnId, onClose }: CreateTaskModalProps) {
  const { createTask } = useBoardStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('none');
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      await createTask(boardId, {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        columnId,
      });
      toast.success('Task created');
      onClose();
    } catch {
      toast.error('Failed to create task');
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-bg-overlay z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-bg-surface border border-border rounded-lg w-full max-w-md animate-fade-in">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="text-sm font-semibold text-text-primary">New Task</h2>
            <button onClick={onClose} className="text-text-tertiary hover:text-text-primary p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <div>
              <label htmlFor="task-title" className="input-label">Title</label>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs to be done?"
                required
                autoFocus
                className="w-full"
              />
            </div>

            <div>
              <label htmlFor="task-desc" className="input-label">Description</label>
              <textarea
                id="task-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add details..."
                rows={3}
                className="w-full resize-none"
              />
            </div>

            <div>
              <label htmlFor="task-priority" className="input-label">Priority</label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={creating} className="btn-primary">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
