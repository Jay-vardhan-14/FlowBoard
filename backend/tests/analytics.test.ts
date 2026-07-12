import request from 'supertest';
import app from '../src/index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Analytics API', () => {
  let accessToken: string;
  let workspaceId: string;

  beforeAll(async () => {
    // 1. Create a user
    const resReg = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'analytics@flowboard.io',
        password: 'password123',
        fullName: 'Analytics User',
      });
    accessToken = resReg.body.tokens?.accessToken;
    
    // 2. Create a workspace
    const resWs = await request(app)
      .post('/api/v1/workspaces')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Analytics Workspace' });
    
    workspaceId = resWs.body.workspace.id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.user.deleteMany({ where: { email: 'analytics@flowboard.io' } });
    await prisma.$disconnect();
  });

  describe('GET /api/v1/workspaces/:id/dashboard', () => {
    it('should return dashboard metrics for the workspace', async () => {
      const res = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/dashboard`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.totalTasks).toBeDefined();
      expect(res.body.tasksCompletedThisWeek).toBeDefined();
      expect(res.body.overdueCount).toBeDefined();
      expect(res.body.inProgressCount).toBeDefined();
      expect(res.body.completionTrend).toBeInstanceOf(Array);
      expect(res.body.boardProgress).toBeInstanceOf(Array);
      expect(res.body.assigneeBreakdown).toBeInstanceOf(Array);
    });

    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/dashboard`);
      expect(res.status).toBe(401);
    });
  });
});
