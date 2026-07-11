import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { param } from '../utils/params';
import { prisma } from '../lib/prisma';
import {
  createTaskSchema,
  updateTaskSchema,
  moveTaskSchema,
  taskFilterSchema,
  createCommentSchema,
  taskIdParamSchema,
  taskInBoardParamSchema,
  commentParamSchema,
  taskLabelSchema,
} from '../schemas/task.schema';
import * as taskService from '../services/task.service';
import * as activityService from '../services/activity.service';
import { getIO } from '../websocket';

const router = Router();
router.use(authenticate);

// --- Workspace membership check helpers ---

async function checkBoardMembership(
  boardId: string,
  userId: string,
  res: Response,
  requiredRoles?: string[]
): Promise<string | null> {
  const board = await prisma.board.findUnique({
    where: { id: boardId },
    select: { workspaceId: true },
  });

  if (!board) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Board not found' } });
    return null;
  }

  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: board.workspaceId, userId } },
  });

  if (!membership) {
    res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'You are not a member of this workspace' },
    });
    return null;
  }

  if (requiredRoles && !requiredRoles.includes(membership.role)) {
    res.status(403).json({
      error: { code: 'FORBIDDEN', message: `Requires role: ${requiredRoles.join(', ')}` },
    });
    return null;
  }

  return membership.role;
}

async function checkTaskMembership(
  taskId: string,
  userId: string,
  res: Response
): Promise<{ boardId: string; role: string } | null> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { boardId: true, board: { select: { workspaceId: true } } },
  });

  if (!task) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Task not found' } });
    return null;
  }

  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: task.board.workspaceId, userId } },
  });

  if (!membership) {
    res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'You are not a member of this workspace' },
    });
    return null;
  }

  return { boardId: task.boardId, role: membership.role };
}

// --- Task CRUD ---

// POST /boards/:bid/tasks
router.post(
  '/boards/:bid/tasks',
  validate({ params: taskInBoardParamSchema, body: createTaskSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const boardId = param(req, 'bid');
    const userId = req.user!.userId;
    const role = await checkBoardMembership(boardId, userId, res, ['owner', 'admin', 'member']);
    if (!role) return;

    const task = await taskService.create(boardId, userId, req.body);
    res.status(201).json({ task });

    // Activity log + WebSocket (fire-and-forget)
    activityService.log({
      userId,
      action: 'task_created',
      taskId: task.id,
      boardId,
      details: { title: task.title, columnId: task.columnId },
    });

    const io = getIO();
    if (io) {
      io.to(`board:${boardId}`).emit('task:created', { task });
    }
  }
);

// GET /boards/:bid/tasks
router.get(
  '/boards/:bid/tasks',
  validate({ params: taskInBoardParamSchema, query: taskFilterSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const boardId = param(req, 'bid');
    const userId = req.user!.userId;
    const role = await checkBoardMembership(boardId, userId, res);
    if (!role) return;

    const tasks = await taskService.listByBoard(boardId, req.query as Record<string, string>);
    res.status(200).json({ tasks });
  }
);

// GET /tasks/:id
router.get(
  '/tasks/:id',
  validate({ params: taskIdParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const task = await taskService.getById(taskId);
    res.status(200).json({ task });
  }
);

// PATCH /tasks/:id
router.patch(
  '/tasks/:id',
  validate({ params: taskIdParamSchema, body: updateTaskSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const task = await taskService.update(taskId, req.body);
    res.status(200).json({ task });

    activityService.log({
      userId,
      action: 'task_updated',
      taskId,
      boardId: check.boardId,
      details: { changes: Object.keys(req.body) },
    });

    const io = getIO();
    if (io) {
      io.to(`board:${check.boardId}`).emit('task:updated', { task });
    }
  }
);

// PATCH /tasks/:id/move
router.patch(
  '/tasks/:id/move',
  validate({ params: taskIdParamSchema, body: moveTaskSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const result = await taskService.move(taskId, req.body);
    res.status(200).json({ task: result.task });

    activityService.log({
      userId,
      action: 'task_moved',
      taskId,
      boardId: check.boardId,
      details: {
        fromColumn: result.previousColumnId,
        toColumn: req.body.columnId,
        position: req.body.position,
      },
    });

    const io = getIO();
    if (io) {
      io.to(`board:${check.boardId}`).emit('task:moved', {
        task: result.task,
        previousColumnId: result.previousColumnId,
        isCrossColumn: result.isCrossColumn,
      });
    }
  }
);

// DELETE /tasks/:id
router.delete(
  '/tasks/:id',
  validate({ params: taskIdParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const deleted = await taskService.remove(taskId);
    res.status(200).json({ task: deleted });

    activityService.log({
      userId,
      action: 'task_deleted',
      boardId: check.boardId,
      details: { title: deleted.title, taskId: deleted.id },
    });

    const io = getIO();
    if (io) {
      io.to(`board:${check.boardId}`).emit('task:deleted', {
        taskId: deleted.id,
        columnId: deleted.columnId,
      });
    }
  }
);

// --- Labels ---

// POST /tasks/:id/labels
router.post(
  '/tasks/:id/labels',
  validate({ params: taskIdParamSchema, body: taskLabelSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const task = await taskService.addLabel(taskId, req.body.labelId);
    res.status(200).json({ task });

    activityService.log({
      userId,
      action: 'label_added',
      taskId,
      boardId: check.boardId,
      details: { labelId: req.body.labelId },
    });
  }
);

// DELETE /tasks/:id/labels/:labelId
router.delete(
  '/tasks/:id/labels/:labelId',
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const labelId = param(req, 'labelId');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const task = await taskService.removeLabel(taskId, labelId);
    res.status(200).json({ task });

    activityService.log({
      userId,
      action: 'label_removed',
      taskId,
      boardId: check.boardId,
      details: { labelId },
    });
  }
);

// --- Comments ---

// POST /tasks/:id/comments
router.post(
  '/tasks/:id/comments',
  validate({ params: taskIdParamSchema, body: createCommentSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const comment = await taskService.addComment(taskId, userId, req.body);
    res.status(201).json({ comment });

    activityService.log({
      userId,
      action: 'comment_added',
      taskId,
      boardId: check.boardId,
    });

    const io = getIO();
    if (io) {
      io.to(`board:${check.boardId}`).emit('comment:created', { taskId, comment });
    }
  }
);

// GET /tasks/:id/comments
router.get(
  '/tasks/:id/comments',
  validate({ params: taskIdParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const comments = await taskService.listComments(taskId);
    res.status(200).json({ comments });
  }
);

// DELETE /comments/:id
router.delete(
  '/comments/:id',
  validate({ params: commentParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const commentId = param(req, 'id');
    const userId = req.user!.userId;

    // Verify the comment exists and user owns it (service handles this)
    await taskService.deleteComment(commentId, userId);
    res.status(204).send();
  }
);

// --- Activity Log ---

// GET /boards/:bid/activity
router.get(
  '/boards/:bid/activity',
  validate({ params: taskInBoardParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const boardId = param(req, 'bid');
    const userId = req.user!.userId;
    const role = await checkBoardMembership(boardId, userId, res);
    if (!role) return;

    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    const result = await activityService.getByBoard(boardId, { limit, offset });
    res.status(200).json(result);
  }
);

// GET /tasks/:id/activity
router.get(
  '/tasks/:id/activity',
  validate({ params: taskIdParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const taskId = param(req, 'id');
    const userId = req.user!.userId;
    const check = await checkTaskMembership(taskId, userId, res);
    if (!check) return;

    const activities = await activityService.getByTask(taskId);
    res.status(200).json({ activities });
  }
);

export default router;
