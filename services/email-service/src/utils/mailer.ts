import nodemailer, { Transporter, SendMailOptions } from 'nodemailer';
import { config } from '../config';
import { logger } from './logger';
import { SMTPConfig } from '../types';

class Mailer {
  private transporter: Transporter;
  private smtpConfig: SMTPConfig;

  constructor() {
    this.smtpConfig = {
      host: config.smtp.host,
      port: config.smtp.port,
      user: config.smtp.user,
      pass: config.smtp.pass,
      from: config.smtp.from,
    };

    this.transporter = nodemailer.createTransport({
      host: this.smtpConfig.host,
      port: this.smtpConfig.port,
      secure: false, // true for 465, false for other ports
      auth: {
        user: this.smtpConfig.user,
        pass: this.smtpConfig.pass,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Verify connection configuration
    this.verifyConnection();
  }

  private async verifyConnection(): Promise<void> {
    try {
      await this.transporter.verify();
      logger.info('SMTP connection verified successfully');
    } catch (error) {
      logger.error('SMTP connection verification failed:', error);
      throw new Error('SMTP connection failed');
    }
  }

  async sendMail(options: SendMailOptions): Promise<string> {
    const start = Date.now();
    
    try {
      const info = await this.transporter.sendMail({
        from: this.smtpConfig.from,
        ...options
      });

      const duration = Date.now() - start;
      logger.info('Email sent successfully', {
        to: options.to,
        subject: options.subject,
        messageId: info.messageId,
        duration
      });

      return info.messageId;
    } catch (error: any) {
      const duration = Date.now() - start;
      logger.error('Email sending failed', {
        to: options.to,
        subject: options.subject,
        error: error.message,
        duration
      });
      throw error;
    }
  }

  async sendHtmlEmail(to: string, subject: string, html: string, text?: string): Promise<string> {
    return this.sendMail({
      to,
      subject,
      html,
      text
    });
  }

  async sendTextEmail(to: string, subject: string, text: string): Promise<string> {
    return this.sendMail({
      to,
      subject,
      text
    });
  }

  async testConnection(): Promise<{ connected: boolean; responseTime: number }> {
    const start = Date.now();
    
    try {
      await this.transporter.verify();
      const responseTime = Date.now() - start;
      logger.info('SMTP connection test successful', { responseTime });
      return { connected: true, responseTime };
    } catch (error: any) {
      const responseTime = Date.now() - start;
      logger.error('SMTP connection test failed', { 
        error: error.message, 
        responseTime 
      });
      return { connected: false, responseTime };
    }
  }

  // Health check method
  async healthCheck(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      logger.error('SMTP health check failed:', error);
      return false;
    }
  }

  // Get transporter for advanced usage
  getTransporter(): Transporter {
    return this.transporter;
  }

  // Close connection
  async close(): Promise<void> {
    this.transporter.close();
    logger.info('SMTP connection closed');
  }
}

export const mailer = new Mailer();
