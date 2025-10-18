import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { logger, requestLogger } from './utils/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.middleware';
import { uploadAvatar, handleUploadError } from './middleware/upload.middleware';

// Import routes
import userRoutes from './routes/user.routes';
import profileRoutes from './routes/profile.routes';
import preferencesRoutes from './routes/preferences.routes';
import healthRoutes from './routes/health.routes';

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: config.cors.origin,
  credentials: config.cors.credentials,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Compression middleware
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil(config.rateLimit.windowMs / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path.startsWith('/health');
  }
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use(requestLogger);

// Health check routes (no rate limiting)
app.use('/health', healthRoutes);

// API routes
app.use('/api/users', userRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/users', preferencesRoutes);

// Avatar upload route
app.post('/api/users/:id/avatar', 
  (req: any, res: any, next: any) => {
    // Add user ID to request for filename generation
    req.body.userId = req.params.id;
    next();
  },
  uploadAvatar,
  handleUploadError,
  (req: any, res: any) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Update user avatar_url in database
    const { id } = req.params;
    const avatarUrl = `/uploads/${req.file.filename}`;
    
    // This would typically be handled by a service
    // For now, just return the file info
    res.json({
      success: true,
      data: {
        filename: req.file.filename,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        avatar_url: avatarUrl
      },
      message: 'Avatar uploaded successfully'
    });
  }
);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'User Service API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      users: '/api/users',
      profiles: '/api/users/:id/profile',
      preferences: '/api/users/:id/preferences',
      settings: '/api/users/:id/settings'
    }
  });
});

// 404 handler
app.use(notFoundHandler);

// Error handling middleware (must be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

export default app;
