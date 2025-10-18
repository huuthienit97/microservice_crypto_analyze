import winston from 'winston';
import path from 'path';
import { config } from '../config';

// Create logger instance
const logger = winston.createLogger({
  level: config.logging.level,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'email-service' },
  transports: [
    // Write all logs with importance level of `error` or less to `error.log`
    new winston.transports.File({ 
      filename: path.join(process.cwd(), 'logs', 'error.log'), 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // Write all logs with importance level of `info` or less to `email-service.log`
    new winston.transports.File({ 
      filename: path.join(process.cwd(), 'logs', 'email-service.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

// If we're not in production then log to the `console` with the format:
// `${info.level}: ${info.message} JSON.stringify({ ...rest }) `
if (config.server.nodeEnv !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

// Request logger middleware
export const requestLogger = (req: any, res: any, next: any) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('HTTP Request', {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
  });
  
  next();
};

// Email specific loggers
export const emailLogger = {
  emailSent: (to: string, subject: string, messageId?: string) => {
    logger.info('Email sent successfully', { to, subject, messageId });
  },
  
  emailFailed: (to: string, subject: string, error: string) => {
    logger.error('Email failed to send', { to, subject, error });
  },
  
  emailQueued: (to: string, templateName: string) => {
    logger.info('Email queued for sending', { to, templateName });
  },
  
  templateRendered: (templateName: string, variables: any) => {
    logger.debug('Template rendered', { templateName, variables });
  },
  
  queueProcessed: (processed: number, failed: number) => {
    logger.info('Queue processing completed', { processed, failed });
  }
};

// Error logger
export const errorLogger = (error: Error, req?: any) => {
  logger.error('Application Error', {
    message: error.message,
    stack: error.stack,
    url: req?.url,
    method: req?.method,
    ip: req?.ip,
    userAgent: req?.get('User-Agent')
  });
};

export { logger };
