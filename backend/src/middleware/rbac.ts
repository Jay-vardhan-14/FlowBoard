import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer';

export function requireRole(...allowedRoles: WorkspaceRole[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const userId = req.user?.userId;
    const rawId = req.params.workspaceId ?? req.params.id;
    const workspaceId = typeof rawId === 'string' ? rawId : undefined;

    if (!userId) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
      return;
    }

    if (!workspaceId) {
      res.status(400).json({
        error: {
          code: 'BAD_REQUEST',
          message: 'Workspace ID is required',
        },
      });
      return;
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
    });

    if (!membership) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You are not a member of this workspace',
        },
      });
      return;
    }

    if (!allowedRoles.includes(membership.role as WorkspaceRole)) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `This action requires one of these roles: ${allowedRoles.join(', ')}`,
        },
      });
      return;
    }

    next();
  };
}
