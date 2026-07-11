import { prisma } from '../lib/prisma';
import { hashPassword, comparePassword } from '../utils/password';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { AppError } from '../middleware/errorHandler';
import type { RegisterInput, LoginInput, UpdateProfileInput } from '../schemas/auth.schema';

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  authProvider: string;
  createdAt: Date;
}

export async function register(input: RegisterInput): Promise<{ user: UserProfile; tokens: AuthTokens }> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });

  if (existing) {
    throw new AppError(409, 'CONFLICT', 'A user with this email already exists');
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      authProvider: 'local',
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      authProvider: true,
      createdAt: true,
    },
  });

  const tokens: AuthTokens = {
    accessToken: generateAccessToken({ userId: user.id, email: user.email }),
    refreshToken: generateRefreshToken({ userId: user.id, email: user.email }),
  };

  return { user, tokens };
}

export async function login(input: LoginInput): Promise<{ user: UserProfile; tokens: AuthTokens }> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      authProvider: true,
      passwordHash: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user || !user.passwordHash) {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new AppError(401, 'UNAUTHORIZED', 'Account has been deactivated');
  }

  const valid = await comparePassword(input.password, user.passwordHash);

  if (!valid) {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid email or password');
  }

  const tokens: AuthTokens = {
    accessToken: generateAccessToken({ userId: user.id, email: user.email }),
    refreshToken: generateRefreshToken({ userId: user.id, email: user.email }),
  };

  const { passwordHash: _, ...profile } = user;

  return { user: profile, tokens };
}

export async function refreshToken(token: string): Promise<AuthTokens> {
  let payload;

  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, isActive: true },
  });

  if (!user || !user.isActive) {
    throw new AppError(401, 'UNAUTHORIZED', 'User not found or deactivated');
  }

  return {
    accessToken: generateAccessToken({ userId: user.id, email: user.email }),
    refreshToken: generateRefreshToken({ userId: user.id, email: user.email }),
  };
}

export async function getProfile(userId: string): Promise<UserProfile> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      authProvider: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  return user;
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<UserProfile> {
  const user = await prisma.user.update({
    where: { id: userId },
    data: input,
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      authProvider: true,
      createdAt: true,
    },
  });

  return user;
}

export async function googleAuth(profile: {
  googleId: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
}): Promise<{ user: UserProfile; tokens: AuthTokens }> {
  const userSelect = {
    id: true,
    email: true,
    fullName: true,
    avatarUrl: true,
    authProvider: true,
    createdAt: true,
  } as const;

  // Find existing user by googleId or email
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: profile.googleId }, { email: profile.email }],
    },
    select: { ...userSelect, googleId: true },
  });

  let user: UserProfile;

  if (existing) {
    // Link Google account if not already linked
    if (!existing.googleId) {
      user = await prisma.user.update({
        where: { id: existing.id },
        data: {
          googleId: profile.googleId,
          authProvider: 'google',
          avatarUrl: existing.avatarUrl || profile.avatarUrl || null,
        },
        select: userSelect,
      });
    } else {
      user = existing;
    }
  } else {
    // Create new user
    user = await prisma.user.create({
      data: {
        email: profile.email,
        fullName: profile.fullName,
        googleId: profile.googleId,
        avatarUrl: profile.avatarUrl || null,
        authProvider: 'google',
      },
      select: userSelect,
    });
  }

  const tokens: AuthTokens = {
    accessToken: generateAccessToken({ userId: user.id, email: user.email }),
    refreshToken: generateRefreshToken({ userId: user.id, email: user.email }),
  };

  return { user, tokens };
}

