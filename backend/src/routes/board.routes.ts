import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { param } from '../utils/params';
import { prisma } from '../lib/prisma';
import {
  createBoardSchema,
  updateBoardSchema,
  updateColumnsSchema,
  boardIdParamSchema,
  boardInWorkspaceParamSchema,
} from '../schemas/board.schema';
import * as boardService from '../services/board.service';

const router = Router();

// All board routes require authentication
router.use(authenticate);

/**
 * Helper: verify workspace membership and optionally require specific roles.
 * Returns the membership role or sends a 403 response.
 */
async function checkWorkspaceMembership(
  workspaceId: string,
  userId: string,
  res: Response,
  requiredRoles?: string[]
): Promise<string | null> {
  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });

  if (!membership) {
    res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'You are not a member of this workspace' },
    });
    return null;
  }

  if (requiredRoles && !requiredRoles.includes(membership.role)) {
    res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: `This action requires one of these roles: ${requiredRoles.join(', ')}`,
      },
    });
    return null;
  }

  return membership.role;
}

// --- Board CRUD (workspace-scoped) ---

// POST /workspaces/:wid/boards — create board
router.post(
  '/workspaces/:wid/boards',
  validate({ params: boardInWorkspaceParamSchema, body: createBoardSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const workspaceId = param(req, 'wid');
    const userId = req.user!.userId;
    const role = await checkWorkspaceMembership(workspaceId, userId, res, ['owner', 'admin']);
    if (!role) return;

    const board = await boardService.create(workspaceId, userId, req.body);
    res.status(201).json({ board });
  }
);

// GET /workspaces/:wid/boards — list boards in workspace
router.get(
  '/workspaces/:wid/boards',
  validate({ params: boardInWorkspaceParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const workspaceId = param(req, 'wid');
    const userId = req.user!.userId;
    const role = await checkWorkspaceMembership(workspaceId, userId, res);
    if (!role) return;

    const boards = await boardService.list(workspaceId);
    res.status(200).json({ boards });
  }
);

// --- Board operations (board-scoped) ---

// GET /boards/:id — board with columns and tasks
router.get(
  '/boards/:id',
  validate({ params: boardIdParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const boardIdVal = param(req, 'id');
    const workspaceId = await boardService.getWorkspaceIdForBoard(boardIdVal);
    const userId = req.user!.userId;
    const role = await checkWorkspaceMembership(workspaceId, userId, res);
    if (!role) return;

    const board = await boardService.getById(boardIdVal);
    res.status(200).json({ board });
  }
);

// PATCH /boards/:id — update board
router.patch(
  '/boards/:id',
  validate({ params: boardIdParamSchema, body: updateBoardSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const boardIdVal = param(req, 'id');
    const workspaceId = await boardService.getWorkspaceIdForBoard(boardIdVal);
    const userId = req.user!.userId;
    const role = await checkWorkspaceMembership(workspaceId, userId, res, ['owner', 'admin']);
    if (!role) return;

    const board = await boardService.update(boardIdVal, req.body);
    res.status(200).json({ board });
  }
);

// DELETE /boards/:id — archive board (soft delete)
router.delete(
  '/boards/:id',
  validate({ params: boardIdParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const boardIdVal = param(req, 'id');
    const workspaceId = await boardService.getWorkspaceIdForBoard(boardIdVal);
    const userId = req.user!.userId;
    const role = await checkWorkspaceMembership(workspaceId, userId, res, ['owner', 'admin']);
    if (!role) return;

    const board = await boardService.archive(boardIdVal);
    res.status(200).json({ board });
  }
);

// PATCH /boards/:id/columns — update columns (reorder/rename/add/remove)
router.patch(
  '/boards/:id/columns',
  validate({ params: boardIdParamSchema, body: updateColumnsSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const boardIdVal = param(req, 'id');
    const workspaceId = await boardService.getWorkspaceIdForBoard(boardIdVal);
    const userId = req.user!.userId;
    const role = await checkWorkspaceMembership(workspaceId, userId, res, ['owner', 'admin']);
    if (!role) return;

    const board = await boardService.updateColumns(boardIdVal, req.body);
    res.status(200).json({ board });
  }
);

export default router;
