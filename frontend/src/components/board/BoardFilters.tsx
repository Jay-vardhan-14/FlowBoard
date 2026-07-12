import React from 'react';
import { Search, X } from 'lucide-react';
import { useBoardStore } from '../../stores/boardStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export default function BoardFilters() {
  const { filters, setFilter, clearFilters, columns } = useBoardStore();
  const { members } = useWorkspaceStore();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilter('searchQuery', e.target.value);
  };

  // Collect all unique labels from tasks across columns
  const allLabels = React.useMemo(() => {
    const labelMap = new Map<string, { id: string; name: string; color: string }>();
    columns.forEach((col) =>
      (col.tasks || []).forEach((task) =>
        (task.labels || []).forEach((tl) => {
          if (!labelMap.has(tl.label.id)) {
            labelMap.set(tl.label.id, tl.label);
          }
        })
      )
    );
    return Array.from(labelMap.values());
  }, [columns]);

  const hasFilters =
    filters.assigneeId || filters.priority || filters.searchQuery || filters.labelId || filters.dueDateRange;

  return (
    <div className="flex items-center gap-3 mb-6 flex-wrap">
      <div className="relative flex-1 max-w-sm min-w-[180px]">
        <Search className="absolute left-2.5 top-2 h-4 w-4 text-zinc-400" />
        <input
          type="text"
          placeholder="Search tasks..."
          value={filters.searchQuery}
          onChange={handleSearchChange}
          className="w-full pl-9 pr-3 py-1.5 text-sm border border-zinc-300 rounded-md focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 bg-white"
        />
      </div>

      <select
        value={filters.assigneeId || ''}
        onChange={(e) => setFilter('assigneeId', e.target.value || null)}
        className="text-sm border border-zinc-300 rounded-md px-2 py-1.5 bg-white focus:outline-none"
      >
        <option value="">All Assignees</option>
        {members.map((m) => (
          <option key={m.user.id} value={m.user.id}>
            {m.user.fullName}
          </option>
        ))}
      </select>

      <select
        value={filters.priority || ''}
        onChange={(e) => setFilter('priority', e.target.value || null)}
        className="text-sm border border-zinc-300 rounded-md px-2 py-1.5 bg-white focus:outline-none"
      >
        <option value="">All Priorities</option>
        <option value="none">None</option>
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
        <option value="urgent">Urgent</option>
      </select>

      {/* Label filter (FR-24) */}
      <select
        value={filters.labelId || ''}
        onChange={(e) => setFilter('labelId', e.target.value || null)}
        className="text-sm border border-zinc-300 rounded-md px-2 py-1.5 bg-white focus:outline-none"
      >
        <option value="">All Labels</option>
        {allLabels.map((label) => (
          <option key={label.id} value={label.id}>
            {label.name}
          </option>
        ))}
      </select>

      {/* Due date filter (FR-24) */}
      <select
        value={filters.dueDateRange || ''}
        onChange={(e) => setFilter('dueDateRange', e.target.value || null)}
        className="text-sm border border-zinc-300 rounded-md px-2 py-1.5 bg-white focus:outline-none"
      >
        <option value="">All Due Dates</option>
        <option value="overdue">Overdue</option>
        <option value="today">Due Today</option>
        <option value="this_week">Due This Week</option>
        <option value="no_date">No Due Date</option>
      </select>

      {hasFilters && (
        <button
          onClick={clearFilters}
          className="text-sm text-zinc-500 hover:text-zinc-900 flex items-center gap-1"
        >
          <X className="h-4 w-4" /> Clear
        </button>
      )}
    </div>
  );
}
