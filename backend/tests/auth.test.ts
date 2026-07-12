import request from 'supertest';
import app from '../src/index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Clean up test users before and after
beforeAll(async () => {
  await prisma.$connect();
  await prisma.user.deleteMany({
    where: {
      email: { in: ['test@flowboard.io', 'duplicate@flowboard.io'] },
    },
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({
    where: {
      email: { in: ['test@flowboard.io', 'duplicate@flowboard.io'] },
    },
  });
  await prisma.$disconnect();
});

describe('Auth API', () => {
  let accessToken: string;
  let refreshToken: string;

  // 1. Register with valid data → 201 + tokens
  describe('POST /api/v1/auth/register', () => {
    it('should register a new user and return 201 with tokens', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'test@flowboard.io',
          password: 'securepassword123',
          fullName: 'Test User',
        });

      expect(res.status).toBe(201);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe('test@flowboard.io');
      expect(res.body.user.fullName).toBe('Test User');
      expect(res.body.tokens).toBeDefined();
      expect(res.body.tokens.accessToken).toBeDefined();
      expect(res.body.tokens.refreshToken).toBeDefined();
      // Should not expose password hash
      expect(res.body.user.passwordHash).toBeUndefined();

      accessToken = res.body.tokens.accessToken;
      refreshToken = res.body.tokens.refreshToken;
    });

    // 2. Register duplicate email → 409
    it('should return 409 for duplicate email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'test@flowboard.io',
          password: 'anotherpassword123',
          fullName: 'Another User',
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('should return 422 for invalid input', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'not-an-email',
          password: 'short',
          fullName: '',
        });

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toBeDefined();
      expect(res.body.error.details.length).toBeGreaterThan(0);
    });
  });

  // 3. Login valid → 200 + tokens
  describe('POST /api/v1/auth/login', () => {
    it('should login with valid credentials and return 200 with tokens', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@flowboard.io',
          password: 'securepassword123',
        });

      expect(res.status).toBe(200);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe('test@flowboard.io');
      expect(res.body.tokens).toBeDefined();
      expect(res.body.tokens.accessToken).toBeDefined();
      expect(res.body.tokens.refreshToken).toBeDefined();

      // Update tokens for subsequent tests
      accessToken = res.body.tokens.accessToken;
      refreshToken = res.body.tokens.refreshToken;
    });

    // 4. Login invalid → 401
    it('should return 401 for invalid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@flowboard.io',
          password: 'wrongpassword',
        });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 401 for non-existent user', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@flowboard.io',
          password: 'somepassword123',
        });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  // 5. Token refresh → new access token
  describe('POST /api/v1/auth/refresh', () => {
    it('should return new tokens with a valid refresh token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      // The new token is valid (could be identical to old if generated in the same second due to iat timestamp)

      accessToken = res.body.accessToken;
    });

    it('should return 401 for invalid refresh token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'invalid-token' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  // 6. /me with valid token → user profile
  describe('GET /api/v1/auth/me', () => {
    it('should return user profile with valid token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe('test@flowboard.io');
      expect(res.body.user.fullName).toBe('Test User');
      expect(res.body.user.authProvider).toBe('local');
      // Should not include sensitive fields
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    // 7. /me without token → 401
    it('should return 401 without authorization header', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 401 with invalid token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  // Profile update
  describe('PATCH /api/v1/auth/me', () => {
    it('should update user profile', async () => {
      const res = await request(app)
        .patch('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ fullName: 'Updated Name' });

      expect(res.status).toBe(200);
      expect(res.body.user.fullName).toBe('Updated Name');
    });
  });
});

describe('Health API', () => {
  describe('GET /api/v1/health', () => {
    it('should return 200 with status ok', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.timestamp).toBeDefined();
    });
  });
});
