import { Router } from 'express';
import { emailController } from '../controllers/email.controller';
import { validate, validateUUID } from '../middleware/validation.middleware';
import { 
  sendEmailSchema, 
  queueEmailSchema, 
  verifyEmailSchema,
  emailLogQuerySchema,
  userRegisteredWebhookSchema,
  passwordResetWebhookSchema
} from '../middleware/validation.middleware';

const router = Router();

// Email sending routes
router.post('/send', 
  validate(sendEmailSchema, 'body'),
  emailController.sendEmail
);

router.post('/queue', 
  validate(queueEmailSchema, 'body'),
  emailController.queueEmail
);

// Verification routes
router.post('/verify', 
  validate(verifyEmailSchema, 'body'),
  emailController.verifyEmailToken
);

router.post('/resend-verification', 
  emailController.resendVerificationEmail
);

// Specific email types
router.post('/verification', 
  emailController.sendVerificationEmail
);

router.post('/welcome', 
  emailController.sendWelcomeEmail
);

router.post('/password-reset', 
  emailController.sendPasswordResetEmail
);

// Queue management
router.get('/queue/status', 
  emailController.getQueueStatus
);

router.post('/queue/process', 
  emailController.processQueue
);

router.post('/queue/retry', 
  emailController.retryFailedEmails
);

router.post('/queue/cleanup', 
  emailController.cleanupOldEmails
);

// Email logs
router.get('/logs', 
  validate(emailLogQuerySchema, 'query'),
  emailController.getEmailLogs
);

// Webhooks
router.post('/webhooks/user-registered', 
  validate(userRegisteredWebhookSchema, 'body'),
  emailController.userRegisteredWebhook
);

router.post('/webhooks/password-reset', 
  validate(passwordResetWebhookSchema, 'body'),
  emailController.passwordResetWebhook
);

export default router;
