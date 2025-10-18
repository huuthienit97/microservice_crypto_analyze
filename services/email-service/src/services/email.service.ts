import { db } from '../utils/database';
import { mailer } from '../utils/mailer';
import { templateService } from './template.service';
import { logger, emailLogger } from '../utils/logger';
import { 
  SendEmailRequest, 
  SendEmailResponse,
  CreateEmailQueueRequest,
  CreateVerificationTokenRequest,
  VerifyEmailRequest,
  EmailVerification
} from '../types';
import { AppError, handleDatabaseError, handleSMTPError } from '../middleware/errorHandler.middleware';
import { v4 as uuidv4 } from 'uuid';

export class EmailService {
  /**
   * Send email directly
   */
  async sendEmail(emailData: SendEmailRequest): Promise<SendEmailResponse> {
    try {
      let subject = emailData.subject;
      let html = emailData.html;
      let text = emailData.text;

      // If template is specified, render it
      if (emailData.template_name) {
        const rendered = await templateService.renderTemplate({
          template_name: emailData.template_name,
          variables: emailData.variables || {}
        });
        
        subject = rendered.subject;
        html = rendered.html;
        text = rendered.text;
      }

      // Send email
      const messageId = await mailer.sendHtmlEmail(
        emailData.to,
        subject,
        html || '',
        text
      );

      emailLogger.emailSent(emailData.to, subject, messageId);

      return {
        messageId,
        status: 'sent'
      };
    } catch (error: any) {
      emailLogger.emailFailed(emailData.to, emailData.subject, error.message);
      throw handleSMTPError(error);
    }
  }

  /**
   * Queue email for sending
   */
  async queueEmail(queueData: CreateEmailQueueRequest): Promise<string> {
    try {
      const query = `
        INSERT INTO email_queue (to_email, template_name, variables, priority, scheduled_at)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `;
      
      const result = await db.query(query, [
        queueData.to_email,
        queueData.template_name,
        queueData.variables ? JSON.stringify(queueData.variables) : null,
        queueData.priority || 0,
        queueData.scheduled_at || new Date()
      ]);

      const queueId = result.rows[0].id;
      
      emailLogger.emailQueued(queueData.to_email, queueData.template_name);
      
      logger.info('Email queued successfully', { queueId, to: queueData.to_email });
      
      return queueId;
    } catch (error: any) {
      logger.error('Failed to queue email', { error: error.message, queueData });
      throw handleDatabaseError(error);
    }
  }

  /**
   * Send verification email
   */
  async sendVerificationEmail(userId: string, email: string, firstName: string, lastName: string): Promise<string> {
    try {
      // Create verification token
      const token = uuidv4();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      const tokenQuery = `
        INSERT INTO email_verification (user_id, email, token, expires_at)
        VALUES ($1, $2, $3, $4)
        RETURNING id
      `;
      
      await db.query(tokenQuery, [userId, email, token, expiresAt]);

      // Queue verification email
      const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${token}`;
      
      const queueId = await this.queueEmail({
        to_email: email,
        template_name: 'verify-email',
        variables: {
          firstName,
          lastName,
          verificationUrl,
          email
        }
      });

      logger.info('Verification email queued', { userId, email, queueId });
      
      return queueId;
    } catch (error: any) {
      logger.error('Failed to send verification email', { error: error.message, userId, email });
      throw error;
    }
  }

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(userId: string, email: string, firstName: string, lastName: string): Promise<string> {
    try {
      const queueId = await this.queueEmail({
        to_email: email,
        template_name: 'welcome',
        variables: {
          firstName,
          lastName,
          email
        }
      });

      logger.info('Welcome email queued', { userId, email, queueId });
      
      return queueId;
    } catch (error: any) {
      logger.error('Failed to send welcome email', { error: error.message, userId, email });
      throw error;
    }
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(userId: string, email: string, resetToken: string): Promise<string> {
    try {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
      
      const queueId = await this.queueEmail({
        to_email: email,
        template_name: 'reset-password',
        variables: {
          email,
          resetUrl,
          resetToken
        }
      });

      logger.info('Password reset email queued', { userId, email, queueId });
      
      return queueId;
    } catch (error: any) {
      logger.error('Failed to send password reset email', { error: error.message, userId, email });
      throw error;
    }
  }

  /**
   * Verify email token
   */
  async verifyEmailToken(verifyData: VerifyEmailRequest): Promise<{ valid: boolean; userId?: string; email?: string }> {
    try {
      const query = `
        SELECT user_id, email, expires_at, is_used
        FROM email_verification 
        WHERE token = $1
      `;
      
      const result = await db.query(query, [verifyData.token]);
      
      if (result.rows.length === 0) {
        return { valid: false };
      }

      const verification = result.rows[0];
      
      // Check if token is expired
      if (new Date() > new Date(verification.expires_at)) {
        return { valid: false };
      }

      // Check if token is already used
      if (verification.is_used) {
        return { valid: false };
      }

      // Mark token as used
      await db.query(
        'UPDATE email_verification SET is_used = true WHERE token = $1',
        [verifyData.token]
      );

      logger.info('Email verification successful', { 
        userId: verification.user_id, 
        email: verification.email 
      });

      return {
        valid: true,
        userId: verification.user_id,
        email: verification.email
      };
    } catch (error: any) {
      logger.error('Failed to verify email token', { error: error.message, token: verifyData.token });
      throw error;
    }
  }

  /**
   * Resend verification email
   */
  async resendVerificationEmail(userId: string, email: string): Promise<string> {
    try {
      // Check if user has pending verification
      const query = `
        SELECT id FROM email_verification 
        WHERE user_id = $1 AND email = $2 AND is_used = false AND expires_at > NOW()
      `;
      
      const result = await db.query(query, [userId, email]);
      
      if (result.rows.length > 0) {
        throw new AppError('Verification email already sent and not expired', 400);
      }

      // Get user details (this would typically come from user service)
      // For now, we'll use placeholder values
      const firstName = 'User';
      const lastName = 'Name';

      return await this.sendVerificationEmail(userId, email, firstName, lastName);
    } catch (error: any) {
      logger.error('Failed to resend verification email', { error: error.message, userId, email });
      throw error;
    }
  }

  /**
   * Get email logs
   */
  async getEmailLogs(params: any): Promise<any> {
    try {
      const page = params.page || 1;
      const limit = params.limit || 10;
      const offset = (page - 1) * limit;

      // Build WHERE clause
      const whereConditions: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (params.to_email) {
        whereConditions.push(`to_email = $${paramCount}`);
        values.push(params.to_email);
        paramCount++;
      }

      if (params.status) {
        whereConditions.push(`status = $${paramCount}`);
        values.push(params.status);
        paramCount++;
      }

      if (params.start_date) {
        whereConditions.push(`sent_at >= $${paramCount}`);
        values.push(params.start_date);
        paramCount++;
      }

      if (params.end_date) {
        whereConditions.push(`sent_at <= $${paramCount}`);
        values.push(params.end_date);
        paramCount++;
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      // Build ORDER BY clause
      const sortBy = params.sort_by || 'sent_at';
      const sortOrder = params.sort_order || 'desc';
      const orderBy = `ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM email_logs
        ${whereClause}
      `;
      
      const countResult = await db.query(countQuery, values);
      const total = parseInt(countResult.rows[0].total);

      // Get logs
      const logsQuery = `
        SELECT id, queue_id, to_email, subject, status, provider, message_id, error_message, sent_at
        FROM email_logs
        ${whereClause}
        ${orderBy}
        LIMIT $${paramCount} OFFSET $${paramCount + 1}
      `;

      const logsResult = await db.query(logsQuery, [...values, limit, offset]);
      const totalPages = Math.ceil(total / limit);

      return {
        data: logsResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages
        }
      };
    } catch (error: any) {
      logger.error('Failed to get email logs', { error: error.message, params });
      throw error;
    }
  }
}

export const emailService = new EmailService();
