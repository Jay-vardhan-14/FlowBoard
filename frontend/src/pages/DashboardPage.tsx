import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../lib/api';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { Loader2 } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface DashboardMetrics {
  totalTasks: number;
  tasksCompletedThisWeek: number;
  overdueCount: number;
  inProgressCount: number;
  completionTrend: { date: string; completed: number }[];
  boardProgress: { id: string; name: string; progress: number }[];
  assigneeBreakdown: {
    id: string;
    name: string;
    avatarUrl: string | null;
    total: number;
    completed: number;
  }[];
}

export default function DashboardPage() {
  const { id } = useParams<{ id: string }>();
  const { currentWorkspace, fetchWorkspace } = useWorkspaceStore();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchWorkspace(id);
      fetchMetrics(id);
    }
  }, [id, fetchWorkspace]);

  const fetchMetrics = async (workspaceId: string) => {
    try {
      const res = await api.get(`/workspaces/${workspaceId}/dashboard`);
      setMetrics(res.data);
    } catch (err) {
      console.error('Failed to fetch metrics', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !metrics || !currentWorkspace) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-5 h-5 animate-spin text-text-tertiary" />
      </div>
    );
  }

  const formatTickDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  return (
    <div className="p-8 max-w-5xl mx-auto w-full overflow-y-auto h-full">
      <h1 className="text-xl font-medium text-text-primary mb-6">
        {currentWorkspace.name}
      </h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Tasks Completed (7d)" value={metrics.tasksCompletedThisWeek} />
        <StatCard label="Overdue" value={metrics.overdueCount} />
        <StatCard label="In Progress" value={metrics.inProgressCount} />
        <StatCard label="Total Tasks" value={metrics.totalTasks} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Completion Trend Chart */}
          <section>
            <h2 className="text-sm font-medium text-text-secondary mb-4">Completion Trend (30d)</h2>
            <div className="border border-border rounded-md p-4 bg-bg-surface h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.completionTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={formatTickDate}
                    tick={{ fontSize: 12, fill: '#71717a' }} 
                    axisLine={false} 
                    tickLine={false} 
                    minTickGap={20}
                  />
                  <YAxis 
                    tick={{ fontSize: 12, fill: '#71717a' }} 
                    axisLine={false} 
                    tickLine={false} 
                    allowDecimals={false}
                  />
                  <Tooltip 
                    contentStyle={{ border: '1px solid #e4e4e7', borderRadius: '6px', fontSize: '13px', backgroundColor: '#fff' }} 
                    cursor={{ fill: '#f4f4f5' }}
                  />
                  <Bar dataKey="completed" fill="#18181b" radius={[3, 3, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Assignee Breakdown */}
          <section>
            <h2 className="text-sm font-medium text-text-secondary mb-4">Team Progress</h2>
            <div className="border border-border rounded-md overflow-hidden bg-bg-surface">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-text-secondary bg-bg-surface-hover border-b border-border">
                  <tr>
                    <th className="px-4 py-2 font-medium">Member</th>
                    <th className="px-4 py-2 font-medium">Total Tasks</th>
                    <th className="px-4 py-2 font-medium">Completed</th>
                    <th className="px-4 py-2 font-medium">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {metrics.assigneeBreakdown.map((assignee) => (
                    <tr key={assignee.id} className="hover:bg-bg-surface-hover/50">
                      <td className="px-4 py-2.5 flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-accent-muted flex items-center justify-center text-[10px] font-medium text-accent">
                          {assignee.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-text-primary">{assignee.name}</span>
                      </td>
                      <td className="px-4 py-2.5 text-text-secondary">{assignee.total}</td>
                      <td className="px-4 py-2.5 text-text-secondary">{assignee.completed}</td>
                      <td className="px-4 py-2.5 text-text-secondary">
                        {Math.round((assignee.completed / assignee.total) * 100)}%
                      </td>
                    </tr>
                  ))}
                  {metrics.assigneeBreakdown.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-text-tertiary">
                        No assigned tasks found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div>
          {/* Board Progress */}
          <section>
            <h2 className="text-sm font-medium text-text-secondary mb-4">Board Progress</h2>
            <div className="space-y-4 border border-border rounded-md p-4 bg-bg-surface">
              {metrics.boardProgress.map((board) => (
                <div key={board.id}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-text-primary">{board.name}</span>
                    <span className="text-text-secondary">{board.progress}%</span>
                  </div>
                  <div className="h-1 w-full bg-bg rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-zinc-800 transition-all duration-500" 
                      style={{ width: `${board.progress}%` }}
                    />
                  </div>
                </div>
              ))}
              {metrics.boardProgress.length === 0 && (
                <div className="text-sm text-text-tertiary text-center py-4">
                  No boards found.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="border border-border rounded-md p-4 bg-bg-surface flex flex-col gap-1">
      <span className="text-2xl font-medium text-text-primary">{value}</span>
      <span className="text-sm text-text-secondary">{label}</span>
    </div>
  );
}
