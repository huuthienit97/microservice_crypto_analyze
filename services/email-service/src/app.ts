import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { logger, requestLogger } from './utils/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.middleware';
import { queueService } from './services/queue.service';
import { templateService } from './services/template.service';

// Import routes
import emailRoutes from './routes/email.routes';
import templateRoutes from './routes/template.routes';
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
app.use('/api/emails', emailRoutes);
app.use('/api/templates', templateRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Email Service API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      emails: '/api/emails',
      send: 'POST /api/emails/send',
      queue: 'POST /api/emails/queue',
      verify: 'POST /api/emails/verify',
      logs: 'GET /api/emails/logs',
      queueStatus: 'GET /api/emails/queue/status',
      templates: 'GET /api/templates',
      createTemplate: 'POST /api/templates',
      renderTemplate: 'POST /api/templates/render'
    }
  });
});

// 404 handler
app.use(notFoundHandler);

// Error handling middleware (must be last)
app.use(errorHandler);

// Initialize services
const initializeServices = async () => {
  try {
    // Preload templates
    await templateService.preloadTemplates();
    logger.info('Templates preloaded successfully');
    
    // Start queue processor
    queueService.startQueueProcessor();
    logger.info('Queue processor started');
    
  } catch (error: any) {
    logger.error('Failed to initialize services', { error: error.message });
  }
};

// Initialize services on startup
initializeServices();

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  queueService.stopQueueProcessor();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  queueService.stopQueueProcessor();
  process.exit(0);
});

export default app;
