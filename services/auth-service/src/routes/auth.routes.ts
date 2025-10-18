import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate, validateUUID } from '../middleware/validation.middleware';
import { 
  loginSchema, 
  registerSchema, 
  refreshTokenSchema, 
  verifyTokenSchema, 
  logoutSchema 
} from '../middleware/validation.middleware';
import { authenticateToken, authRateLimit } from '../middleware/auth.middleware';

const router = Router();

// Public routes (no authentication required)
router.post('/register', 
  authRateLimit,
  validate(registerSchema, 'body'),
  authController.register
);

router.post('/login', 
  authRateLimit,
  validate(loginSchema, 'body'),
  authController.login
);

router.post('/logout', 
  validate(logoutSchema, 'body'),
  authController.logout
);

router.post('/verify-email', 
  authRateLimit,
  authController.verifyEmail
);

router.post('/refresh', 
  validate(refreshTokenSchema, 'body'),
  authController.refreshToken
);

router.post('/verify', 
  validate(verifyTokenSchema, 'body'),
  authController.verifyToken
);

// Protected routes (authentication required)
router.get('/me', 
  authenticateToken,
  authController.getCurrentUser
);

router.get('/stats', 
  authenticateToken,
  authController.getAuthStats
);

router.get('/login-history', 
  authenticateToken,
  authController.getLoginHistory
);

router.post('/revoke-all-sessions', 
  authenticateToken,
  authController.revokeAllSessions
);

export default router;
