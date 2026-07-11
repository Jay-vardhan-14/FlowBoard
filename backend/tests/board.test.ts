import request from 'supertest';
import app from '../src/index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

let adminToken: string;
let memberToken: string;
let adminId: string;
let workspaceId: string;
let boardId: string;
let columnIds: string[] = [];

beforeAll(async () => {
  await prisma.$connect();

  // Clean up
  await prisma.user.deleteMany({
    where: {
      email: { in: ['board-admin@flowboard.io', 'board-member@flowboard.io'] },
    },
  });

  // Create admin user
  const adminRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ email: 'board-admin@flowboard.io', password: 'password123', fullName: 'Board Admin' });
  adminToken = adminRes.body.tokens.accessToken;
  adminId = adminRes.body.user.id;

  // Create member user
  const memberRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ email: 'board-member@flowboard.io', password: 'password123', fullName: 'Board Member' });
  memberToken = memberRes.body.tokens.accessToken;

  // Create workspace
  const wsRes = await request(app)
    .post('/api/v1/workspaces')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Board Test Workspace' });
  workspaceId = wsRes.body.workspace.id;

  // Add member to workspace
  await request(app)
    .post(`/api/v1/workspaces/${workspaceId}/members`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ email: 'board-member@flowboard.io', role: 'member' });
});

afterAll(async () => {
  await prisma.workspace.deleteMany({
    where: { slug: { startsWith: 'board-test' } },
  });
  await prisma.user.deleteMany({
    where: {
      email: { in: ['board-admin@flowboard.io', 'board-member@flowboard.io'] },
    },
  });
  await prisma.$disconnect();
});

describe('Board API', () => {
  // --- Create ---

  describe('POST /api/v1/workspaces/:wid/boards', () => {
    it('should create a board with default columns', async () => {
      const res = await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/boards`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Sprint Board', color: '#3B82F6' });

      expect(res.status).toBe(201);
      expect(res.body.board.name).toBe('Sprint Board');
      expect(res.body.board.color).toBe('#3B82F6');
      expect(res.body.board.columns).toHaveLength(4);
      expect(res.body.board.columns.map((c: { name: string }) => c.name)).toEqual([
        'To Do',
        'In Progress',
        'Review',
        'Done',
      ]);

      boardId = res.body.board.id;
      columnIds = res.body.board.columns.map((c: { id: string }) => c.id);
    });

    it('should not allow members (non-admin) to create boards', async () => {
      const res = await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/boards`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ name: 'Member Board' });

      expect(res.status).toBe(403);
    });

    it('should return 401 without auth', async () => {
      const res = await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/boards`)
        .send({ name: 'No Auth Board' });

      expect(res.status).toBe(401);
    });
  });

  // --- List ---

  describe('GET /api/v1/workspaces/:wid/boards', () => {
    it('should list boards in workspace', async () => {
      const res = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/boards`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.boards.length).toBeGreaterThanOrEqual(1);
    });

    it('should allow members to list boards', async () => {
      const res = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/boards`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(200);
    });
  });

  // --- Get by ID ---

  describe('GET /api/v1/boards/:id', () => {
    it('should return board with columns and tasks', async () => {
      const res = await request(app)
        .get(`/api/v1/boards/${boardId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.board.id).toBe(boardId);
      expect(res.body.board.columns).toBeDefined();
      expect(res.body.board.columns.length).toBe(4);
    });

    it('should return 403 for non-member', async () => {
      // Register a user who is not a workspace member
      const outsiderRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: `outsider-${Date.now()}@flowboard.io`,
          password: 'password123',
          fullName: 'Outsider',
        });

      const res = await request(app)
        .get(`/api/v1/boards/${boardId}`)
        .set('Authorization', `Bearer ${outsiderRes.body.tokens.accessToken}`);

      expect(res.status).toBe(403);
    });
  });

  // --- Update ---

  describe('PATCH /api/v1/boards/:id', () => {
    it('should update board name', async () => {
      const res = await request(app)
        .patch(`/api/v1/boards/${boardId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Sprint Board v2' });

      expect(res.status).toBe(200);
      expect(res.body.board.name).toBe('Sprint Board v2');
    });

    it('should not allow members to update boards', async () => {
      const res = await request(app)
        .patch(`/api/v1/boards/${boardId}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ name: 'Member Update' });

      expect(res.status).toBe(403);
    });
  });

  // --- Column Management ---

  describe('PATCH /api/v1/boards/:id/columns', () => {
    it('should rename and reorder columns', async () => {
      const res = await request(app)
        .patch(`/api/v1/boards/${boardId}/columns`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          columns: [
            { id: columnIds[0], name: 'Backlog', position: 0 },
            { id: columnIds[1], name: 'In Progress', position: 1 },
            { id: columnIds[2], name: 'QA', position: 2 },
            { id: columnIds[3], name: 'Shipped', position: 3 },
          ],
        });

      expect(res.status).toBe(200);
      const names = res.body.board.columns.map((c: { name: string }) => c.name);
      expect(names).toEqual(['Backlog', 'In Progress', 'QA', 'Shipped']);
    });

    it('should add a new column', async () => {
      const res = await request(app)
        .patch(`/api/v1/boards/${boardId}/columns`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          columns: [
            { id: columnIds[0], name: 'Backlog', position: 0 },
            { id: columnIds[1], name: 'In Progress', position: 1 },
            { id: columnIds[2], name: 'QA', position: 2 },
            { name: 'Testing', position: 3 },
            { id: columnIds[3], name: 'Shipped', position: 4 },
          ],
        });

      expect(res.status).toBe(200);
      expect(res.body.board.columns.length).toBe(5);
      expect(res.body.board.columns[3].name).toBe('Testing');
    });

    it('should delete an empty column', async () => {
      // Get current columns
      const current = await request(app)
        .get(`/api/v1/boards/${boardId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      const cols = current.body.board.columns;

      // Remove the "Testing" column (index 3)
      const filtered = cols.filter((_: unknown, i: number) => i !== 3);

      const res = await request(app)
        .patch(`/api/v1/boards/${boardId}/columns`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          columns: filtered.map((c: { id: string; name: string }, i: number) => ({
            id: c.id,
            name: c.name,
            position: i,
          })),
        });

      expect(res.status).toBe(200);
      expect(res.body.board.columns.length).toBe(4);
    });
  });

  // --- Archive ---

  describe('DELETE /api/v1/boards/:id', () => {
    it('should archive a board (soft delete)', async () => {
      const res = await request(app)
        .delete(`/api/v1/boards/${boardId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.board.isArchived).toBe(true);
    });

    it('should not archive an already archived board', async () => {
      const res = await request(app)
        .delete(`/api/v1/boards/${boardId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
    });

    it('should not show archived boards in list', async () => {
      const res = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/boards`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const ids = res.body.boards.map((b: { id: string }) => b.id);
      expect(ids).not.toContain(boardId);
    });
  });
});
