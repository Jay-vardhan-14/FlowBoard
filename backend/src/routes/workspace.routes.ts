import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import { param } from '../utils/params';
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  inviteMemberSchema,
  updateRoleSchema,
  workspaceIdParamSchema,
  memberParamSchema,
} from '../schemas/workspace.schema';
import * as workspaceService from '../services/workspace.service';

const router = Router();

// All workspace routes require authentication
router.use(authenticate);

// POST /workspaces — create
router.post(
  '/',
  validate({ body: createWorkspaceSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const workspace = await workspaceService.create(req.user!.userId, req.body);
    res.status(201).json({ workspace });
  }
);

// GET /workspaces — list user's workspaces
router.get(
  '/',
  async (req: Request, res: Response): Promise<void> => {
    const workspaces = await workspaceService.list(req.user!.userId);
    res.status(200).json({ workspaces });
  }
);

// GET /workspaces/:id — workspace details
router.get(
  '/:id',
  validate({ params: workspaceIdParamSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const workspace = await workspaceService.getById(param(req, 'id'), req.user!.userId);
    res.status(200).json({ workspace });
  }
);

// PATCH /workspaces/:id — update
router.patch(
  '/:id',
  validate({ params: workspaceIdParamSchema, body: updateWorkspaceSchema }),
  requireRole('owner', 'admin'),
  async (req: Request, res: Response): Promise<void> => {
    const workspace = await workspaceService.update(param(req, 'id'), req.body);
    res.status(200).json({ workspace });
  }
);

// DELETE /workspaces/:id — delete (owner only)
router.delete(
  '/:id',
  validate({ params: workspaceIdParamSchema }),
  requireRole('owner'),
  async (req: Request, res: Response): Promise<void> => {
    await workspaceService.remove(param(req, 'id'), req.user!.userId);
    res.status(204).send();
  }
);

// --- Member Management ---

// GET /workspaces/:id/members — list members
router.get(
  '/:id/members',
  validate({ params: workspaceIdParamSchema }),
  requireRole('owner', 'admin', 'member', 'viewer'),
  async (req: Request, res: Response): Promise<void> => {
    const members = await workspaceService.listMembers(param(req, 'id'));
    res.status(200).json({ members });
  }
);

// POST /workspaces/:id/members — invite member
router.post(
  '/:id/members',
  validate({ params: workspaceIdParamSchema, body: inviteMemberSchema }),
  requireRole('owner', 'admin'),
  async (req: Request, res: Response): Promise<void> => {
    const member = await workspaceService.addMember(param(req, 'id'), req.body);
    res.status(201).json({ member });
  }
);

// PATCH /workspaces/:id/members/:uid — change member role
router.patch(
  '/:id/members/:uid',
  validate({ params: memberParamSchema, body: updateRoleSchema }),
  requireRole('owner', 'admin'),
  async (req: Request, res: Response): Promise<void> => {
    const member = await workspaceService.updateMemberRole(
      param(req, 'id'),
      param(req, 'uid'),
      req.body
    );
    res.status(200).json({ member });
  }
);

// DELETE /workspaces/:id/members/:uid — remove member
router.delete(
  '/:id/members/:uid',
  validate({ params: memberParamSchema }),
  requireRole('owner', 'admin'),
  async (req: Request, res: Response): Promise<void> => {
    await workspaceService.removeMember(param(req, 'id'), param(req, 'uid'));
    res.status(204).send();
  }
);

export default router;
