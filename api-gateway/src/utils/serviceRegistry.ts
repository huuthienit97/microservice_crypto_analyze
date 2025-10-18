import { ServiceConfig, ServiceStatus, ServiceDiscovery } from '../types';
import { logger, healthLogger } from './logger';
import axios from 'axios';

export class ServiceRegistry implements ServiceDiscovery {
  private services: Map<string, ServiceConfig> = new Map();
  private healthStatus: Map<string, ServiceStatus> = new Map();

  register(service: ServiceConfig): void {
    this.services.set(service.name, service);
    logger.info('Service registered', { 
      name: service.name, 
      url: service.url 
    });
  }

  unregister(serviceName: string): void {
    this.services.delete(serviceName);
    this.healthStatus.delete(serviceName);
    logger.info('Service unregistered', { serviceName });
  }

  getService(serviceName: string): ServiceConfig | undefined {
    return this.services.get(serviceName);
  }

  getAllServices(): ServiceConfig[] {
    return Array.from(this.services.values());
  }

  async isHealthy(serviceName: string): Promise<boolean> {
    const service = this.services.get(serviceName);
    if (!service) {
      return false;
    }

    try {
      const start = Date.now();
      const response = await axios.get(`${service.url}${service.healthEndpoint}`, {
        timeout: 5000
      });
      const responseTime = Date.now() - start;

      const status: ServiceStatus = {
        name: serviceName,
        url: service.url,
        status: response.status === 200 ? 'healthy' : 'unhealthy',
        responseTime,
        lastChecked: new Date()
      };

      this.healthStatus.set(serviceName, status);
      healthLogger.serviceHealthCheck(serviceName, status.status === 'unknown' ? 'unhealthy' : status.status, responseTime);
      
      return status.status === 'healthy';
    } catch (error: any) {
      const responseTime = Date.now() - Date.now();
      const status: ServiceStatus = {
        name: serviceName,
        url: service.url,
        status: 'unhealthy',
        responseTime,
        lastChecked: new Date(),
        error: error.message
      };

      this.healthStatus.set(serviceName, status);
      healthLogger.serviceHealthCheck(serviceName, 'unhealthy', responseTime, error.message);
      
      return false;
    }
  }

  getHealthStatus(serviceName: string): ServiceStatus | undefined {
    return this.healthStatus.get(serviceName);
  }

  getAllHealthStatuses(): ServiceStatus[] {
    return Array.from(this.healthStatus.values());
  }

  async checkAllServices(): Promise<ServiceStatus[]> {
    const promises = Array.from(this.services.keys()).map(async (serviceName) => {
      await this.isHealthy(serviceName);
      return this.healthStatus.get(serviceName)!;
    });

    return Promise.all(promises);
  }

  getHealthyServices(): ServiceConfig[] {
    return this.getAllServices().filter(service => {
      const status = this.healthStatus.get(service.name);
      return status && status.status === 'healthy';
    });
  }

  getUnhealthyServices(): ServiceConfig[] {
    return this.getAllServices().filter(service => {
      const status = this.healthStatus.get(service.name);
      return !status || status.status !== 'healthy';
    });
  }

  // Auto-register default services
  initializeDefaultServices(): void {
    const defaultServices: ServiceConfig[] = [
      {
        name: 'auth-service',
        url: process.env.AUTH_SERVICE_URL || 'http://localhost:3003',
        healthEndpoint: '/health',
        timeout: 5000,
        retryAttempts: 3
      },
      {
        name: 'user-service',
        url: process.env.USER_SERVICE_URL || 'http://localhost:3002',
        healthEndpoint: '/health',
        timeout: 5000,
        retryAttempts: 3
      },
      {
        name: 'email-service',
        url: process.env.EMAIL_SERVICE_URL || 'http://localhost:3004',
        healthEndpoint: '/health',
        timeout: 5000,
        retryAttempts: 3
      },
      {
        name: 'rbac-service',
        url: process.env.RBAC_SERVICE_URL || 'http://localhost:3006',
        healthEndpoint: '/health',
        timeout: 5000,
        retryAttempts: 3
      }
    ];

    for (const service of defaultServices) {
      this.register(service);
    }

    logger.info('Default services initialized', { 
      count: defaultServices.length,
      services: defaultServices.map(s => s.name)
    });
  }

  // Start periodic health checks
  startHealthChecks(intervalMs: number = 30000): void {
    setInterval(async () => {
      logger.info('Starting periodic health checks');
      await this.checkAllServices();
    }, intervalMs);
  }
}

export const serviceRegistry = new ServiceRegistry();
