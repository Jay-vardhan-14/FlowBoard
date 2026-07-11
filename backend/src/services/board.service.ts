import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import type { CreateBoardInput, UpdateBoardInput, UpdateColumnsInput } from '../schemas/board.schema';

const DEFAULT_COLUMNS = [
  { name: 'To Do', position: 0 },
  { name: 'In Progress', position: 1 },
  { name: 'Review', position: 2 },
  { name: 'Done', position: 3 },
];

export async function create(workspaceId: string, userId: string, input: CreateBoardInput) {
  // Get next position
  const maxPos = await prisma.board.aggregate({
    where: { workspaceId },
    _max: { position: true },
  });

  const board = await prisma.board.create({
    data: {
      workspaceId,
      name: input.name,
      description: input.description ?? null,
      color: input.color ?? null,
      position: (maxPos._max.position ?? -1) + 1,
      createdById: userId,
      columns: {
        create: DEFAULT_COLUMNS,
      },
    },
    include: {
      columns: { orderBy: { position: 'asc' } },
      _count: { select: { tasks: true } },
    },
  });

  return board;
}

export async function list(workspaceId: string) {
  const boards = await prisma.board.findMany({
    where: { workspaceId, isArchived: false },
    include: {
      _count: { select: { tasks: true } },
      columns: {
        orderBy: { position: 'asc' },
        select: { id: true, name: true, position: true },
      },
    },
    orderBy: { position: 'asc' },
  });

  return boards;
}

export async function getById(boardId: string) {
  const board = await prisma.board.findUnique({
    where: { id: boardId },
    include: {
      columns: {
        orderBy: { position: 'asc' },
        include: {
          tasks: {
            orderBy: { position: 'asc' },
            include: {
              assignee: {
                select: { id: true, email: true, fullName: true, avatarUrl: true },
              },
              labels: {
                include: {
                  label: { select: { id: true, name: true, color: true } },
                },
              },
            },
          },
        },
      },
      _count: { select: { tasks: true } },
    },
  });

  if (!board) {
    throw new AppError(404, 'NOT_FOUND', 'Board not found');
  }

  return board;
}

export async function update(boardId: string, input: UpdateBoardInput) {
  const board = await prisma.board.findUnique({ where: { id: boardId } });

  if (!board) {
    throw new AppError(404, 'NOT_FOUND', 'Board not found');
  }

  const updated = await prisma.board.update({
    where: { id: boardId },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.color !== undefined && { color: input.color }),
    },
    include: {
      columns: { orderBy: { position: 'asc' } },
      _count: { select: { tasks: true } },
    },
  });

  return updated;
}

export async function archive(boardId: string) {
  const board = await prisma.board.findUnique({ where: { id: boardId } });

  if (!board) {
    throw new AppError(404, 'NOT_FOUND', 'Board not found');
  }

  if (board.isArchived) {
    throw new AppError(400, 'BAD_REQUEST', 'Board is already archived');
  }

  const archived = await prisma.board.update({
    where: { id: boardId },
    data: { isArchived: true },
  });

  return archived;
}

export async function updateColumns(boardId: string, input: UpdateColumnsInput) {
  const board = await prisma.board.findUnique({
    where: { id: boardId },
    include: { columns: true },
  });

  if (!board) {
    throw new AppError(404, 'NOT_FOUND', 'Board not found');
  }

  const existingIds = new Set(board.columns.map((c) => c.id));
  const incomingIds = new Set(input.columns.filter((c) => c.id).map((c) => c.id!));

  // Columns to delete: exist in DB but not in incoming
  const toDelete = board.columns.filter((c) => !incomingIds.has(c.id));

  // Verify no tasks exist in columns being deleted
  for (const col of toDelete) {
    const taskCount = await prisma.task.count({ where: { columnId: col.id } });
    if (taskCount > 0) {
      throw new AppError(
        400,
        'BAD_REQUEST',
        `Cannot delete column "${col.name}" — it still has ${taskCount} task(s). Move or delete them first.`
      );
    }
  }

  // Execute all changes in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // Delete removed columns
    if (toDelete.length > 0) {
      await tx.column.deleteMany({
        where: { id: { in: toDelete.map((c) => c.id) } },
      });
    }

    // Update existing + create new
    for (const col of input.columns) {
      if (col.id && existingIds.has(col.id)) {
        await tx.column.update({
          where: { id: col.id },
          data: { name: col.name, position: col.position },
        });
      } else {
        await tx.column.create({
          data: {
            boardId,
            name: col.name,
            position: col.position,
          },
        });
      }
    }

    // Return updated board with columns
    return tx.board.findUnique({
      where: { id: boardId },
      include: {
        columns: { orderBy: { position: 'asc' } },
        _count: { select: { tasks: true } },
      },
    });
  });

  return result;
}

/**
 * Helper: get the workspaceId for a board (used by routes for RBAC)
 */
export async function getWorkspaceIdForBoard(boardId: string): Promise<string> {
  const board = await prisma.board.findUnique({
    where: { id: boardId },
    select: { workspaceId: true },
  });

  if (!board) {
    throw new AppError(404, 'NOT_FOUND', 'Board not found');
  }

  return board.workspaceId;
}
