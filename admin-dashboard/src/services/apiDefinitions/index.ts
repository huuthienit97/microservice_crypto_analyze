import { ApiService } from '../../types/api.types';
import { authApiEndpoints } from './authApi';
import { userApiEndpoints } from './userApi';
import { emailApiEndpoints } from './emailApi';

export const apiServices: ApiService[] = [
  {
    name: 'auth-service',
    description: 'Authentication and authorization service',
    baseUrl: '/api/auth',
    endpoints: authApiEndpoints
  },
  {
    name: 'user-service',
    description: 'User management service',
    baseUrl: '/api/users',
    endpoints: userApiEndpoints
  },
  {
    name: 'email-service',
    description: 'Email service for notifications and communications',
    baseUrl: '/api/emails',
    endpoints: emailApiEndpoints
  }
];

export { authApiEndpoints, userApiEndpoints, emailApiEndpoints };
