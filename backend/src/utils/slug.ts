import crypto from 'crypto';
import { prisma } from '../lib/prisma';

export async function generateSlug(name: string): Promise<string> {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  let slug = base;
  let exists = await prisma.workspace.findFirst({ where: { slug } });

  while (exists) {
    const suffix = crypto.randomBytes(3).toString('hex');
    slug = `${base}-${suffix}`;
    exists = await prisma.workspace.findFirst({ where: { slug } });
  }

  return slug;
}
