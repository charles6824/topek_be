import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import divisionRoutes from './routes/divisionRoutes.js';
import equipmentRoutes from './routes/equipmentRoutes.js';
import leadRoutes from './routes/leadRoutes.js';
import auditLogRoutes from './routes/auditLogRoutes.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import { getDbStatus } from './config/db.js';

dotenv.config();

const app: Application = express();

// Trust first reverse proxy (cPanel Apache/LiteSpeed, Vercel, Nginx) for accurate rate-limiting & secure cookies
app.set('trust proxy', 1);

// Security Middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const rawOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim().replace(/\/$/, ''))
  : [];

const defaultOrigins = [
  'https://topekconstruction.com',
  'https://www.topekconstruction.com',
  'http://topekconstruction.com',
  'http://www.topekconstruction.com',
  'https://topekfe-five.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
];

const allowedOrigins = Array.from(new Set([...rawOrigins, ...defaultOrigins]));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(origin) || allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      // Automatically permit Vercel preview & production deployments
      if (/^https:\/\/.*\.vercel\.app\/?$/.test(origin)) return callback(null, true);
      return callback(new Error(`Blocked by CORS security policy: ${origin}`));
    },
    credentials: true,
  })
);

app.use(cookieParser(process.env.COOKIE_SECRET));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check handler (available at /, /health, and /api/health before rate limiting)
const healthHandler = (_req: Request, res: Response) => {
  const db = getDbStatus();
  res.status(200).json({
    status: db.readyState === 1 ? 'online' : 'degraded',
    service: 'TOPEK Construction Limited API',
    cac: 'RC 1946874',
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.floor(process.uptime()),
    database: db,
    timestamp: new Date().toISOString(),
  });
};

app.get('/', healthHandler);
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// Global API rate limiting
app.use('/api', apiLimiter);

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/divisions', divisionRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/audit-logs', auditLogRoutes);

// Centralized error handler
app.use(errorHandler);

export default app;
