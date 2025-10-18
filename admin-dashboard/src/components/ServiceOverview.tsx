import React from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Box,
  LinearProgress,
  Alert,
} from '@mui/material';
import {
  CheckCircle,
  Error,
  Warning,
  Memory,
  Speed,
  Schedule,
} from '@mui/icons-material';
import { useRealtimeHealth } from '../hooks/useRealtimeHealth';

const ServiceOverview: React.FC = () => {
  const { data: healthData, loading, error } = useRealtimeHealth(5000);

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
      default: return <Warning />;
    }
  };

  const formatBytes = (bytes: number) => {
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  };

  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  if (loading && !healthData) {
    return <LinearProgress />;
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3 }}>
        Failed to load health data: {error}
      </Alert>
    );
  }

  return (
    <Box
      sx={{
        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(236, 72, 153, 0.1) 100%)',
        borderRadius: '20px',
        p: 3,
        mb: 4,
        border: '1px solid rgba(99, 102, 241, 0.2)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <Typography 
        variant="h4" 
        component="h1" 
        gutterBottom
        sx={{
          background: 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontWeight: 700,
          mb: 3,
        }}
      >
        🚀 Service Status Overview
      </Typography>

      {/* Gateway Status */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">API Gateway</Typography>
            <Chip
              icon={getStatusIcon(healthData?.status || 'unknown')}
              label={healthData?.status || 'Unknown'}
              color={getStatusColor(healthData?.status || 'unknown')}
            />
          </Box>
          
          <Grid container spacing={2}>
            <Grid item xs={12} md={3}>
              <Box display="flex" alignItems="center" gap={1}>
                <Schedule />
                <Typography variant="body2">
                  Uptime: {healthData ? formatUptime(healthData.uptime) : 'N/A'}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={3}>
              <Box display="flex" alignItems="center" gap={1}>
                <Memory />
                <Typography variant="body2">
                  Memory: {healthData ? formatBytes(healthData.memory.used) : 'N/A'} / {healthData ? formatBytes(healthData.memory.total) : 'N/A'}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              {healthData && (
                <LinearProgress
                  variant="determinate"
                  value={(healthData.memory.used / healthData.memory.total) * 100}
                  sx={{ mt: 1 }}
                />
              )}
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Services Status */}
      <Grid container spacing={3}>
        {healthData?.services.map((service, index) => (
          <Grid item xs={12} md={4} key={service.name}>
            <Card
              sx={{
                animation: `fadeInUp 0.6s ease-out ${index * 0.1}s both`,
                '@keyframes fadeInUp': {
                  '0%': {
                    opacity: 0,
                    transform: 'translateY(30px)',
                  },
                  '100%': {
                    opacity: 1,
                    transform: 'translateY(0)',
                  },
                },
              }}
            >
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6" sx={{ textTransform: 'capitalize' }}>
                    {service.name.replace('-', ' ')}
                  </Typography>
                  <Chip
                    icon={getStatusIcon(service.status)}
                    label={service.status}
                    color={getStatusColor(service.status)}
                    size="small"
                  />
                </Box>
                
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Speed />
                  <Typography variant="body2">
                    Response: {service.responseTime}ms
                  </Typography>
                </Box>
                
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  URL: {service.url}
                </Typography>
                
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Last checked: {new Date(service.lastChecked).toLocaleTimeString()}
                </Typography>
                
                {service.error && (
                  <Typography variant="body2" color="error">
                    Error: {service.error}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default ServiceOverview;
