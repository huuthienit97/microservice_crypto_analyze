// User related types
export interface User {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
  is_active?: boolean;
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

// User Profile types
export interface UserProfile {
  id: string;
  user_id: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  date_of_birth?: Date;
  bio?: string;
  timezone: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateProfileRequest {
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  date_of_birth?: string;
  bio?: string;
  timezone?: string;
}

export interface UpdateProfileRequest {
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  date_of_birth?: string;
  bio?: string;
  timezone?: string;
}

// User Preferences types
export interface UserPreferences {
  id: string;
  user_id: string;
  language: string;
  theme: string;
  notifications_enabled: boolean;
  email_notifications: boolean;
  push_notifications: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface UpdatePreferencesRequest {
  language?: string;
  theme?: string;
  notifications_enabled?: boolean;
  email_notifications?: boolean;
  push_notifications?: boolean;
}

// User Settings types
export interface UserSettings {
  id: string;
  user_id: string;
  two_factor_enabled: boolean;
  session_timeout: number;
  privacy_level: string;
  data_sharing_enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface UpdateSettingsRequest {
  two_factor_enabled?: boolean;
  session_timeout?: number;
  privacy_level?: string;
  data_sharing_enabled?: boolean;
}

// Password related types
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface ValidatePasswordRequest {
  password: string;
}

export interface PasswordValidationResponse {
  isValid: boolean;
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
export interface UserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  is_active?: boolean;
  is_verified?: boolean;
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
  memory: {
    used: number;
    free: number;
    total: number;
  };
}
