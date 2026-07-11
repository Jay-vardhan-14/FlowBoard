import { Server as SocketIOServer, Socket } from 'socket.io';
import { verifyAccessToken, TokenPayload } from '../utils/jwt';
import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';

let ioInstance: SocketIOServer | null = null;

/**
 * Get the Socket.io instance. Returns null if not initialized.
 * Used by REST routes to emit events after mutations.
 */
export function getIO(): SocketIOServer | null {
  return ioInstance;
}

/**
 * Initialize WebSocket handlers on the Socket.io server.
 */
export function initializeWebSocket(io: SocketIOServer): void {
  ioInstance = io;

  // --- Authentication Middleware ---
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;

    if (!token || typeof token !== 'string') {
      return next(new Error('Authentication required'));
    }

    try {
      const payload = verifyAccessToken(token);
      (socket as Socket & { user: TokenPayload }).user = payload;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  // --- Connection Handler ---
  io.on('connection', (socket: Socket) => {
    const user = (socket as Socket & { user: TokenPayload }).user;
    console.log(`[WS] Connected: ${user.email} (${socket.id})`);

    // --- Board Room Management ---

    socket.on('board:join', async (boardId: string) => {
      if (!boardId || typeof boardId !== 'string') return;

      try {
        // Verify user has access to this board's workspace
        const board = await prisma.board.findUnique({
          where: { id: boardId },
          select: { workspaceId: true },
        });

        if (!board) {
          socket.emit('error', { message: 'Board not found' });
          return;
        }

        const membership = await prisma.workspaceMember.findUnique({
          where: {
            workspaceId_userId: {
              workspaceId: board.workspaceId,
              userId: user.userId,
            },
          },
        });

        if (!membership) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        const roomName = `board:${boardId}`;
        await socket.join(roomName);

        // Track presence in Redis
        await trackPresence(boardId, user.userId, user.email);

        // Broadcast presence update
        const presenceList = await getPresence(boardId);
        io.to(roomName).emit('presence:update', { boardId, users: presenceList });

        socket.emit('board:joined', { boardId });
        console.log(`[WS] ${user.email} joined board:${boardId}`);
      } catch (err) {
        console.error('[WS] board:join error:', err);
        socket.emit('error', { message: 'Failed to join board' });
      }
    });

    socket.on('board:leave', async (boardId: string) => {
      if (!boardId || typeof boardId !== 'string') return;

      const roomName = `board:${boardId}`;
      await socket.leave(roomName);

      // Remove presence
      await removePresence(boardId, user.userId);

      const presenceList = await getPresence(boardId);
      io.to(roomName).emit('presence:update', { boardId, users: presenceList });

      console.log(`[WS] ${user.email} left board:${boardId}`);
    });

    // --- Cursor / Typing Indicators (optional real-time features) ---

    socket.on('task:typing', (data: { boardId: string; taskId: string }) => {
      if (!data.boardId || !data.taskId) return;
      socket.to(`board:${data.boardId}`).emit('task:typing', {
        taskId: data.taskId,
        userId: user.userId,
        email: user.email,
      });
    });

    socket.on('task:stopTyping', (data: { boardId: string; taskId: string }) => {
      if (!data.boardId || !data.taskId) return;
      socket.to(`board:${data.boardId}`).emit('task:stopTyping', {
        taskId: data.taskId,
        userId: user.userId,
      });
    });

    // --- Disconnect ---

    socket.on('disconnect', async () => {
      console.log(`[WS] Disconnected: ${user.email} (${socket.id})`);

      // Clean up presence from all boards
      await cleanupPresence(user.userId, io);
    });
  });
}

// --- Presence Tracking (Redis-backed, Step 17) ---

const PRESENCE_TTL = 120; // 2 minutes
const PRESENCE_KEY_PREFIX = 'presence:board:';
const USER_BOARDS_PREFIX = 'user:boards:';

/**
 * Track a user's presence on a board.
 */
async function trackPresence(
  boardId: string,
  userId: string,
  email: string
): Promise<void> {
  try {
    const key = `${PRESENCE_KEY_PREFIX}${boardId}`;
    const userKey = `${USER_BOARDS_PREFIX}${userId}`;

    // Add user to board's presence set with metadata
    await redis.hset(key, userId, JSON.stringify({ userId, email, joinedAt: Date.now() }));
    await redis.expire(key, PRESENCE_TTL);

    // Track which boards this user is in (for cleanup on disconnect)
    await redis.sadd(userKey, boardId);
    await redis.expire(userKey, PRESENCE_TTL);
  } catch (err) {
    console.error('[Presence] trackPresence error:', err);
  }
}

/**
 * Remove a user's presence from a board.
 */
async function removePresence(boardId: string, userId: string): Promise<void> {
  try {
    const key = `${PRESENCE_KEY_PREFIX}${boardId}`;
    const userKey = `${USER_BOARDS_PREFIX}${userId}`;

    await redis.hdel(key, userId);
    await redis.srem(userKey, boardId);
  } catch (err) {
    console.error('[Presence] removePresence error:', err);
  }
}

/**
 * Get all users currently present on a board.
 */
async function getPresence(
  boardId: string
): Promise<Array<{ userId: string; email: string; joinedAt: number }>> {
  try {
    const key = `${PRESENCE_KEY_PREFIX}${boardId}`;
    const entries = await redis.hgetall(key);

    return Object.values(entries).map((v) => JSON.parse(v));
  } catch (err) {
    console.error('[Presence] getPresence error:', err);
    return [];
  }
}

/**
 * Clean up all presence entries for a disconnected user.
 */
async function cleanupPresence(userId: string, io: SocketIOServer): Promise<void> {
  try {
    const userKey = `${USER_BOARDS_PREFIX}${userId}`;
    const boardIds = await redis.smembers(userKey);

    for (const boardId of boardIds) {
      await removePresence(boardId, userId);

      const presenceList = await getPresence(boardId);
      io.to(`board:${boardId}`).emit('presence:update', { boardId, users: presenceList });
    }

    await redis.del(userKey);
  } catch (err) {
    console.error('[Presence] cleanupPresence error:', err);
  }
}
