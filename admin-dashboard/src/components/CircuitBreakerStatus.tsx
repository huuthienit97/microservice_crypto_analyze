import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Chip,
  Alert,
  LinearProgress,
} from '@mui/material';
import {
  CheckCircle,
  Error,
  Warning,
  Schedule,
} from '@mui/icons-material';
import { apiService } from '../services/api';
import { CircuitBreakerState } from '../types';

const CircuitBreakerStatus: React.FC = () => {
  const [circuitBreakers, setCircuitBreakers] = useState<CircuitBreakerState[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCircuitBreakers = async () => {
    try {
      setError(null);
      const response = await apiService.getCircuitBreakers();
      const list = Array.isArray(response?.circuitBreakers) ? response.circuitBreakers : [];
      setCircuitBreakers(list);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch circuit breaker status');
      console.error('Circuit breaker fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCircuitBreakers();
    const interval = setInterval(fetchCircuitBreakers, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const getStateColor = (state: string) => {
    switch (state) {
      case 'CLOSED': return 'success';
      case 'OPEN': return 'error';
      case 'HALF_OPEN': return 'warning';
      default: return 'default';
    }
  };

  const getStateIcon = (state: string) => {
    switch (state) {
      case 'CLOSED': return <CheckCircle />;
      case 'OPEN': return <Error />;
      case 'HALF_OPEN': return <Warning />;
      default: return <Warning />;
    }
  };

  const formatDate = (timestamp: number) => {
    if (!timestamp) return 'Never';
    return new Date(timestamp).toLocaleString();
  };

  if (loading) {
    return <LinearProgress />;
  }

  if (error) {
    return (
      <Alert severity="error">
        Failed to load circuit breaker status: {error}
      </Alert>
    );
  }

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        Circuit Breaker Status
      </Typography>
      
      {circuitBreakers.length === 0 ? (
        <Alert severity="info">
          No circuit breakers configured
        </Alert>
      ) : (
        <Grid container spacing={3}>
          {circuitBreakers.map((breaker, index) => (
            <Grid item xs={12} md={6} key={index}>
              <Card>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6">
                      Circuit Breaker {index + 1}
                    </Typography>
                    <Chip
                      icon={getStateIcon(breaker.state)}
                      label={breaker.state}
                      color={getStateColor(breaker.state)}
                    />
                  </Box>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Failure Count
                    </Typography>
                    <Typography variant="h6">
                      {breaker.failureCount}
                    </Typography>
                  </Box>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Last Failure
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Schedule fontSize="small" />
                      <Typography variant="body2">
                        {formatDate(breaker.lastFailureTime)}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Next Attempt
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Schedule fontSize="small" />
                      <Typography variant="body2">
                        {formatDate(breaker.nextAttempt)}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Visual State Indicator */}
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      State Progress
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={
                        breaker.state === 'CLOSED' ? 100 :
                        breaker.state === 'HALF_OPEN' ? 50 : 0
                      }
                      color={getStateColor(breaker.state) as any}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default CircuitBreakerStatus;
