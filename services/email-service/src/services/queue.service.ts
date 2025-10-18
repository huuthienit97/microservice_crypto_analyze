import { db } from '../utils/database';
import { mailer } from '../utils/mailer';
import { templateService } from './template.service';
import { logger, emailLogger } from '../utils/logger';
import { config } from '../config';
import { QueueStatus, QueueProcessingResult } from '../types';
import { AppError, handleDatabaseError, handleSMTPError } from '../middleware/errorHandler.middleware';

export class QueueService {
  private processingInterval: NodeJS.Timeout | null = null;
  private isProcessing: boolean = false;

  /**
   * Start queue processor
   */
  startQueueProcessor(): void {
    if (this.processingInterval) {
      logger.warn('Queue processor is already running');
      return;
    }

    logger.info('Starting queue processor', { 
      interval: config.queue.processingInterval 
    });

    this.processingInterval = setInterval(async () => {
      if (!this.isProcessing) {
        await this.processQueue();
      }
    }, config.queue.processingInterval);
  }

  /**
   * Stop queue processor
   */
  stopQueueProcessor(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
      logger.info('Queue processor stopped');
    }
  }

  /**
   * Process email queue
   */
  async processQueue(): Promise<QueueProcessingResult> {
    if (this.isProcessing) {
      logger.debug('Queue processing already in progress, skipping');
      return { processed: 0, failed: 0, errors: [] };
    }

    this.isProcessing = true;
    const startTime = Date.now();

    try {
      // Get pending emails from queue
      const query = `
        SELECT id, to_email, template_name, variables, attempts, max_attempts
        FROM email_queue 
        WHERE status = 'pending' 
        AND scheduled_at <= NOW()
        ORDER BY priority DESC, created_at ASC
        LIMIT $1
      `;
      
      const result = await db.query(query, [config.queue.maxBatchSize]);
      const emails = result.rows;

      if (emails.length === 0) {
        logger.debug('No emails to process');
        return { processed: 0, failed: 0, errors: [] };
      }

      logger.info('Processing email queue', { count: emails.length });

      let processed = 0;
      let failed = 0;
      const errors: string[] = [];

      // Process each email
      for (const email of emails) {
        try {
          await this.processEmail(email);
          processed++;
        } catch (error: any) {
          failed++;
          errors.push(`Email ${email.id}: ${error.message}`);
          await this.handleEmailError(email, error);
        }
      }

      const duration = Date.now() - startTime;
      emailLogger.queueProcessed(processed, failed);

      logger.info('Queue processing completed', {
        processed,
        failed,
        duration,
        errors: errors.length
      });

      return { processed, failed, errors };
    } catch (error: any) {
      logger.error('Queue processing failed', { error: error.message });
      throw error;
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process individual email
   */
  private async processEmail(email: any): Promise<void> {
    const { id, to_email, template_name, variables } = email;

    try {
      // Update status to processing
      await db.query(
        'UPDATE email_queue SET status = $1 WHERE id = $2',
        ['processing', id]
      );

      // Render template
      const rendered = await templateService.renderTemplate({
        template_name,
        variables: variables || {}
      });

      // Send email
      const messageId = await mailer.sendHtmlEmail(
        to_email,
        rendered.subject,
        rendered.html,
        rendered.text
      );

      // Update queue status to sent
      await db.query(
        'UPDATE email_queue SET status = $1, sent_at = NOW() WHERE id = $2',
        ['sent', id]
      );

      // Log successful send
      await db.query(`
        INSERT INTO email_logs (queue_id, to_email, subject, status, message_id, sent_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
      `, [id, to_email, rendered.subject, 'sent', messageId]);

      logger.info('Email sent successfully', { 
        queueId: id, 
        to: to_email, 
        messageId 
      });
    } catch (error: any) {
      logger.error('Failed to process email', { 
        queueId: id, 
        to: to_email, 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Handle email processing error
   */
  private async handleEmailError(email: any, error: any): Promise<void> {
    const { id, to_email, attempts, max_attempts } = email;
    const newAttempts = attempts + 1;

    try {
      if (newAttempts >= max_attempts) {
        // Mark as failed
        await db.query(
          'UPDATE email_queue SET status = $1, error_message = $2 WHERE id = $3',
          ['failed', error.message, id]
        );

        // Log failed send
        await db.query(`
          INSERT INTO email_logs (queue_id, to_email, subject, status, error_message, sent_at)
          VALUES ($1, $2, $3, $4, $5, NOW())
        `, [id, to_email, 'Email Processing Failed', 'failed', error.message]);

        logger.error('Email permanently failed', { 
          queueId: id, 
          to: to_email, 
          attempts: newAttempts 
        });
      } else {
        // Retry later
        const retryDelay = Math.pow(2, newAttempts) * 60000; // Exponential backoff
        const retryAt = new Date(Date.now() + retryDelay);

        await db.query(
          'UPDATE email_queue SET attempts = $1, scheduled_at = $2, status = $3 WHERE id = $4',
          [newAttempts, retryAt, 'pending', id]
        );

        logger.warn('Email queued for retry', { 
          queueId: id, 
          to: to_email, 
          attempts: newAttempts, 
          retryAt 
        });
      }
    } catch (dbError: any) {
      logger.error('Failed to handle email error', { 
        queueId: id, 
        error: dbError.message 
      });
    }
  }

  /**
   * Get queue status
   */
  async getQueueStatus(): Promise<QueueStatus> {
    try {
      const query = `
        SELECT 
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
          COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing,
          COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent,
          COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed,
          COUNT(*) as total
        FROM email_queue
      `;
      
      const result = await db.query(query);
      const stats = result.rows[0];

      return {
        pending: parseInt(stats.pending),
        processing: parseInt(stats.processing),
        sent: parseInt(stats.sent),
        failed: parseInt(stats.failed),
        total: parseInt(stats.total)
      };
    } catch (error: any) {
      logger.error('Failed to get queue status', { error: error.message });
      throw handleDatabaseError(error);
    }
  }

  /**
   * Retry failed emails
   */
  async retryFailedEmails(): Promise<number> {
    try {
      const query = `
        UPDATE email_queue 
        SET status = 'pending', attempts = 0, scheduled_at = NOW()
        WHERE status = 'failed' AND attempts < max_attempts
        RETURNING id
      `;
      
      const result = await db.query(query);
      const retriedCount = result.rows.length;

      logger.info('Failed emails retried', { count: retriedCount });
      
      return retriedCount;
    } catch (error: any) {
      logger.error('Failed to retry failed emails', { error: error.message });
      throw handleDatabaseError(error);
    }
  }

  /**
   * Clean up old processed emails
   */
  async cleanupOldEmails(daysOld: number = 7): Promise<number> {
    try {
      const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
      
      const query = `
        DELETE FROM email_queue 
        WHERE status IN ('sent', 'failed') 
        AND created_at < $1
        RETURNING id
      `;
      
      const result = await db.query(query, [cutoffDate]);
      const deletedCount = result.rows.length;

      logger.info('Old emails cleaned up', { count: deletedCount, daysOld });
      
      return deletedCount;
    } catch (error: any) {
      logger.error('Failed to cleanup old emails', { error: error.message });
      throw handleDatabaseError(error);
    }
  }

  /**
   * Get processing status
   */
  isQueueProcessing(): boolean {
    return this.isProcessing;
  }

  /**
   * Force process queue (for manual trigger)
   */
  async forceProcessQueue(): Promise<QueueProcessingResult> {
    logger.info('Force processing queue triggered');
    return await this.processQueue();
  }
}

export const queueService = new QueueService();
