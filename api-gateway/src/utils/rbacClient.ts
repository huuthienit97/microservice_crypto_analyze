import axios from 'axios';
import { config } from '../config';
import { logger } from './logger';

export class RBACClient {
  async checkPermission(userId: string, permission: string): Promise<boolean> {
    try {
      const response = await axios.post(
        `${config.services.rbacServiceUrl}/api/rbac/internal/check`,
        { userId, permission },
        {
          headers: {
            'X-Internal-Service': 'api-gateway',
            'Authorization': `Bearer ${config.auth.internalApiSecret}`
          }
        }
      );
      return response.data.data.hasPermission;
    } catch (error) {
      logger.error('RBAC permission check failed', { userId, permission, error });
      return false;
    }
  }
}

export const rbacClient = new RBACClient();
