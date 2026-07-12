import request from 'supertest';
import app from '../src/index';

// We mock the RedisStore or just let it hit the real Redis if running.
// Since rate limits are set to 20 for auth, we'll try to hit 21.
describe('Rate Limiter', () => {
  describe('authRateLimiter', () => {
    it('should return 429 and Retry-After header on the 21st request', async () => {
      let res;
      for (let i = 0; i < 21; i++) {
        res = await request(app)
          .post('/api/v1/auth/login')
          .send({ email: 'test@example.com', password: 'wrong' });
      }

      // The 21st request should hit the rate limit
      expect(res).toBeDefined();
      expect(res!.status).toBe(429);
      expect(res!.body.error).toBeDefined();
      expect(res!.body.error.code).toBe('RATE_LIMIT_EXCEEDED');

      // Draft-7 sends both RateLimit headers and Retry-After
      expect(res!.headers['ratelimit-remaining']).toBe('0');
      expect(res!.headers['retry-after']).toBeDefined();
    });
  });
});
