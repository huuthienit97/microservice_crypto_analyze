import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Grid,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  Button,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  InputAdornment,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Search,
  Refresh,
  FilterList,
  Api,
  Security,
  Speed
} from '@mui/icons-material';
import { ApiEndpoint, ApiService } from '../../types/api.types';
import { apiServices } from '../../services/apiDefinitions';
import { apiTester } from '../../services/apiTester';
import ApiEndpointCard from './ApiEndpointCard';
import ApiTestForm from './ApiTestForm';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const ApiTestingDashboard: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [selectedEndpoint, setSelectedEndpoint] = useState<ApiEndpoint | null>(null);
  const [testFormOpen, setTestFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [authFilter, setAuthFilter] = useState('all');
  const [endpoints, setEndpoints] = useState<ApiEndpoint[]>([]);
  const [filteredEndpoints, setFilteredEndpoints] = useState<ApiEndpoint[]>([]);

  useEffect(() => {
    loadEndpoints();
  }, []);

  useEffect(() => {
    filterEndpoints();
  }, [endpoints, searchTerm, categoryFilter, authFilter, tabValue]);

  const loadEndpoints = async () => {
    setLoading(true);
    try {
      const allEndpoints = await apiTester.getApiEndpoints();
      setEndpoints(allEndpoints);
    } catch (error) {
      console.error('Failed to load endpoints:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterEndpoints = () => {
    const currentService = apiServices[tabValue];
    let filtered = endpoints.filter(ep => ep.service === currentService.name);

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(ep =>
        ep.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ep.path.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ep.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply category filter
    if (categoryFilter) {
      filtered = filtered.filter(ep => ep.category === categoryFilter);
    }

    // Apply auth filter
    if (authFilter === 'auth') {
      filtered = filtered.filter(ep => ep.authenticationRequired);
    } else if (authFilter === 'public') {
      filtered = filtered.filter(ep => !ep.authenticationRequired);
    }

    setFilteredEndpoints(filtered);
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    setSearchTerm('');
    setCategoryFilter('');
    setAuthFilter('all');
  };

  const handleTestEndpoint = (endpoint: ApiEndpoint) => {
    setSelectedEndpoint(endpoint);
    setTestFormOpen(true);
  };

  const handleCloseTestForm = () => {
    setTestFormOpen(false);
    setSelectedEndpoint(null);
  };

  const getCategories = (serviceName: string) => {
    const serviceEndpoints = endpoints.filter(ep => ep.service === serviceName);
    return Array.from(new Set(serviceEndpoints.map(ep => ep.category)));
  };

  const getStats = (serviceName: string) => {
    const serviceEndpoints = endpoints.filter(ep => ep.service === serviceName);
    return {
      total: serviceEndpoints.length,
      auth: serviceEndpoints.filter(ep => ep.authenticationRequired).length,
      public: serviceEndpoints.filter(ep => !ep.authenticationRequired).length,
      rateLimited: serviceEndpoints.filter(ep => ep.rateLimited).length
    };
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%' }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
        <Typography variant="h4" gutterBottom>
          API Testing Dashboard
        </Typography>
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={loadEndpoints}
          disabled={loading}
        >
          Refresh
        </Button>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder="Search APIs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  label="Category"
                >
                  <MenuItem value="">All Categories</MenuItem>
                  {getCategories(apiServices[tabValue].name).map(category => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Authentication</InputLabel>
                <Select
                  value={authFilter}
                  onChange={(e) => setAuthFilter(e.target.value)}
                  label="Authentication"
                >
                  <MenuItem value="all">All</MenuItem>
                  <MenuItem value="auth">Requires Auth</MenuItem>
                  <MenuItem value="public">Public</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <Box display="flex" gap={1}>
                <Chip
                  icon={<Api />}
                  label={`${getStats(apiServices[tabValue].name).total} APIs`}
                  color="primary"
                  variant="outlined"
                />
                {getStats(apiServices[tabValue].name).auth > 0 && (
                  <Chip
                    icon={<Security />}
                    label={`${getStats(apiServices[tabValue].name).auth} Auth`}
                    color="warning"
                    variant="outlined"
                  />
                )}
                {getStats(apiServices[tabValue].name).rateLimited > 0 && (
                  <Chip
                    icon={<Speed />}
                    label={`${getStats(apiServices[tabValue].name).rateLimited} Rate Limited`}
                    color="info"
                    variant="outlined"
                  />
                )}
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={handleTabChange}>
          {apiServices.map((service, index) => (
            <Tab
              key={service.name}
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <Typography variant="subtitle1">{service.name}</Typography>
                  <Chip
                    label={getStats(service.name).total}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                </Box>
              }
            />
          ))}
        </Tabs>
      </Box>

      {/* Tab Panels */}
      {apiServices.map((service, index) => (
        <TabPanel key={service.name} value={tabValue} index={index}>
          <Box mb={2}>
            <Typography variant="h6" gutterBottom>
              {service.description}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Base URL: <code>{service.baseUrl}</code>
            </Typography>
          </Box>

          {filteredEndpoints.length === 0 ? (
            <Alert severity="info">
              {searchTerm || categoryFilter || authFilter !== 'all'
                ? 'No APIs match your current filters.'
                : 'No APIs available for this service.'}
            </Alert>
          ) : (
            <Grid container spacing={2}>
              {filteredEndpoints.map((endpoint, idx) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={idx}>
                  <ApiEndpointCard
                    endpoint={endpoint}
                    onTest={handleTestEndpoint}
                  />
                </Grid>
              ))}
            </Grid>
          )}
        </TabPanel>
      ))}

      {/* Test Form Dialog */}
      <ApiTestForm
        open={testFormOpen}
        endpoint={selectedEndpoint}
        onClose={handleCloseTestForm}
      />
    </Box>
  );
};

export default ApiTestingDashboard;
