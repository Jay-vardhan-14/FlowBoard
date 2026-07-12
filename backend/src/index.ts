import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import passport from 'passport';
import { config } from './config';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import healthRoutes from './routes/health.routes';
import workspaceRoutes from './routes/workspace.routes';
import boardRoutes from './routes/board.routes';
import taskRoutes from './routes/task.routes';
import { initializeWebSocket } from './websocket';

const app = express();
const httpServer = createServer(app);

// Socket.io — attached to HTTP server
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: config.CORS_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Initialize WebSocket handlers (auth, rooms, presence)
initializeWebSocket(io);

import { globalRateLimiter } from './middleware/rateLimiter';

// --- Middleware ---
app.use(helmet());
app.use(
  cors({
    origin: config.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(passport.initialize());
app.use(globalRateLimiter);

import analyticsRoutes from './routes/analytics.routes';

// --- Routes ---
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/workspaces', workspaceRoutes);
app.use('/api/v1/workspaces', analyticsRoutes);
app.use('/api/v1', boardRoutes);
app.use('/api/v1', taskRoutes);

// --- Error Handler (must be last) ---
app.use(errorHandler);

// --- Start ---
if (process.env.NODE_ENV !== 'test') {
  httpServer.listen(config.PORT, () => {
    console.log(`🚀 FlowBoard backend running on port ${config.PORT}`);
    console.log(`   Environment: ${config.NODE_ENV}`);
  });
}

export default app;
