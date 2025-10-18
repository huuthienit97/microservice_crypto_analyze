import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { HealthResponse } from '../types';

interface UseRealtimeHealthReturn {
  data: HealthResponse | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  lastUpdate: Date | null;
}

export const useRealtimeHealth = (interval: number = 5000): UseRealtimeHealthReturn => {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const healthData = await apiService.getHealthStatus();
      setData(healthData);
      setLastUpdate(new Date());
    } catch (err: any) {
      setError(err.message || 'Failed to fetch health data');
      console.error('Health data fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    await fetchData();
  }, [fetchData]);

  useEffect(() => {
    // Initial fetch
    fetchData();

    // Set up interval for auto-refresh
    const intervalId = setInterval(fetchData, interval);

    // Cleanup on unmount
    return () => {
      clearInterval(intervalId);
    };
  }, [fetchData, interval]);

  return {
    data,
    loading,
    error,
    refresh,
    lastUpdate,
  };
};
