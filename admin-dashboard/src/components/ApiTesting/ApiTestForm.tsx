import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  FormControlLabel,
  Switch,
  Typography,
  Box,
  Grid,
  Chip,
  Divider,
  Alert,
  CircularProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  ExpandMore,
  Close,
  PlayArrow,
  ContentCopy,
  CheckCircle,
  Error as ErrorIcon,
  Info
} from '@mui/icons-material';
import { ApiEndpoint, ApiTestRequest, ApiTestResponse } from '../../types/api.types';
import { apiTester } from '../../services/apiTester';

interface ApiTestFormProps {
  open: boolean;
  endpoint: ApiEndpoint | null;
  onClose: () => void;
}

const ApiTestForm: React.FC<ApiTestFormProps> = ({ open, endpoint, onClose }) => {
  const [parameters, setParameters] = useState<Record<string, any>>({});
  const [useCustomAuth, setUseCustomAuth] = useState(false);
  const [customToken, setCustomToken] = useState('');
  const [customHeaders, setCustomHeaders] = useState('');
  const [testResult, setTestResult] = useState<ApiTestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (endpoint) {
      // Initialize parameters with default values
      const initialParams: Record<string, any> = {};
      endpoint.parameters.forEach(param => {
        if (param.example !== undefined) {
          initialParams[param.name] = param.example;
        } else if (param.type === 'object') {
          initialParams[param.name] = '{}';
        } else if (param.type === 'array') {
          initialParams[param.name] = '[]';
        } else {
          initialParams[param.name] = '';
        }
      });
      setParameters(initialParams);
      setTestResult(null);
    }
  }, [endpoint]);

  const handleParameterChange = (paramName: string, value: any) => {
    setParameters(prev => ({
      ...prev,
      [paramName]: value
    }));
  };

  const handleTest = async () => {
    if (!endpoint) return;

    setLoading(true);
    setTestResult(null);

    try {
      const request: ApiTestRequest = {
        endpoint,
        parameters,
        useCustomAuth,
        customToken: useCustomAuth ? customToken : undefined,
        customHeaders: useCustomAuth && customHeaders ? JSON.parse(customHeaders) : undefined
      };

      const result = await apiTester.testApiEndpoint(request);
      setTestResult(result);
    } catch (error) {
      setTestResult({
        success: false,
        status: 0,
        statusText: 'Test Error',
        headers: {},
        data: null,
        timing: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'success';
    if (status >= 400 && status < 500) return 'warning';
    if (status >= 500) return 'error';
    return 'info';
  };

  if (!endpoint) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          minHeight: '80vh',
          maxHeight: '90vh'
        }
      }}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center" gap={2}>
            <Chip
              label={endpoint.method}
              sx={{
                backgroundColor: apiTester.getMethodBgColor(endpoint.method),
                color: apiTester.getMethodColor(endpoint.method),
                fontWeight: 600
              }}
            />
            <Typography variant="h6" sx={{ fontFamily: 'monospace' }}>
              {endpoint.path}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <Close />
          </IconButton>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {endpoint.description}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={3}>
          {/* Parameters Section */}
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>
              Parameters
            </Typography>
            
            {endpoint.parameters.length === 0 ? (
              <Alert severity="info">No parameters required</Alert>
            ) : (
              <Box display="flex" flexDirection="column" gap={2}>
                {endpoint.parameters.map((param, index) => (
                  <TextField
                    key={index}
                    label={`${param.name}${param.required ? ' *' : ''}`}
                    value={parameters[param.name] || ''}
                    onChange={(e) => handleParameterChange(param.name, e.target.value)}
                    fullWidth
                    multiline={param.type === 'object' || param.type === 'array'}
                    rows={param.type === 'object' || param.type === 'array' ? 3 : 1}
                    helperText={
                      <Box>
                        <Typography variant="caption" display="block">
                          {param.description}
                        </Typography>
                        <Box display="flex" gap={1} mt={0.5}>
                          <Chip label={param.type} size="small" variant="outlined" />
                          <Chip label={param.in} size="small" color="primary" variant="outlined" />
                          {param.required && (
                            <Chip label="Required" size="small" color="error" variant="outlined" />
                          )}
                        </Box>
                      </Box>
                    }
                    required={param.required}
                  />
                ))}
              </Box>
            )}

            <Divider sx={{ my: 3 }} />

            {/* Authentication Section */}
            <Typography variant="h6" gutterBottom>
              Authentication
            </Typography>
            
            <FormControlLabel
              control={
                <Switch
                  checked={useCustomAuth}
                  onChange={(e) => setUseCustomAuth(e.target.checked)}
                />
              }
              label="Use custom authentication"
            />

            {useCustomAuth && (
              <Box display="flex" flexDirection="column" gap={2} mt={2}>
                <TextField
                  label="Custom Token"
                  value={customToken}
                  onChange={(e) => setCustomToken(e.target.value)}
                  fullWidth
                  placeholder="Bearer token or custom auth token"
                />
                <TextField
                  label="Custom Headers (JSON)"
                  value={customHeaders}
                  onChange={(e) => setCustomHeaders(e.target.value)}
                  fullWidth
                  multiline
                  rows={3}
                  placeholder='{"X-Custom-Header": "value"}'
                  helperText="Enter additional headers as JSON object"
                />
              </Box>
            )}

            {!useCustomAuth && (
              <Alert severity="info" sx={{ mt: 2 }}>
                Using admin authentication token from current session
              </Alert>
            )}
          </Grid>

          {/* Results Section */}
          <Grid item xs={12} md={6}>
            <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
              <Typography variant="h6">
                Test Results
              </Typography>
              <Button
                variant="contained"
                startIcon={loading ? <CircularProgress size={20} /> : <PlayArrow />}
                onClick={handleTest}
                disabled={loading}
                sx={{
                  background: `linear-gradient(135deg, ${apiTester.getMethodColor(endpoint.method)} 0%, ${apiTester.getMethodColor(endpoint.method)}CC 100%)`,
                }}
              >
                {loading ? 'Testing...' : 'Test API'}
              </Button>
            </Box>

            {testResult && (
              <Box>
                {/* Status */}
                <Alert
                  severity={getStatusColor(testResult.status)}
                  icon={testResult.success ? <CheckCircle /> : <ErrorIcon />}
                  sx={{ mb: 2 }}
                >
                  <Typography variant="body2">
                    {testResult.status} {testResult.statusText} • {testResult.timing}ms
                  </Typography>
                </Alert>

                {/* Response Details */}
                <Accordion defaultExpanded>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="subtitle1">Response Body</Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box position="relative">
                      <IconButton
                        size="small"
                        onClick={() => copyToClipboard(apiTester.formatResponseData(testResult.data))}
                        sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}
                      >
                        {copied ? <CheckCircle color="success" /> : <ContentCopy />}
                      </IconButton>
                      <TextField
                        multiline
                        rows={8}
                        value={apiTester.formatResponseData(testResult.data)}
                        fullWidth
                        InputProps={{
                          readOnly: true,
                          sx: {
                            fontFamily: 'monospace',
                            fontSize: '0.875rem',
                            backgroundColor: 'rgba(0, 0, 0, 0.1)'
                          }
                        }}
                      />
                    </Box>
                  </AccordionDetails>
                </Accordion>

                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="subtitle1">Response Headers</Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box position="relative">
                      <IconButton
                        size="small"
                        onClick={() => copyToClipboard(JSON.stringify(testResult.headers, null, 2))}
                        sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}
                      >
                        {copied ? <CheckCircle color="success" /> : <ContentCopy />}
                      </IconButton>
                      <TextField
                        multiline
                        rows={4}
                        value={JSON.stringify(testResult.headers, null, 2)}
                        fullWidth
                        InputProps={{
                          readOnly: true,
                          sx: {
                            fontFamily: 'monospace',
                            fontSize: '0.875rem',
                            backgroundColor: 'rgba(0, 0, 0, 0.1)'
                          }
                        }}
                      />
                    </Box>
                  </AccordionDetails>
                </Accordion>

                {testResult.error && (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    <Typography variant="body2">
                      <strong>Error:</strong> {testResult.error}
                    </Typography>
                  </Alert>
                )}
              </Box>
            )}

            {!testResult && (
              <Alert severity="info">
                <Typography variant="body2">
                  Click "Test API" to send the request and see results here.
                </Typography>
              </Alert>
            )}
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ApiTestForm;
