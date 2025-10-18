import React from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  Box,
  Tooltip,
  IconButton
} from '@mui/material';
import {
  PlayArrow,
  Info,
  Security,
  Speed
} from '@mui/icons-material';
import { ApiEndpoint } from '../../types/api.types';
import { apiTester } from '../../services/apiTester';

interface ApiEndpointCardProps {
  endpoint: ApiEndpoint;
  onTest: (endpoint: ApiEndpoint) => void;
  onInfo?: (endpoint: ApiEndpoint) => void;
}

const ApiEndpointCard: React.FC<ApiEndpointCardProps> = ({
  endpoint,
  onTest,
  onInfo
}) => {
  const methodColor = apiTester.getMethodColor(endpoint.method);
  const methodBgColor = apiTester.getMethodBgColor(endpoint.method);

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 12px 40px rgba(99, 102, 241, 0.2)',
        }
      }}
    >
      <CardContent sx={{ flexGrow: 1, pb: 1 }}>
        <Box display="flex" alignItems="center" gap={1} mb={2}>
          <Chip
            label={endpoint.method}
            sx={{
              backgroundColor: methodBgColor,
              color: methodColor,
              fontWeight: 600,
              border: `1px solid ${methodColor}20`,
            }}
          />
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              fontFamily: 'monospace',
              fontSize: '0.875rem',
              flexGrow: 1,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {endpoint.path}
          </Typography>
        </Box>

        <Typography variant="h6" gutterBottom sx={{ fontSize: '1.1rem', fontWeight: 600 }}>
          {endpoint.description}
        </Typography>

        <Box display="flex" alignItems="center" gap={1} mb={2}>
          <Chip
            label={endpoint.category}
            size="small"
            variant="outlined"
            sx={{ fontSize: '0.75rem' }}
          />
          {endpoint.authenticationRequired && (
            <Tooltip title="Authentication Required">
              <Chip
                icon={<Security />}
                label="Auth"
                size="small"
                color="warning"
                variant="outlined"
                sx={{ fontSize: '0.75rem' }}
              />
            </Tooltip>
          )}
          {endpoint.rateLimited && (
            <Tooltip title="Rate Limited">
              <Chip
                icon={<Speed />}
                label="Rate Limited"
                size="small"
                color="info"
                variant="outlined"
                sx={{ fontSize: '0.75rem' }}
              />
            </Tooltip>
          )}
        </Box>

        {endpoint.tags && endpoint.tags.length > 0 && (
          <Box display="flex" flexWrap="wrap" gap={0.5} mb={1}>
            {endpoint.tags.map((tag, index) => (
              <Chip
                key={index}
                label={tag}
                size="small"
                variant="filled"
                sx={{
                  fontSize: '0.7rem',
                  height: '20px',
                  backgroundColor: 'rgba(99, 102, 241, 0.1)',
                  color: 'primary.main',
                  '& .MuiChip-label': {
                    px: 1
                  }
                }}
              />
            ))}
          </Box>
        )}

        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
          {endpoint.parameters.length} parameter{endpoint.parameters.length !== 1 ? 's' : ''}
        </Typography>
      </CardContent>

      <CardActions sx={{ pt: 0, px: 2, pb: 2 }}>
        <Button
          variant="contained"
          startIcon={<PlayArrow />}
          onClick={() => onTest(endpoint)}
          fullWidth
          sx={{
            background: `linear-gradient(135deg, ${methodColor} 0%, ${methodColor}CC 100%)`,
            '&:hover': {
              background: `linear-gradient(135deg, ${methodColor}CC 0%, ${methodColor} 100%)`,
            }
          }}
        >
          Test API
        </Button>
        {onInfo && (
          <Tooltip title="View Details">
            <IconButton
              onClick={() => onInfo(endpoint)}
              size="small"
              sx={{ ml: 1 }}
            >
              <Info />
            </IconButton>
          </Tooltip>
        )}
      </CardActions>
    </Card>
  );
};

export default ApiEndpointCard;
