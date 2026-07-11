import React from 'react';
import { Search, X } from 'lucide-react';
import { useBoardStore } from '../../stores/boardStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export default function BoardFilters() {
  const { filters, setFilter, clearFilters } = useBoardStore();
  const { members } = useWorkspaceStore();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilter('searchQuery', e.target.value);
  };

  const hasFilters = filters.assigneeId || filters.priority || filters.searchQuery;

  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="relative flex-1 max-w-sm">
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
