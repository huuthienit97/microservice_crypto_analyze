import axios, { AxiosResponse, AxiosRequestConfig } from 'axios';
import { ApiEndpoint, ApiTestRequest, ApiTestResponse } from '../types/api.types';

const API_BASE_URL = process.env.REACT_APP_API_GATEWAY_URL || 'http://localhost:3000';

export class ApiTester {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * Test an API endpoint with given parameters
   */
  async testApiEndpoint(request: ApiTestRequest): Promise<ApiTestResponse> {
    const startTime = Date.now();
    
    try {
      // Build URL with path parameters
      let url = this.buildUrl(request.endpoint, request.parameters);
      
      // Build request config
      const config: AxiosRequestConfig = {
        method: request.endpoint.method,
        url,
        timeout: 30000, // 30 seconds timeout
        validateStatus: () => true, // Don't throw on any status code
      };

      // Add authentication
      if (request.useCustomAuth && request.customToken) {
        config.headers = {
          ...config.headers,
          'Authorization': `Bearer ${request.customToken}`,
          ...request.customHeaders
        };
      } else if (!request.useCustomAuth) {
        // Use admin token from localStorage
        const adminToken = localStorage.getItem('admin_token');
        if (adminToken) {
          config.headers = {
            ...config.headers,
            'Authorization': `Bearer ${adminToken}`
          };
        }
      }

      // Add request body for POST/PUT/PATCH
      if (['POST', 'PUT', 'PATCH'].includes(request.endpoint.method)) {
        const bodyParams = this.extractBodyParameters(request.endpoint, request.parameters);
        if (Object.keys(bodyParams).length > 0) {
          config.data = bodyParams;
        }
      }

      // Add query parameters for GET requests
      if (request.endpoint.method === 'GET') {
        const queryParams = this.extractQueryParameters(request.endpoint, request.parameters);
        if (Object.keys(queryParams).length > 0) {
          config.params = queryParams;
        }
      }

      // Make the request
      const response: AxiosResponse = await axios(config);
      const endTime = Date.now();
      const timing = endTime - startTime;

      return {
        success: response.status >= 200 && response.status < 300,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers as Record<string, string>,
        data: response.data,
        timing,
        error: response.status >= 400 ? `HTTP ${response.status}: ${response.statusText}` : undefined
      };

    } catch (error: any) {
      const endTime = Date.now();
      const timing = endTime - startTime;

      return {
        success: false,
        status: 0,
        statusText: 'Network Error',
        headers: {},
        data: null,
        timing,
        error: error.message || 'Unknown error occurred'
      };
    }
  }

  /**
   * Build URL with path parameters
   */
  private buildUrl(endpoint: ApiEndpoint, parameters: Record<string, any>): string {
    let url = `${this.baseUrl}${endpoint.path}`;
    
    // Replace path parameters
    const pathParams = endpoint.parameters.filter(p => p.in === 'path');
    pathParams.forEach(param => {
      const value = parameters[param.name];
      if (value !== undefined && value !== null) {
        url = url.replace(`:${param.name}`, encodeURIComponent(String(value)));
      }
    });

    return url;
  }

  /**
   * Extract body parameters for POST/PUT/PATCH requests
   */
  private extractBodyParameters(endpoint: ApiEndpoint, parameters: Record<string, any>): Record<string, any> {
    const bodyParams: Record<string, any> = {};
    
    endpoint.parameters
      .filter(p => p.in === 'body')
      .forEach(param => {
        const value = parameters[param.name];
        if (value !== undefined && value !== null) {
          // Handle JSON strings
          if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
            try {
              bodyParams[param.name] = JSON.parse(value);
            } catch {
              bodyParams[param.name] = value;
            }
          } else {
            bodyParams[param.name] = value;
          }
        }
      });

    return bodyParams;
  }

  /**
   * Extract query parameters for GET requests
   */
  private extractQueryParameters(endpoint: ApiEndpoint, parameters: Record<string, any>): Record<string, any> {
    const queryParams: Record<string, any> = {};
    
    endpoint.parameters
      .filter(p => p.in === 'query')
      .forEach(param => {
        const value = parameters[param.name];
        if (value !== undefined && value !== null) {
          queryParams[param.name] = value;
        }
      });

    return queryParams;
  }

  /**
   * Get API endpoints from the backend
   */
  async getApiEndpoints(): Promise<ApiEndpoint[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/docs/endpoints`);
      return response.data.endpoints || [];
    } catch (error) {
      console.error('Failed to fetch API endpoints:', error);
      return [];
    }
  }

  /**
   * Get API endpoints by service
   */
  async getApiEndpointsByService(service: string): Promise<ApiEndpoint[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/docs/endpoints/${service}`);
      return response.data.endpoints || [];
    } catch (error) {
      console.error(`Failed to fetch API endpoints for ${service}:`, error);
      return [];
    }
  }

  /**
   * Format response data for display
   */
  formatResponseData(data: any): string {
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        return JSON.stringify(parsed, null, 2);
      } catch {
        return data;
      }
    }
    
    if (typeof data === 'object' && data !== null) {
      return JSON.stringify(data, null, 2);
    }
    
    return String(data);
  }

  /**
   * Get method color for UI
   */
  getMethodColor(method: string): string {
    switch (method) {
      case 'GET': return '#10b981'; // green
      case 'POST': return '#3b82f6'; // blue
      case 'PUT': return '#f59e0b'; // orange
      case 'DELETE': return '#ef4444'; // red
      case 'PATCH': return '#8b5cf6'; // purple
      default: return '#6b7280'; // gray
    }
  }

  /**
   * Get method background color for UI
   */
  getMethodBgColor(method: string): string {
    switch (method) {
      case 'GET': return 'rgba(16, 185, 129, 0.1)';
      case 'POST': return 'rgba(59, 130, 246, 0.1)';
      case 'PUT': return 'rgba(245, 158, 11, 0.1)';
      case 'DELETE': return 'rgba(239, 68, 68, 0.1)';
      case 'PATCH': return 'rgba(139, 92, 246, 0.1)';
      default: return 'rgba(107, 114, 128, 0.1)';
    }
  }
}

// Export singleton instance
export const apiTester = new ApiTester();
