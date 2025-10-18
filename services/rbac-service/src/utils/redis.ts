import Redis from 'ioredis';
import { config } from '../config';
import { logger } from './logger';

class RedisConnection {
  private client: Redis;
  private isConnected: boolean = false;

  constructor() {
    this.client = new Redis(config.redis.url, {
      enableReadyCheck: false,
      maxRetriesPerRequest: null,
    });

    this.client.on('connect', () => {
      logger.info('Redis client connected', { service: 'rbac-service' });
    });

    this.client.on('ready', () => {
      logger.info('Redis client ready', { service: 'rbac-service' });
      this.isConnected = true;
    });

    this.client.on('error', (err) => {
      logger.error('Redis connection error', { 
        service: 'rbac-service',
        error: err.message 
      });
      this.isConnected = false;
    });

    this.client.on('close', () => {
      logger.info('Redis connection closed', { service: 'rbac-service' });
      this.isConnected = false;
    });
  }

  async connect(): Promise<void> {
    try {
      await this.client.ping();
      this.isConnected = true;
      logger.info('Redis connection successful', {
        service: 'rbac-service',
        responseTime: Date.now()
      });
    } catch (error: any) {
      this.isConnected = false;
      logger.error('Redis connection failed', {
        service: 'rbac-service',
        error: error.message
      });
      throw error;
    }
  }

  async get(key: string): Promise<string | null> {
    try {
      return await this.client.get(key);
    } catch (error: any) {
      logger.error('Redis GET error', { error: error.message, key });
      return null;
    }
  }

  async set(key: string, value: string, ttl?: number): Promise<boolean> {
    try {
      if (ttl) {
        await this.client.setex(key, ttl, value);
      } else {
        await this.client.set(key, value);
      }
      return true;
    } catch (error: any) {
      logger.error('Redis SET error', { error: error.message, key });
      return false;
    }
  }

  async del(key: string): Promise<boolean> {
    try {
      await this.client.del(key);
      return true;
    } catch (error: any) {
      logger.error('Redis DEL error', { error: error.message, key });
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error: any) {
      logger.error('Redis EXISTS error', { error: error.message, key });
      return false;
    }
  }

  async keys(pattern: string): Promise<string[]> {
    try {
      return await this.client.keys(pattern);
    } catch (error: any) {
      logger.error('Redis KEYS error', { error: error.message, pattern });
      return [];
    }
  }

  async flushdb(): Promise<boolean> {
    try {
      await this.client.flushdb();
      return true;
    } catch (error: any) {
      logger.error('Redis FLUSHDB error', { error: error.message });
      return false;
    }
  }

  async close(): Promise<void> {
    await this.client.quit();
    this.isConnected = false;
    logger.info('Redis connection closed', { service: 'rbac-service' });
  }

  isHealthy(): boolean {
    return this.isConnected;
  }

  getClient(): Redis {
    return this.client;
  }
}

export const redis = new RedisConnection();
