import request from 'supertest';
import app from '../src/index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

let ownerToken: string;
let memberToken: string;
let viewerToken: string;
let ownerId: string;
let memberId: string;
let viewerId: string;
let workspaceId: string;

beforeAll(async () => {
  await prisma.$connect();

  // Clean up test data
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          'ws-owner@flowboard.io',
          'ws-member@flowboard.io',
          'ws-viewer@flowboard.io',
        ],
      },
    },
  });

  // Create owner
  const ownerRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ email: 'ws-owner@flowboard.io', password: 'password123', fullName: 'WS Owner' });
  ownerToken = ownerRes.body.tokens.accessToken;
  ownerId = ownerRes.body.user.id;

  // Create member user (not yet in workspace)
  const memberRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ email: 'ws-member@flowboard.io', password: 'password123', fullName: 'WS Member' });
  memberToken = memberRes.body.tokens.accessToken;
  memberId = memberRes.body.user.id;

  // Create viewer user
  const viewerRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ email: 'ws-viewer@flowboard.io', password: 'password123', fullName: 'WS Viewer' });
  viewerToken = viewerRes.body.tokens.accessToken;
  viewerId = viewerRes.body.user.id;
});

afterAll(async () => {
  // Clean up
  await prisma.workspaceMember.deleteMany({
    where: { workspace: { slug: { startsWith: 'test-workspace' } } },
  });
  await prisma.workspace.deleteMany({
    where: { slug: { startsWith: 'test-workspace' } },
  });
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          'ws-owner@flowboard.io',
          'ws-member@flowboard.io',
          'ws-viewer@flowboard.io',
        ],
      },
    },
  });
  await prisma.$disconnect();
});

describe('Workspace API', () => {
  // --- CRUD ---

  describe('POST /api/v1/workspaces', () => {
    it('should create a workspace and auto-add creator as owner', async () => {
      const res = await request(app)
        .post('/api/v1/workspaces')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Test Workspace', description: 'A test workspace' });

      expect(res.status).toBe(201);
      expect(res.body.workspace).toBeDefined();
      expect(res.body.workspace.name).toBe('Test Workspace');
      expect(res.body.workspace.slug).toMatch(/^test-workspace/);
      workspaceId = res.body.workspace.id;
    });

    it('should return 401 without auth', async () => {
      const res = await request(app)
        .post('/api/v1/workspaces')
        .send({ name: 'No Auth Workspace' });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/workspaces', () => {
    it('should list workspaces the user belongs to', async () => {
      const res = await request(app)
        .get('/api/v1/workspaces')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.workspaces.length).toBeGreaterThanOrEqual(1);
      expect(res.body.workspaces[0].role).toBe('owner');
    });
  });

  describe('GET /api/v1/workspaces/:id', () => {
    it('should return workspace details for a member', async () => {
      const res = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.workspace.name).toBe('Test Workspace');
      expect(res.body.workspace.role).toBe('owner');
    });

    it('should return 403 for non-member', async () => {
      const res = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('PATCH /api/v1/workspaces/:id', () => {
    it('should update workspace name (owner)', async () => {
      const res = await request(app)
        .patch(`/api/v1/workspaces/${workspaceId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Test Workspace Updated' });

      expect(res.status).toBe(200);
      expect(res.body.workspace.name).toBe('Test Workspace Updated');
    });
  });

  // --- Member Management ---

  describe('POST /api/v1/workspaces/:id/members', () => {
    it('should invite a member by email', async () => {
      const res = await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/members`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: 'ws-member@flowboard.io', role: 'member' });

      expect(res.status).toBe(201);
      expect(res.body.member.role).toBe('member');
      expect(res.body.member.user.email).toBe('ws-member@flowboard.io');
    });

    it('should return 409 for duplicate member', async () => {
      const res = await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/members`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: 'ws-member@flowboard.io', role: 'member' });

      expect(res.status).toBe(409);
    });

    it('should return 403 when a viewer tries to add members', async () => {
      // First add viewer
      await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/members`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: 'ws-viewer@flowboard.io', role: 'viewer' });

      // Viewer tries to add — should fail
      const res = await request(app)
        .post(`/api/v1/workspaces/${workspaceId}/members`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ email: 'nonexistent@flowboard.io', role: 'member' });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/v1/workspaces/:id/members', () => {
    it('should list all members', async () => {
      const res = await request(app)
        .get(`/api/v1/workspaces/${workspaceId}/members`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.members.length).toBe(3); // owner + member + viewer
    });
  });

  describe('PATCH /api/v1/workspaces/:id/members/:uid', () => {
    it('should update member role', async () => {
      const res = await request(app)
        .patch(`/api/v1/workspaces/${workspaceId}/members/${memberId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'admin' });

      expect(res.status).toBe(200);
      expect(res.body.member.role).toBe('admin');
    });

    it('should not allow changing owner role', async () => {
      const res = await request(app)
        .patch(`/api/v1/workspaces/${workspaceId}/members/${ownerId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'member' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/v1/workspaces/:id/members/:uid', () => {
    it('should remove a member', async () => {
      const res = await request(app)
        .delete(`/api/v1/workspaces/${workspaceId}/members/${viewerId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(204);
    });

    it('should not allow removing the owner', async () => {
      const res = await request(app)
        .delete(`/api/v1/workspaces/${workspaceId}/members/${ownerId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(403);
    });

    it('should not allow member to delete workspace', async () => {
      const res = await request(app)
        .delete(`/api/v1/workspaces/${workspaceId}`)
        .set('Authorization', `Bearer ${memberToken}`);

      // memberToken is now admin from the role update, but still not owner
      expect(res.status).toBe(403);
    });
  });

  // --- Slug Generation ---

  describe('Slug generation', () => {
    it('should generate unique slugs for duplicate names', async () => {
      const res1 = await request(app)
        .post('/api/v1/workspaces')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Test Workspace' });

      const res2 = await request(app)
        .post('/api/v1/workspaces')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Test Workspace' });

      expect(res1.status).toBe(201);
      expect(res2.status).toBe(201);
      expect(res1.body.workspace.slug).not.toBe(res2.body.workspace.slug);
    });
  });

  // --- Delete ---

  describe('DELETE /api/v1/workspaces/:id', () => {
    it('should delete workspace (owner only)', async () => {
      const res = await request(app)
        .delete(`/api/v1/workspaces/${workspaceId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(204);
    });
  });
});
