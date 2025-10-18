import { Router } from 'express';
import { healthCheck, getStats } from '../controllers/health.controller';

const router = Router();

// Health check endpoint (no authentication required)
router.get('/', healthCheck);

// Service statistics endpoint (no authentication required)
router.get('/stats', getStats);

export default router;
