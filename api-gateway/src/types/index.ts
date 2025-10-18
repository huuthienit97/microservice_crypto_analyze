// Service types
export interface ServiceConfig {
  name: string;
  url: string;
  healthEndpoint: string;
  timeout: number;
  retryAttempts: number;
}

export interface ServiceStatus {
  name: string;
  url: string;
  status: 'healthy' | 'unhealthy' | 'unknown';
  responseTime: number;
  lastChecked: Date;
  error?: string;
}

// Circuit breaker types
export interface CircuitBreakerState {
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  failureCount: number;
  lastFailureTime: number;
  nextAttempt: number;
}

export interface CircuitBreakerConfig {
  timeout: number;
  threshold: number;
  resetTimeout: number;
}

// Proxy types
export interface ProxyConfig {
  target: string;
  changeOrigin: boolean;
  timeout: number;
  retryAttempts: number;
  onError?: (err: Error, req: any, res: any) => void;
}

// Request/Response types
export interface GatewayRequest extends Request {
  serviceName?: string;
  isInternal?: boolean;
  startTime?: number;
}

export interface GatewayResponse {
  success: boolean;
  data?: any;
  message?: string;
  errors?: string[];
  service?: string;
  responseTime?: number;
}

// Health check types
export interface HealthCheckResponse {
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

// Authentication types
export interface JwtPayload {
  user_id: string;
  email: string;
  type: 'access';
  role?: string;
  iat: number;
  exp: number;
}

export interface InternalServiceAuth {
  serviceName: string;
  secret: string;
  timestamp: number;
}

// Logging types
export interface RequestLog {
  method: string;
  url: string;
  service: string;
  statusCode: number;
  responseTime: number;
  userAgent?: string;
  ip: string;
  timestamp: Date;
}

export interface ServiceLog {
  serviceName: string;
  action: string;
  targetService?: string;
  status: 'success' | 'error';
  responseTime: number;
  timestamp: Date;
  error?: string;
}

// Error types
export interface GatewayError extends Error {
  statusCode: number;
  service?: string;
  isOperational: boolean;
}

// Rate limiting types
export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

// Service registry types
export interface ServiceRegistry {
  [serviceName: string]: ServiceConfig;
}

export interface ServiceDiscovery {
  register(service: ServiceConfig): void;
  unregister(serviceName: string): void;
  getService(serviceName: string): ServiceConfig | undefined;
  getAllServices(): ServiceConfig[];
  isHealthy(serviceName: string): Promise<boolean>;
}

// API Documentation types
export interface ApiParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'file';
  required: boolean;
  in: 'body' | 'query' | 'path' | 'header';
  description?: string;
  example?: any;
}

export interface ApiEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  description: string;
  category: string;
  service: 'auth-service' | 'user-service' | 'email-service';
  parameters: ApiParameter[];
  authenticationRequired: boolean;
  rateLimited?: boolean;
  tags?: string[];
}
