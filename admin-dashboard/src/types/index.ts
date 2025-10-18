// API Response Types
export interface HealthResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: ServiceStatus[];
  memory: {
    used: number;
    free: number;
    total: number;
  };
}

export interface ServiceStatus {
  name: string;
  url: string;
  status: 'healthy' | 'unhealthy' | 'unknown';
  responseTime: number;
  lastChecked: string;
  error?: string;
}

export interface ServiceMetrics {
  totalRequests: number;
  successRate: number;
  averageResponseTime: number;
  errorRate: number;
}

export interface CircuitBreakerState {
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  failureCount: number;
  lastFailureTime: number;
  nextAttempt: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  data?: {
    access_token: string;
    refresh_token: string;
    user: {
      id: string;
      email: string;
      first_name: string;
      last_name: string;
    };
    expires_in: number;
  };
  message?: string;
}

export interface AuthContextType {
  isAuthenticated: boolean;
  user: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  } | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  token: string | null;
}
