import { Request, Response } from 'express';
import { emailService } from '../services/email.service';
import { queueService } from '../services/queue.service';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';
import { asyncHandler } from '../middleware/errorHandler.middleware';

export class EmailController {
  /**
   * Send email directly
   */
  sendEmail = asyncHandler(async (req: Request, res: Response) => {
    const emailData = req.body;
    
    const result = await emailService.sendEmail(emailData);
    
    logger.info('Email sent via API', { 
      to: emailData.to, 
      subject: emailData.subject 
    });
    
    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Email sent successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Queue email for sending
   */
  queueEmail = asyncHandler(async (req: Request, res: Response) => {
    const queueData = req.body;
    
    const queueId = await emailService.queueEmail(queueData);
    
    logger.info('Email queued via API', { 
      queueId, 
      to: queueData.to_email 
    });
    
    const response: ApiResponse = {
      success: true,
      data: { queueId },
      message: 'Email queued successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Send verification email
   */
  sendVerificationEmail = asyncHandler(async (req: Request, res: Response) => {
    const { user_id, email, first_name, last_name } = req.body;
    
    const queueId = await emailService.sendVerificationEmail(
      user_id, 
      email, 
      first_name, 
      last_name
    );
    
    logger.info('Verification email queued via API', { 
      queueId, 
      user_id, 
      email 
    });
    
    const response: ApiResponse = {
      success: true,
      data: { queueId },
      message: 'Verification email queued successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Send welcome email
   */
  sendWelcomeEmail = asyncHandler(async (req: Request, res: Response) => {
    const { user_id, email, first_name, last_name } = req.body;
    
    const queueId = await emailService.sendWelcomeEmail(
      user_id, 
      email, 
      first_name, 
      last_name
    );
    
    logger.info('Welcome email queued via API', { 
      queueId, 
      user_id, 
      email 
    });
    
    const response: ApiResponse = {
      success: true,
      data: { queueId },
      message: 'Welcome email queued successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Send password reset email
   */
  sendPasswordResetEmail = asyncHandler(async (req: Request, res: Response) => {
    const { user_id, email, reset_token } = req.body;
    
    const queueId = await emailService.sendPasswordResetEmail(
      user_id, 
      email, 
      reset_token
    );
    
    logger.info('Password reset email queued via API', { 
      queueId, 
      user_id, 
      email 
    });
    
    const response: ApiResponse = {
      success: true,
      data: { queueId },
      message: 'Password reset email queued successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Verify email token
   */
  verifyEmailToken = asyncHandler(async (req: Request, res: Response) => {
    const verifyData = req.body;
    
    const result = await emailService.verifyEmailToken(verifyData);
    
    const response: ApiResponse = {
      success: true,
      data: result,
      message: result.valid ? 'Email verified successfully' : 'Invalid or expired token'
    };
    
    res.json(response);
  });

  /**
   * Resend verification email
   */
  resendVerificationEmail = asyncHandler(async (req: Request, res: Response) => {
    const { user_id, email } = req.body;
    
    const queueId = await emailService.resendVerificationEmail(user_id, email);
    
    logger.info('Verification email resent via API', { 
      queueId, 
      user_id, 
      email 
    });
    
    const response: ApiResponse = {
      success: true,
      data: { queueId },
      message: 'Verification email resent successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Get email logs
   */
  getEmailLogs = asyncHandler(async (req: Request, res: Response) => {
    const params = req.query;
    
    const result = await emailService.getEmailLogs(params);
    
    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Email logs retrieved successfully'
    };
    
    res.json(response);
  });

  /**
   * Get queue status
   */
  getQueueStatus = asyncHandler(async (req: Request, res: Response) => {
    const status = await queueService.getQueueStatus();
    
    const response: ApiResponse = {
      success: true,
      data: status,
      message: 'Queue status retrieved successfully'
    };
    
    res.json(response);
  });

  /**
   * Process queue manually
   */
  processQueue = asyncHandler(async (req: Request, res: Response) => {
    const result = await queueService.forceProcessQueue();
    
    logger.info('Queue processed manually via API', result);
    
    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Queue processed successfully'
    };
    
    res.json(response);
  });

  /**
   * Retry failed emails
   */
  retryFailedEmails = asyncHandler(async (req: Request, res: Response) => {
    const retriedCount = await queueService.retryFailedEmails();
    
    logger.info('Failed emails retried via API', { count: retriedCount });
    
    const response: ApiResponse = {
      success: true,
      data: { retriedCount },
      message: `${retriedCount} failed emails queued for retry`
    };
    
    res.json(response);
  });

  /**
   * Cleanup old emails
   */
  cleanupOldEmails = asyncHandler(async (req: Request, res: Response) => {
    const { days_old = 7 } = req.body;
    
    const deletedCount = await queueService.cleanupOldEmails(days_old);
    
    logger.info('Old emails cleaned up via API', { count: deletedCount, daysOld: days_old });
    
    const response: ApiResponse = {
      success: true,
      data: { deletedCount },
      message: `${deletedCount} old emails cleaned up`
    };
    
    res.json(response);
  });

  /**
   * Webhook for user registered
   */
  userRegisteredWebhook = asyncHandler(async (req: Request, res: Response) => {
    const { user_id, email, first_name, last_name, verification_token } = req.body;
    
    // Send verification email
    const verificationQueueId = await emailService.sendVerificationEmail(
      user_id, 
      email, 
      first_name, 
      last_name
    );
    
    // Send welcome email
    const welcomeQueueId = await emailService.sendWelcomeEmail(
      user_id, 
      email, 
      first_name, 
      last_name
    );
    
    logger.info('User registered webhook processed', { 
      user_id, 
      email, 
      verificationQueueId, 
      welcomeQueueId 
    });
    
    const response: ApiResponse = {
      success: true,
      data: { verificationQueueId, welcomeQueueId },
      message: 'User registration emails queued successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Webhook for password reset
   */
  passwordResetWebhook = asyncHandler(async (req: Request, res: Response) => {
    const { user_id, email, reset_token } = req.body;
    
    const queueId = await emailService.sendPasswordResetEmail(
      user_id, 
      email, 
      reset_token
    );
    
    logger.info('Password reset webhook processed', { 
      user_id, 
      email, 
      queueId 
    });
    
    const response: ApiResponse = {
      success: true,
      data: { queueId },
      message: 'Password reset email queued successfully'
    };
    
    res.status(201).json(response);
  });
}

export const emailController = new EmailController();
