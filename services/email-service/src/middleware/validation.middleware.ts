import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { handleValidationError } from './errorHandler.middleware';

// Validation middleware
export const validate = (schema: Joi.ObjectSchema, property: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    // Replace the original data with validated data
    req[property] = value;
    return next();
  };
};

// UUID validation
export const validateUUID = (paramName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const uuid = req.params[paramName];
    const uuidSchema = Joi.string().uuid().required();
    
    const { error } = uuidSchema.validate(uuid);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: `Invalid ${paramName} format`,
        errors: [error.details[0].message]
      });
    }
    
    return next();
  };
};

// Email validation schemas
export const sendEmailSchema = Joi.object({
  to: Joi.string().email().required(),
  subject: Joi.string().min(1).max(255).required(),
  html: Joi.string().optional(),
  text: Joi.string().optional(),
  template_name: Joi.string().optional(),
  variables: Joi.object().optional()
}).custom((value, helpers) => {
  // Must have either html/text or template_name
  if (!value.html && !value.text && !value.template_name) {
    return helpers.error('custom.missingContent');
  }
  return value;
}).messages({
  'custom.missingContent': 'Must provide either html/text content or template_name'
});

export const queueEmailSchema = Joi.object({
  to_email: Joi.string().email().required(),
  template_name: Joi.string().required(),
  variables: Joi.object().optional(),
  priority: Joi.number().integer().min(0).max(10).optional(),
  scheduled_at: Joi.date().iso().optional()
});

export const createTemplateSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  subject: Joi.string().min(1).max(255).required(),
  html_content: Joi.string().min(1).required(),
  text_content: Joi.string().optional(),
  variables: Joi.object().optional()
});

export const updateTemplateSchema = Joi.object({
  name: Joi.string().min(1).max(100).optional(),
  subject: Joi.string().min(1).max(255).optional(),
  html_content: Joi.string().min(1).optional(),
  text_content: Joi.string().optional(),
  variables: Joi.object().optional(),
  is_active: Joi.boolean().optional()
});

export const verifyEmailSchema = Joi.object({
  token: Joi.string().required()
});

export const createVerificationTokenSchema = Joi.object({
  user_id: Joi.string().uuid().required(),
  email: Joi.string().email().required(),
  expires_in_hours: Joi.number().integer().min(1).max(168).optional() // max 7 days
});

export const templateQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  search: Joi.string().optional(),
  is_active: Joi.boolean().optional(),
  sort_by: Joi.string().valid('name', 'created_at', 'updated_at').optional(),
  sort_order: Joi.string().valid('asc', 'desc').optional()
});

export const emailLogQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  to_email: Joi.string().email().optional(),
  status: Joi.string().valid('sent', 'failed', 'bounced').optional(),
  start_date: Joi.date().iso().optional(),
  end_date: Joi.date().iso().optional(),
  sort_by: Joi.string().valid('sent_at', 'to_email', 'status').optional(),
  sort_order: Joi.string().valid('asc', 'desc').optional()
});

export const userRegisteredWebhookSchema = Joi.object({
  user_id: Joi.string().uuid().required(),
  email: Joi.string().email().required(),
  first_name: Joi.string().required(),
  last_name: Joi.string().required(),
  verification_token: Joi.string().required()
});

export const passwordResetWebhookSchema = Joi.object({
  user_id: Joi.string().uuid().required(),
  email: Joi.string().email().required(),
  reset_token: Joi.string().required(),
  expires_at: Joi.date().iso().required()
});

// Template render schema
export const templateRenderSchema = Joi.object({
  template_name: Joi.string().required(),
  variables: Joi.object().required()
});

// Queue status schema
export const queueStatusSchema = Joi.object({
  status: Joi.string().valid('pending', 'processing', 'sent', 'failed').optional(),
  priority: Joi.number().integer().min(0).max(10).optional(),
  limit: Joi.number().integer().min(1).max(100).optional()
});
