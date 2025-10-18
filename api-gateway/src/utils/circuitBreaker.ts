import { CircuitBreakerState, CircuitBreakerConfig } from '../types';
import { logger, serviceLogger } from './logger';

export class CircuitBreaker {
  private state: CircuitBreakerState;
  private config: CircuitBreakerConfig;

  constructor(config: CircuitBreakerConfig) {
    this.config = config;
    this.state = {
      state: 'CLOSED',
      failureCount: 0,
      lastFailureTime: 0,
      nextAttempt: 0
    };
  }

  async execute<T>(operation: () => Promise<T>, fallback?: () => T): Promise<T> {
    if (this.state.state === 'OPEN') {
      if (Date.now() < this.state.nextAttempt) {
        serviceLogger.circuitBreakerTriggered('unknown', 'OPEN', this.state.failureCount);
        if (fallback) {
          return fallback();
        }
        throw new Error('Circuit breaker is OPEN');
      } else {
        this.state.state = 'HALF_OPEN';
      }
    }

    try {
      const result = await Promise.race([
        operation(),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Operation timeout')), this.config.timeout)
        )
      ]);

      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      serviceLogger.circuitBreakerTriggered('unknown', this.state.state, this.state.failureCount);
      
      if (fallback) {
        return fallback();
      }
      throw error;
    }
  }

  private onSuccess(): void {
    this.state.failureCount = 0;
    this.state.state = 'CLOSED';
  }

  private onFailure(): void {
    this.state.failureCount++;
    this.state.lastFailureTime = Date.now();

    if (this.state.failureCount >= this.config.threshold) {
      this.state.state = 'OPEN';
      this.state.nextAttempt = Date.now() + this.config.resetTimeout;
    }
  }

  getState(): CircuitBreakerState {
    return { ...this.state };
  }

  reset(): void {
    this.state = {
      state: 'CLOSED',
      failureCount: 0,
      lastFailureTime: 0,
      nextAttempt: 0
    };
  }

  isOpen(): boolean {
    return this.state.state === 'OPEN';
  }

  isHalfOpen(): boolean {
    return this.state.state === 'HALF_OPEN';
  }

  isClosed(): boolean {
    return this.state.state === 'CLOSED';
  }
}

// Circuit breaker manager for multiple services
export class CircuitBreakerManager {
  private breakers: Map<string, CircuitBreaker> = new Map();

  getBreaker(serviceName: string, config: CircuitBreakerConfig): CircuitBreaker {
    if (!this.breakers.has(serviceName)) {
      this.breakers.set(serviceName, new CircuitBreaker(config));
    }
    return this.breakers.get(serviceName)!;
  }

  getBreakerState(serviceName: string): CircuitBreakerState | null {
    const breaker = this.breakers.get(serviceName);
    return breaker ? breaker.getState() : null;
  }

  getAllStates(): Record<string, CircuitBreakerState> {
    const states: Record<string, CircuitBreakerState> = {};
    for (const [serviceName, breaker] of this.breakers) {
      states[serviceName] = breaker.getState();
    }
    return states;
  }

  resetBreaker(serviceName: string): void {
    const breaker = this.breakers.get(serviceName);
    if (breaker) {
      breaker.reset();
    }
  }

  resetAllBreakers(): void {
    for (const breaker of this.breakers.values()) {
      breaker.reset();
    }
  }
}

export const circuitBreakerManager = new CircuitBreakerManager();
