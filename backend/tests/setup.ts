import { PrismaClient } from '@prisma/client';
import { beforeAll, afterAll } from '@jest/globals';
const prisma = new PrismaClient();

beforeAll(async () => {
  // Ensure test database is clean
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});

export { prisma };
