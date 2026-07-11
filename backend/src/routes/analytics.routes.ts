import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import * as analyticsService from '../services/analytics.service';

const router = Router();

// GET /api/v1/workspaces/:id/dashboard
router.get(
  '/:id/dashboard',
  authenticate,
  requireRole('owner', 'admin', 'member', 'viewer'),
  async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const dashboard = await analyticsService.getWorkspaceDashboard(id);
    res.status(200).json(dashboard);
  }
);

// We can add board-level analytics here if needed later
// router.get('/boards/:id/analytics', ...)

export default router;
