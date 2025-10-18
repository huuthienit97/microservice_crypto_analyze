import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { 
  HealthResponse, 
  ServiceStatus, 
  ServiceMetrics, 
  CircuitBreakerState, 
  LoginRequest, 
  LoginResponse 
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_GATEWAY_URL || 'http://localhost:3000';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor to add JWT token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle token expiry
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired, redirect to login
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Health endpoints
  async getHealthStatus(): Promise<HealthResponse> {
    const response: AxiosResponse<HealthResponse> = await this.api.get('/health');
    return response.data;
  }

  async getServiceHealth(serviceName: string): Promise<ServiceStatus> {
    const response: AxiosResponse<ServiceStatus> = await this.api.get(`/health/services/${serviceName}`);
    return response.data;
  }

  async getServices(): Promise<{ services: any[]; timestamp: string }> {
    const response = await this.api.get('/health/services');
    return response.data;
  }

  async getCircuitBreakers(): Promise<{ circuitBreakers: CircuitBreakerState[]; timestamp: string }> {
    const response = await this.api.get('/health/circuit-breakers');
    return response.data;
  }

  async getMetrics(): Promise<ServiceMetrics> {
    const response: AxiosResponse<ServiceMetrics> = await this.api.get('/health/metrics');
    return response.data;
  }

  // Authentication endpoints
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response: AxiosResponse<LoginResponse> = await this.api.post('/api/auth/login', credentials);
    return response.data;
  }

  async refreshToken(): Promise<LoginResponse> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response: AxiosResponse<LoginResponse> = await this.api.post('/api/auth/refresh', {
      refresh_token: refreshToken
    });
    return response.data;
  }
}

export const apiService = new ApiService();
