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

export interface ApiTestRequest {
  endpoint: ApiEndpoint;
  parameters: Record<string, any>;
  useCustomAuth: boolean;
  customToken?: string;
  customHeaders?: Record<string, string>;
}

export interface ApiTestResponse {
  success: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: any;
  timing: number;
  error?: string;
}

export interface ApiService {
  name: string;
  description: string;
  baseUrl: string;
  endpoints: ApiEndpoint[];
}
