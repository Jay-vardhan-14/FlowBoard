import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import type { CreateTaskInput, UpdateTaskInput, MoveTaskInput, TaskFilterInput, CreateCommentInput } from '../schemas/task.schema';

// Position gap for O(1) inserts between tasks
const POSITION_GAP = 1000;

// --- Task selects (reusable) ---
const taskSelect = {
  id: true,
  boardId: true,
  columnId: true,
  title: true,
  description: true,
  priority: true,
  assigneeId: true,
  dueDate: true,
  position: true,
  createdById: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
  assignee: {
    select: { id: true, email: true, fullName: true, avatarUrl: true },
  },
  createdBy: {
    select: { id: true, email: true, fullName: true, avatarUrl: true },
  },
  labels: {
    include: {
      label: { select: { id: true, name: true, color: true } },
    },
  },
  _count: { select: { comments: true } },
} as const;

// --- Position Management (Step 14) ---

/**
 * Calculate position for inserting at a given index within a column.
 * Uses gap-based positioning for O(1) inserts.
 * Triggers rebalance when positions get too close (gap < 1).
 */
async function calculatePosition(columnId: string, targetIndex: number): Promise<number> {
  const tasks = await prisma.task.findMany({
    where: { columnId },
    orderBy: { position: 'asc' },
    select: { id: true, position: true },
  });

  if (tasks.length === 0) {
    return POSITION_GAP;
  }

  // Inserting at the beginning
  if (targetIndex === 0) {
    const firstPos = tasks[0].position;
    if (firstPos > 1) {
      return Math.floor(firstPos / 2);
    }
    // Need rebalance
    await rebalanceColumn(columnId);
    return Math.floor(POSITION_GAP / 2);
  }

  // Inserting at the end
  if (targetIndex >= tasks.length) {
    return tasks[tasks.length - 1].position + POSITION_GAP;
  }

  // Inserting between two tasks
  const before = tasks[targetIndex - 1].position;
  const after = tasks[targetIndex].position;
  const gap = after - before;

  if (gap > 1) {
    return Math.floor(before + gap / 2);
  }

  // Gap too small — rebalance and recalculate
  await rebalanceColumn(columnId);
  const rebalancedTasks = await prisma.task.findMany({
    where: { columnId },
    orderBy: { position: 'asc' },
    select: { position: true },
  });

  if (targetIndex >= rebalancedTasks.length) {
    return rebalancedTasks[rebalancedTasks.length - 1].position + POSITION_GAP;
  }

  const newBefore = rebalancedTasks[targetIndex - 1].position;
  const newAfter = rebalancedTasks[targetIndex].position;
  return Math.floor(newBefore + (newAfter - newBefore) / 2);
}

/**
 * Rebalance all task positions in a column with uniform gaps.
 */
async function rebalanceColumn(columnId: string): Promise<void> {
  const tasks = await prisma.task.findMany({
    where: { columnId },
    orderBy: { position: 'asc' },
    select: { id: true },
  });

  await prisma.$transaction(
    tasks.map((task, index) =>
      prisma.task.update({
        where: { id: task.id },
        data: { position: (index + 1) * POSITION_GAP },
      })
    )
  );
}

// --- Task CRUD ---

export async function create(boardId: string, userId: string, input: CreateTaskInput) {
  // Verify column belongs to this board
  const column = await prisma.column.findUnique({
    where: { id: input.columnId },
  });

  if (!column || column.boardId !== boardId) {
    throw new AppError(400, 'BAD_REQUEST', 'Column does not belong to this board');
  }

  // Get position at end of column
  const maxPos = await prisma.task.aggregate({
    where: { columnId: input.columnId },
    _max: { position: true },
  });
  const position = (maxPos._max.position ?? 0) + POSITION_GAP;

  const task = await prisma.task.create({
    data: {
      boardId,
      columnId: input.columnId,
      title: input.title,
      description: input.description ?? null,
      priority: input.priority,
      assigneeId: input.assigneeId ?? null,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      position,
      createdById: userId,
      labels: input.labelIds?.length
        ? { create: input.labelIds.map((labelId) => ({ labelId })) }
        : undefined,
    },
    select: taskSelect,
  });

  return task;
}

export async function listByBoard(boardId: string, filters?: TaskFilterInput) {
  const where: Record<string, unknown> = { boardId };

  if (filters?.assigneeId) {
    where.assigneeId = filters.assigneeId;
  }
  if (filters?.priority) {
    where.priority = filters.priority;
  }
  if (filters?.labelId) {
    where.labels = { some: { labelId: filters.labelId } };
  }
  if (filters?.search) {
    where.OR = [
      { title: { contains: filters.search, mode: 'insensitive' } },
      { description: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  const tasks = await prisma.task.findMany({
    where,
    select: taskSelect,
    orderBy: { position: 'asc' },
  });

  return tasks;
}

export async function getById(taskId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      ...taskSelect,
      comments: {
        include: {
          user: {
            select: { id: true, email: true, fullName: true, avatarUrl: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }

  return task;
}

export async function update(taskId: string, input: UpdateTaskInput) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });

  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }

  // Track if task is being completed
  const isCompleting =
    task.completedAt === null && input.priority === undefined; // no auto-complete here

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...(input.title !== undefined && { title: input.title }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.priority !== undefined && { priority: input.priority }),
      ...(input.assigneeId !== undefined && { assigneeId: input.assigneeId }),
      ...(input.dueDate !== undefined && {
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
      }),
    },
    select: taskSelect,
  });

  return updated;
}

export async function move(taskId: string, input: MoveTaskInput) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true, boardId: true, columnId: true, position: true },
  });

  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }

  // Verify target column belongs to the same board
  const column = await prisma.column.findUnique({
    where: { id: input.columnId },
  });

  if (!column || column.boardId !== task.boardId) {
    throw new AppError(400, 'BAD_REQUEST', 'Target column does not belong to this board');
  }

  const isSameColumn = task.columnId === input.columnId;

  // Calculate new position
  const newPosition = await calculatePosition(input.columnId, input.position);

  // Determine if task is moving to a "Done" column (for completedAt)
  const isDone = column.name.toLowerCase() === 'done';

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      columnId: input.columnId,
      position: newPosition,
      ...(isDone && !task.columnId ? { completedAt: new Date() } : {}),
      ...(isDone ? { completedAt: new Date() } : { completedAt: null }),
    },
    select: taskSelect,
  });

  return {
    task: updated,
    previousColumnId: task.columnId,
    isCrossColumn: !isSameColumn,
  };
}

export async function remove(taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });

  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }

  await prisma.task.delete({ where: { id: taskId } });

  return task;
}

// --- Labels ---

export async function addLabel(taskId: string, labelId: string) {
  const existing = await prisma.taskLabel.findUnique({
    where: { taskId_labelId: { taskId, labelId } },
  });

  if (existing) {
    throw new AppError(409, 'CONFLICT', 'Label is already attached to this task');
  }

  await prisma.taskLabel.create({ data: { taskId, labelId } });

  return prisma.task.findUnique({
    where: { id: taskId },
    select: taskSelect,
  });
}

export async function removeLabel(taskId: string, labelId: string) {
  const existing = await prisma.taskLabel.findUnique({
    where: { taskId_labelId: { taskId, labelId } },
  });

  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Label is not attached to this task');
  }

  await prisma.taskLabel.delete({
    where: { taskId_labelId: { taskId, labelId } },
  });

  return prisma.task.findUnique({
    where: { id: taskId },
    select: taskSelect,
  });
}

// --- Comments ---

export async function addComment(taskId: string, userId: string, input: CreateCommentInput) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });

  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }

  const comment = await prisma.comment.create({
    data: {
      taskId,
      userId,
      content: input.content,
    },
    include: {
      user: {
        select: { id: true, email: true, fullName: true, avatarUrl: true },
      },
    },
  });

  return comment;
}

export async function listComments(taskId: string) {
  return prisma.comment.findMany({
    where: { taskId },
    include: {
      user: {
        select: { id: true, email: true, fullName: true, avatarUrl: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function deleteComment(commentId: string, userId: string) {
  const comment = await prisma.comment.findUnique({ where: { id: commentId } });

  if (!comment) {
    throw new AppError(404, 'NOT_FOUND', 'Comment not found');
  }

  if (comment.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You can only delete your own comments');
  }

  await prisma.comment.delete({ where: { id: commentId } });
}

/**
 * Helper: get the board's workspace ID (for RBAC in routes)
 */
export async function getWorkspaceIdForTask(taskId: string): Promise<string> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { board: { select: { workspaceId: true } } },
  });

  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }

  return task.board.workspaceId;
}
