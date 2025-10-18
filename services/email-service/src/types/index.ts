// Email Template types
export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  html_content: string;
  text_content?: string;
  variables?: Record<string, any>;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateEmailTemplateRequest {
  name: string;
  subject: string;
  html_content: string;
  text_content?: string;
  variables?: Record<string, any>;
}

export interface UpdateEmailTemplateRequest {
  name?: string;
  subject?: string;
  html_content?: string;
  text_content?: string;
  variables?: Record<string, any>;
  is_active?: boolean;
}

// Email Queue types
export interface EmailQueue {
  id: string;
  to_email: string;
  template_name: string;
  variables?: Record<string, any>;
  priority: number;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  attempts: number;
  max_attempts: number;
  scheduled_at: Date;
  sent_at?: Date;
  error_message?: string;
  created_at: Date;
}

export interface CreateEmailQueueRequest {
  to_email: string;
  template_name: string;
  variables?: Record<string, any>;
  priority?: number;
  scheduled_at?: Date;
}

// Email Log types
export interface EmailLog {
  id: string;
  queue_id?: string;
  to_email: string;
  subject: string;
  status: 'sent' | 'failed' | 'bounced';
  provider?: string;
  message_id?: string;
  error_message?: string;
  sent_at: Date;
}

// Email Verification types
export interface EmailVerification {
  id: string;
  user_id: string;
  email: string;
  token: string;
  expires_at: Date;
  is_used: boolean;
  created_at: Date;
}

export interface CreateVerificationTokenRequest {
  user_id: string;
  email: string;
  expires_in_hours?: number;
}

export interface VerifyEmailRequest {
  token: string;
}

// Email sending types
export interface SendEmailRequest {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  template_name?: string;
  variables?: Record<string, any>;
}

export interface SendEmailResponse {
  messageId: string;
  status: 'sent' | 'queued';
}

// Template rendering types
export interface TemplateRenderRequest {
  template_name: string;
  variables: Record<string, any>;
}

export interface TemplateRenderResponse {
  subject: string;
  html: string;
  text?: string;
}

// Queue processing types
export interface QueueStatus {
  pending: number;
  processing: number;
  sent: number;
  failed: number;
  total: number;
}

export interface QueueProcessingResult {
  processed: number;
  failed: number;
  errors: string[];
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Query parameters
export interface EmailLogQueryParams {
  page?: number;
  limit?: number;
  to_email?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface TemplateQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  is_active?: boolean;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

// Health check types
export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  database: {
    connected: boolean;
    responseTime: number;
  };
  smtp: {
    connected: boolean;
    responseTime: number;
  };
  queue: {
    pending: number;
    processing: number;
    failed: number;
  };
  memory: {
    used: number;
    free: number;
    total: number;
  };
}

// SMTP Configuration types
export interface SMTPConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

// Error types
export interface EmailError extends Error {
  statusCode: number;
  isOperational: boolean;
}

// Webhook types
export interface UserRegisteredWebhook {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  verification_token: string;
}

export interface PasswordResetWebhook {
  user_id: string;
  email: string;
  reset_token: string;
  expires_at: string;
}
