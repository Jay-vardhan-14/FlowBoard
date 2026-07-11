import { prisma } from '../lib/prisma';

type ActivityAction =
  | 'task_created'
  | 'task_updated'
  | 'task_moved'
  | 'task_deleted'
  | 'task_assigned'
  | 'task_completed'
  | 'comment_added'
  | 'label_added'
  | 'label_removed'
  | 'board_created'
  | 'board_updated'
  | 'board_archived'
  | 'column_updated'
  | 'member_added'
  | 'member_removed'
  | 'member_role_changed';

interface LogActivityParams {
  userId: string;
  action: ActivityAction;
  taskId?: string;
  boardId?: string;
  details?: Record<string, unknown>;
}

import { Prisma } from '@prisma/client';

/**
 * Log an activity event. Non-blocking — errors are swallowed
 * since activity logging should never break the main operation.
 */
export async function log(params: LogActivityParams): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        taskId: params.taskId ?? null,
        boardId: params.boardId ?? null,
        details: params.details
          ? (params.details as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
    });
  } catch (err) {
    // Swallow errors — activity logging is best-effort
    console.error('Activity log failed:', err);
  }
}

/**
 * Get activity log for a board with pagination.
 */
export async function getByBoard(
  boardId: string,
  options: { limit?: number; offset?: number } = {}
) {
  const { limit = 50, offset = 0 } = options;

  const [activities, total] = await Promise.all([
    prisma.activityLog.findMany({
      where: { boardId },
      include: {
        user: {
          select: { id: true, email: true, fullName: true, avatarUrl: true },
        },
        task: {
          select: { id: true, title: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.activityLog.count({ where: { boardId } }),
  ]);

  return { activities, total, limit, offset };
}

/**
 * Get activity log for a specific task.
 */
export async function getByTask(taskId: string) {
  return prisma.activityLog.findMany({
    where: { taskId },
    include: {
      user: {
        select: { id: true, email: true, fullName: true, avatarUrl: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}
