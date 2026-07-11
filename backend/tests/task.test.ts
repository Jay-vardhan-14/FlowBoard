import request from 'supertest';
import app from '../src/index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

let adminToken: string;
let memberToken: string;
let adminId: string;
let memberId: string;
let workspaceId: string;
let boardId: string;
let columnIds: string[] = [];
let taskId: string;
let labelId: string;
let commentId: string;

beforeAll(async () => {
  await prisma.$connect();

  // Clean up
  await prisma.user.deleteMany({
    where: {
      email: { in: ['task-admin@flowboard.io', 'task-member@flowboard.io'] },
    },
  });

  // Create users
  const adminRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ email: 'task-admin@flowboard.io', password: 'password123', fullName: 'Task Admin' });
  adminToken = adminRes.body.tokens.accessToken;
  adminId = adminRes.body.user.id;

  const memberRes = await request(app)
    .post('/api/v1/auth/register')
    .send({ email: 'task-member@flowboard.io', password: 'password123', fullName: 'Task Member' });
  memberToken = memberRes.body.tokens.accessToken;
  memberId = memberRes.body.user.id;

  // Create workspace + add member
  const wsRes = await request(app)
    .post('/api/v1/workspaces')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Task Test Workspace' });
  workspaceId = wsRes.body.workspace.id;

  await request(app)
    .post(`/api/v1/workspaces/${workspaceId}/members`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ email: 'task-member@flowboard.io', role: 'member' });

  // Create board
  const boardRes = await request(app)
    .post(`/api/v1/workspaces/${workspaceId}/boards`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Task Board' });
  boardId = boardRes.body.board.id;
  columnIds = boardRes.body.board.columns.map((c: { id: string }) => c.id);

  // Create a label
  const label = await prisma.label.create({
    data: { workspaceId, name: 'Bug', color: '#EF4444' },
  });
  labelId = label.id;
});

afterAll(async () => {
  await prisma.workspace.deleteMany({
    where: { slug: { startsWith: 'task-test' } },
  });
  await prisma.user.deleteMany({
    where: {
      email: { in: ['task-admin@flowboard.io', 'task-member@flowboard.io'] },
    },
  });
  await prisma.$disconnect();
});

describe('Task API', () => {
  // --- Create ---
  describe('POST /api/v1/boards/:bid/tasks', () => {
    it('should create a task in a column', async () => {
      const res = await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'First Task',
          description: 'Test task description',
          priority: 'high',
          columnId: columnIds[0], // To Do
          assigneeId: memberId,
          labelIds: [labelId],
        });

      expect(res.status).toBe(201);
      expect(res.body.task.title).toBe('First Task');
      expect(res.body.task.priority).toBe('high');
      expect(res.body.task.assignee.id).toBe(memberId);
      expect(res.body.task.labels.length).toBe(1);
      expect(res.body.task.position).toBe(1000);
      taskId = res.body.task.id;
    });

    it('should auto-position subsequent tasks', async () => {
      const res = await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Second Task',
          columnId: columnIds[0],
          priority: 'medium',
        });

      expect(res.status).toBe(201);
      expect(res.body.task.position).toBe(2000);
    });

    it('should allow members to create tasks', async () => {
      const res = await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          title: 'Member Task',
          columnId: columnIds[0],
          priority: 'low',
        });

      expect(res.status).toBe(201);
    });

    it('should reject invalid column ID', async () => {
      const res = await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Bad Column',
          columnId: '00000000-0000-0000-0000-000000000000',
          priority: 'none',
        });

      expect(res.status).toBe(400);
    });
  });

  // --- List ---
  describe('GET /api/v1/boards/:bid/tasks', () => {
    it('should list tasks in a board', async () => {
      const res = await request(app)
        .get(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.tasks.length).toBeGreaterThanOrEqual(3);
    });

    it('should filter tasks by priority', async () => {
      const res = await request(app)
        .get(`/api/v1/boards/${boardId}/tasks?priority=high`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      for (const task of res.body.tasks) {
        expect(task.priority).toBe('high');
      }
    });

    it('should filter tasks by assignee', async () => {
      const res = await request(app)
        .get(`/api/v1/boards/${boardId}/tasks?assigneeId=${memberId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      for (const task of res.body.tasks) {
        expect(task.assigneeId).toBe(memberId);
      }
    });
  });

  // --- Get by ID ---
  describe('GET /api/v1/tasks/:id', () => {
    it('should return task with comments', async () => {
      const res = await request(app)
        .get(`/api/v1/tasks/${taskId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.task.id).toBe(taskId);
      expect(res.body.task.comments).toBeDefined();
    });
  });

  // --- Update ---
  describe('PATCH /api/v1/tasks/:id', () => {
    it('should update task fields', async () => {
      const res = await request(app)
        .patch(`/api/v1/tasks/${taskId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Updated Task', priority: 'urgent' });

      expect(res.status).toBe(200);
      expect(res.body.task.title).toBe('Updated Task');
      expect(res.body.task.priority).toBe('urgent');
    });
  });

  // --- Move ---
  describe('PATCH /api/v1/tasks/:id/move', () => {
    it('should move task to another column', async () => {
      const res = await request(app)
        .patch(`/api/v1/tasks/${taskId}/move`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          columnId: columnIds[1], // In Progress
          position: 0,
        });

      expect(res.status).toBe(200);
      expect(res.body.task.columnId).toBe(columnIds[1]);
    });

    it('should reorder within the same column', async () => {
      // Create another task in the same column
      const newTask = await request(app)
        .post(`/api/v1/boards/${boardId}/tasks`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Reorder Target',
          columnId: columnIds[1],
          priority: 'none',
        });

      // Move first task after the new one
      const res = await request(app)
        .patch(`/api/v1/tasks/${taskId}/move`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          columnId: columnIds[1],
          position: 1,
        });

      expect(res.status).toBe(200);
      expect(res.body.task.columnId).toBe(columnIds[1]);
    });
  });

  // --- Labels ---
  describe('Task Labels', () => {
    it('should add a label to a task', async () => {
      // First remove existing labels
      const task = await request(app)
        .get(`/api/v1/tasks/${taskId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Remove if already attached
      if (task.body.task.labels.length > 0) {
        for (const tl of task.body.task.labels) {
          await request(app)
            .delete(`/api/v1/tasks/${taskId}/labels/${tl.label.id}`)
            .set('Authorization', `Bearer ${adminToken}`);
        }
      }

      const res = await request(app)
        .post(`/api/v1/tasks/${taskId}/labels`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ labelId });

      expect(res.status).toBe(200);
      expect(res.body.task.labels.length).toBe(1);
    });

    it('should reject duplicate label', async () => {
      const res = await request(app)
        .post(`/api/v1/tasks/${taskId}/labels`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ labelId });

      expect(res.status).toBe(409);
    });

    it('should remove a label from a task', async () => {
      const res = await request(app)
        .delete(`/api/v1/tasks/${taskId}/labels/${labelId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.task.labels.length).toBe(0);
    });
  });

  // --- Comments ---
  describe('Task Comments', () => {
    it('should add a comment', async () => {
      const res = await request(app)
        .post(`/api/v1/tasks/${taskId}/comments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ content: 'This is a test comment' });

      expect(res.status).toBe(201);
      expect(res.body.comment.content).toBe('This is a test comment');
      commentId = res.body.comment.id;
    });

    it('should list comments', async () => {
      const res = await request(app)
        .get(`/api/v1/tasks/${taskId}/comments`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.comments.length).toBeGreaterThanOrEqual(1);
    });

    it('should not allow others to delete a comment', async () => {
      const res = await request(app)
        .delete(`/api/v1/comments/${commentId}`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(403);
    });

    it('should delete own comment', async () => {
      const res = await request(app)
        .delete(`/api/v1/comments/${commentId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
    });
  });

  // --- Activity Log ---
  describe('Activity Log', () => {
    it('should return board activity', async () => {
      const res = await request(app)
        .get(`/api/v1/boards/${boardId}/activity`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.activities).toBeDefined();
      expect(res.body.activities.length).toBeGreaterThan(0);
    });

    it('should return task activity', async () => {
      const res = await request(app)
        .get(`/api/v1/tasks/${taskId}/activity`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.activities).toBeDefined();
    });
  });

  // --- Delete ---
  describe('DELETE /api/v1/tasks/:id', () => {
    it('should delete a task', async () => {
      const res = await request(app)
        .delete(`/api/v1/tasks/${taskId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.task.id).toBe(taskId);
    });

    it('should return 404 for deleted task', async () => {
      const res = await request(app)
        .get(`/api/v1/tasks/${taskId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });
});
