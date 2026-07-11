import { prisma } from '../lib/prisma';
import { generateSlug } from '../utils/slug';
import { AppError } from '../middleware/errorHandler';
import type { CreateWorkspaceInput, UpdateWorkspaceInput, InviteMemberInput, UpdateRoleInput } from '../schemas/workspace.schema';

// --- Workspace CRUD ---

export async function create(userId: string, input: CreateWorkspaceInput) {
  const slug = await generateSlug(input.name);

  const workspace = await prisma.workspace.create({
    data: {
      name: input.name,
      description: input.description ?? null,
      slug,
      ownerId: userId,
      members: {
        create: { userId, role: 'owner' },
      },
    },
    include: {
      _count: { select: { members: true } },
    },
  });

  return workspace;
}

export async function list(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: {
        include: {
          _count: { select: { members: true, boards: true } },
        },
      },
    },
    orderBy: { joinedAt: 'asc' },
  });

  return memberships.map((m) => ({
    ...m.workspace,
    role: m.role,
  }));
}

export async function getById(workspaceId: string, userId: string) {
  // Verify membership
  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });

  if (!membership) {
    throw new AppError(403, 'FORBIDDEN', 'You are not a member of this workspace');
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      _count: { select: { members: true, boards: true } },
      owner: {
        select: { id: true, email: true, fullName: true, avatarUrl: true },
      },
    },
  });

  if (!workspace) {
    throw new AppError(404, 'NOT_FOUND', 'Workspace not found');
  }

  return { ...workspace, role: membership.role };
}

export async function update(workspaceId: string, input: UpdateWorkspaceInput) {
  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.description !== undefined && { description: input.description }),
    },
    include: {
      _count: { select: { members: true } },
    },
  });

  return workspace;
}

export async function remove(workspaceId: string, userId: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
  });

  if (!workspace) {
    throw new AppError(404, 'NOT_FOUND', 'Workspace not found');
  }

  if (workspace.ownerId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Only the workspace owner can delete it');
  }

  await prisma.workspace.delete({ where: { id: workspaceId } });
}

// --- Member Management ---

export async function listMembers(workspaceId: string) {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: {
      user: {
        select: { id: true, email: true, fullName: true, avatarUrl: true },
      },
    },
    orderBy: { joinedAt: 'asc' },
  });

  return members.map((m) => ({
    id: m.id,
    role: m.role,
    joinedAt: m.joinedAt,
    user: m.user,
  }));
}

export async function addMember(workspaceId: string, input: InviteMemberInput) {
  // Find user by email
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'No user found with this email');
  }

  // Check if already a member
  const existing = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: user.id } },
  });

  if (existing) {
    throw new AppError(409, 'CONFLICT', 'User is already a member of this workspace');
  }

  const membership = await prisma.workspaceMember.create({
    data: {
      workspaceId,
      userId: user.id,
      role: input.role,
    },
    include: {
      user: {
        select: { id: true, email: true, fullName: true, avatarUrl: true },
      },
    },
  });

  return {
    id: membership.id,
    role: membership.role,
    joinedAt: membership.joinedAt,
    user: membership.user,
  };
}

export async function updateMemberRole(
  workspaceId: string,
  targetUserId: string,
  input: UpdateRoleInput
) {
  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
  });

  if (!membership) {
    throw new AppError(404, 'NOT_FOUND', 'Member not found in this workspace');
  }

  // Cannot change owner's role
  if (membership.role === 'owner') {
    throw new AppError(403, 'FORBIDDEN', 'Cannot change the role of the workspace owner');
  }

  const updated = await prisma.workspaceMember.update({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
    data: { role: input.role },
    include: {
      user: {
        select: { id: true, email: true, fullName: true, avatarUrl: true },
      },
    },
  });

  return {
    id: updated.id,
    role: updated.role,
    joinedAt: updated.joinedAt,
    user: updated.user,
  };
}

export async function removeMember(workspaceId: string, targetUserId: string) {
  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
  });

  if (!membership) {
    throw new AppError(404, 'NOT_FOUND', 'Member not found in this workspace');
  }

  // Cannot remove the owner
  if (membership.role === 'owner') {
    throw new AppError(403, 'FORBIDDEN', 'Cannot remove the workspace owner');
  }

  await prisma.workspaceMember.delete({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
  });
}
