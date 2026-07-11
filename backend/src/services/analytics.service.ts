import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';

export async function getWorkspaceDashboard(workspaceId: string) {
  const cacheKey = `analytics:workspace:${workspaceId}`;
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  // 1. Total Tasks
  const totalTasks = await prisma.task.count({
    where: { board: { workspaceId } },
  });

  // 2. Tasks completed this week (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const tasksCompletedThisWeek = await prisma.task.count({
    where: {
      board: { workspaceId },
      completedAt: { gte: sevenDaysAgo },
    },
  });

  // 3. Overdue tasks
  const today = new Date();
  const overdueCount = await prisma.task.count({
    where: {
      board: { workspaceId },
      completedAt: null,
      dueDate: { lt: today },
    },
  });

  // 4. In Progress count (Assuming column position 1 or name 'In Progress')
  const inProgressCount = await prisma.task.count({
    where: {
      board: { workspaceId },
      column: { name: 'In Progress' },
    },
  });

  // 5. Completion trend (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const completedTasks = await prisma.task.findMany({
    where: {
      board: { workspaceId },
      completedAt: { gte: thirtyDaysAgo },
    },
    select: { completedAt: true },
  });

  const completionTrendMap: Record<string, number> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    completionTrendMap[d.toISOString().split('T')[0]] = 0;
  }
  
  completedTasks.forEach((task: any) => {
    if (task.completedAt) {
      const dateStr = task.completedAt.toISOString().split('T')[0];
      if (completionTrendMap[dateStr] !== undefined) {
        completionTrendMap[dateStr]++;
      }
    }
  });
  
  const completionTrend = Object.entries(completionTrendMap)
    .map(([date, completed]) => ({ date, completed }));

  // 6. Board progress
  const boards = await prisma.board.findMany({
    where: { workspaceId, isArchived: false },
    include: {
      tasks: {
        select: { id: true, completedAt: true },
      },
    },
  });

  const boardProgress = boards.map((board: any) => {
    const total = board.tasks.length;
    const completed = board.tasks.filter((t: any) => t.completedAt).length;
    return {
      id: board.id,
      name: board.name,
      progress: total === 0 ? 0 : Math.round((completed / total) * 100),
    };
  });

  // 7. Assignee breakdown
  const assigneesData = await prisma.task.findMany({
    where: { board: { workspaceId }, assigneeId: { not: null } },
    select: {
      completedAt: true,
      assignee: { select: { id: true, fullName: true, avatarUrl: true } },
    },
  });

  const assigneeMap: Record<string, { id: string; name: string; avatarUrl: string | null; total: number; completed: number }> = {};
  assigneesData.forEach((task: any) => {
    if (!task.assignee) return;
    const id = task.assignee.id;
    if (!assigneeMap[id]) {
      assigneeMap[id] = { id, name: task.assignee.fullName, avatarUrl: task.assignee.avatarUrl, total: 0, completed: 0 };
    }
    assigneeMap[id].total++;
    if (task.completedAt) {
      assigneeMap[id].completed++;
    }
  });

  const assigneeBreakdown = Object.values(assigneeMap).sort((a, b) => b.total - a.total);

  const result = {
    totalTasks,
    tasksCompletedThisWeek,
    overdueCount,
    inProgressCount,
    completionTrend,
    boardProgress,
    assigneeBreakdown,
  };

  await redis.setex(cacheKey, 60, JSON.stringify(result));
  return result;
}
