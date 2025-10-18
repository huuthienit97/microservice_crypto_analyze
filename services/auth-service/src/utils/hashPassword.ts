import bcrypt from 'bcrypt';
import { config } from '../config';
import { logger } from './logger';

/**
 * Hash a password using bcrypt
 */
export const hashPassword = async (password: string): Promise<string> => {
  try {
    const saltRounds = config.password.saltRounds;
    const hash = await bcrypt.hash(password, saltRounds);
    
    logger.debug('Password hashed successfully', { saltRounds });
    return hash;
  } catch (error: any) {
    logger.error('Failed to hash password', { error: error.message });
    throw new Error('Password hashing failed');
  }
};

/**
 * Compare a password with its hash
 */
export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  try {
    const isValid = await bcrypt.compare(password, hash);
    
    logger.debug('Password comparison completed', { isValid });
    return isValid;
  } catch (error: any) {
    logger.error('Failed to compare password', { error: error.message });
    return false;
  }
};

/**
 * Validate password strength
 */
export const validatePasswordStrength = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  const minLength = 8;
  
  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters long`);
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  const isValid = errors.length === 0;
  
  logger.debug('Password strength validation', { 
    isValid, 
    errorCount: errors.length 
  });
  
  return { isValid, errors };
};

/**
 * Generate a random password (for password reset)
 */
export const generateRandomPassword = (length: number = 12): string => {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  
  return password;
};
