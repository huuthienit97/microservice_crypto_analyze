import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  LinearProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Speed,
  Error,
  CheckCircle,
} from '@mui/icons-material';
import { apiService } from '../services/api';

const ServiceMetrics: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      setError(null);
      const [metricsData, servicesData] = await Promise.all([
        apiService.getMetrics(),
        apiService.getServices()
      ]);
      setMetrics(metricsData);
      setServices(servicesData.services || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch metrics');
      console.error('Metrics fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'success';
      case 'unhealthy': return 'error';
      default: return 'warning';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle />;
      case 'unhealthy': return <Error />;
      default: return <Error />;
    }
  };

  if (loading) {
    return <LinearProgress />;
  }

  if (error) {
    return (
      <Alert severity="error">
        Failed to load metrics: {error}
      </Alert>
    );
  }

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        Service Metrics
      </Typography>
      
      <Grid container spacing={3}>
        {/* Overall Metrics */}
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <TrendingUp />
                <Typography variant="h6">Success Rate</Typography>
              </Box>
              <Typography variant="h4" color="primary">
                {metrics?.successRate ? `${(metrics.successRate * 100).toFixed(1)}%` : 'N/A'}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={metrics?.successRate ? metrics.successRate * 100 : 0}
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Speed />
                <Typography variant="h6">Avg Response</Typography>
              </Box>
              <Typography variant="h4" color="primary">
                {metrics?.averageResponseTime ? `${metrics.averageResponseTime}ms` : 'N/A'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <TrendingDown />
                <Typography variant="h6">Error Rate</Typography>
              </Box>
              <Typography variant="h4" color="error">
                {metrics?.errorRate ? `${(metrics.errorRate * 100).toFixed(1)}%` : 'N/A'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Error />
                <Typography variant="h6">Total Requests</Typography>
              </Box>
              <Typography variant="h4" color="primary">
                {metrics?.totalRequests || 'N/A'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Services Table */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Service Details
              </Typography>
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Service</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Response Time</TableCell>
                      <TableCell>Last Checked</TableCell>
                      <TableCell>URL</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {services.map((service) => (
                      <TableRow key={service.name}>
                        <TableCell sx={{ textTransform: 'capitalize' }}>
                          {service.name.replace('-', ' ')}
                        </TableCell>
                        <TableCell>
                          <Chip
                            icon={getStatusIcon(service.health?.status || 'unknown')}
                            label={service.health?.status || 'Unknown'}
                            color={getStatusColor(service.health?.status || 'unknown')}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>{service.health?.responseTime || 'N/A'}ms</TableCell>
                        <TableCell>
                          {service.health?.lastChecked 
                            ? new Date(service.health.lastChecked).toLocaleString()
                            : 'N/A'
                          }
                        </TableCell>
                        <TableCell>{service.url}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ServiceMetrics;
