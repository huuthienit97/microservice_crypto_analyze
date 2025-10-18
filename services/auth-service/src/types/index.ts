// Authentication related types
export interface AuthCredentials {
  id: string;
  user_id: string;
  email: string;
  password_hash: string;
  is_active: boolean;
  email_verified: boolean;
  email_verification_token?: string;
  email_verification_expires_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface RefreshToken {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  is_revoked: boolean;
  created_at: Date;
  last_used_at: Date;
}

export interface LoginHistory {
  id: string;
  user_id: string;
  email: string;
  ip_address?: string;
  user_agent?: string;
  login_successful: boolean;
  failure_reason?: string;
  created_at: Date;
}

// Request/Response types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  expires_in: number;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface VerifyTokenRequest {
  token: string;
}

export interface LogoutRequest {
  refresh_token: string;
}

// JWT Payload types
export interface AccessTokenPayload {
  user_id: string;
  email: string;
  type: 'access';
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  user_id: string;
  email: string;
  type: 'refresh';
  token_id: string;
  iat: number;
  exp: number;
}

// User service communication types
export interface CreateUserRequest {
  email: string;
  first_name: string;
  last_name: string;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: Date;
  updated_at: Date;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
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
  redis: {
    connected: boolean;
    responseTime: number;
  };
  memory: {
    used: number;
    free: number;
    total: number;
  };
}

// Session management types
export interface SessionData {
  user_id: string;
  email: string;
  access_token: string;
  created_at: number;
  expires_at: number;
}

// Error types
export interface AuthError extends Error {
  statusCode: number;
  isOperational: boolean;
}
