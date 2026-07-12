import { PrismaClient } from '@prisma/client';
import { redis } from '../src/lib/redis';

const prisma = new PrismaClient();

beforeAll(async () => {
  await redis.flushall();
});

// This runs after the test framework is installed, so beforeAll/afterAll are available.
afterAll(async () => {
  await prisma.$disconnect();
  await redis.quit();
});
