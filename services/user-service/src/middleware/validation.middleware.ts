import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// User validation schemas
export const createUserSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Email must be a valid email address',
    'any.required': 'Email is required'
  }),
  password: Joi.string().min(8).required().messages({
    'string.min': 'Password must be at least 8 characters long',
    'any.required': 'Password is required'
  }),
  first_name: Joi.string().min(1).max(100).required().messages({
    'string.min': 'First name is required',
    'string.max': 'First name must not exceed 100 characters',
    'any.required': 'First name is required'
  }),
  last_name: Joi.string().min(1).max(100).required().messages({
    'string.min': 'Last name is required',
    'string.max': 'Last name must not exceed 100 characters',
    'any.required': 'Last name is required'
  })
});

export const updateUserSchema = Joi.object({
  first_name: Joi.string().min(1).max(100).optional(),
  last_name: Joi.string().min(1).max(100).optional(),
  avatar_url: Joi.string().uri().optional().messages({
    'string.uri': 'Avatar URL must be a valid URL'
  }),
  is_active: Joi.boolean().optional()
}).unknown(false); // Không cho phép fields khác

// Profile validation schemas
export const createProfileSchema = Joi.object({
  phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).optional().messages({
    'string.pattern.base': 'Phone number must be a valid phone number'
  }),
  address: Joi.string().max(500).optional().messages({
    'string.max': 'Address must not exceed 500 characters'
  }),
  city: Joi.string().max(100).optional().messages({
    'string.max': 'City must not exceed 100 characters'
  }),
  country: Joi.string().max(100).optional().messages({
    'string.max': 'Country must not exceed 100 characters'
  }),
  date_of_birth: Joi.date().max('now').optional().messages({
    'date.max': 'Date of birth cannot be in the future'
  }),
  bio: Joi.string().max(1000).optional().messages({
    'string.max': 'Bio must not exceed 1000 characters'
  }),
  timezone: Joi.string().max(50).optional()
});

export const updateProfileSchema = createProfileSchema;

// Preferences validation schemas
export const updatePreferencesSchema = Joi.object({
  language: Joi.string().length(2).optional().messages({
    'string.length': 'Language must be a 2-character code (e.g., "en", "vi")'
  }),
  theme: Joi.string().valid('light', 'dark', 'auto').optional(),
  notifications_enabled: Joi.boolean().optional(),
  email_notifications: Joi.boolean().optional(),
  push_notifications: Joi.boolean().optional()
});

// Settings validation schemas
export const updateSettingsSchema = Joi.object({
  two_factor_enabled: Joi.boolean().optional(),
  session_timeout: Joi.number().integer().min(300).max(86400).optional().messages({
    'number.min': 'Session timeout must be at least 5 minutes (300 seconds)',
    'number.max': 'Session timeout must not exceed 24 hours (86400 seconds)'
  }),
  privacy_level: Joi.string().valid('public', 'private', 'friends').optional(),
  data_sharing_enabled: Joi.boolean().optional()
});

// Password validation schemas
export const changePasswordSchema = Joi.object({
  current_password: Joi.string().required().messages({
    'any.required': 'Current password is required'
  }),
  new_password: Joi.string().min(8).required().messages({
    'string.min': 'New password must be at least 8 characters long',
    'any.required': 'New password is required'
  })
});

export const validatePasswordSchema = Joi.object({
  password: Joi.string().required().messages({
    'any.required': 'Password is required'
  })
});

// Query parameters validation
export const userQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  search: Joi.string().max(100).optional(),
  is_active: Joi.boolean().optional(),
  is_verified: Joi.boolean().optional(),
  sort_by: Joi.string().valid('created_at', 'updated_at', 'first_name', 'last_name', 'email').optional(),
  sort_order: Joi.string().valid('asc', 'desc').optional()
});

// Generic validation middleware
export const validate = (schema: Joi.ObjectSchema, property: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const data = req[property];
    const { error, value } = schema.validate(data, { abortEarly: false });

    if (error) {
      const errorMessages = error.details.map(detail => detail.message);
      logger.warn('Validation error', { 
        property, 
        errors: errorMessages, 
        data: property === 'body' ? { ...data, password: '[REDACTED]' } : data 
      });
      
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errorMessages
      });
    }

    // Replace the original data with validated and sanitized data
    req[property] = value;
    return next();
  };
};

// Validate UUID parameter
export const validateUUID = (paramName: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const uuid = req.params[paramName];
    const uuidSchema = Joi.string().uuid().required();
    
    const { error } = uuidSchema.validate(uuid);
    
    if (error) {
      logger.warn('Invalid UUID parameter', { paramName, uuid });
      return res.status(400).json({
        success: false,
        message: 'Invalid ID format',
        errors: ['ID must be a valid UUID']
      });
    }
    
    return next();
  };
};
