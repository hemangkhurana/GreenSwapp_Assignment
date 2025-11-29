import { Paper, Chip, Typography, Stack } from '@mui/material';
import { Assessment } from '@mui/icons-material';

function MetricsSection({ metadata }) {
  return (
    <Paper elevation={4} sx={{ p: 3, mb: 3, borderRadius: 3, bgcolor: '#f8f9fa' }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Assessment color="primary" />
        <Typography variant="h6" fontWeight="600">
          Execution Summary
        </Typography>
      </Stack>
      
      <Stack direction="row" spacing={2} flexWrap="wrap">
        <Chip 
          label={`Runs: ${metadata.total_runs}`} 
          color="primary" 
          size="medium"
          sx={{ fontWeight: 'bold' }}
        />
        {metadata.consistency && (
          <>
            <Chip 
              label={`Consistency: ${(metadata.consistency.score * 100).toFixed(1)}%`} 
              color={metadata.consistency.score > 0.85 ? 'success' : metadata.consistency.score > 0.7 ? 'warning' : 'error'} 
              size="medium"
              sx={{ fontWeight: 'bold' }}
            />
            {metadata.consistency.min !== undefined && (
              <Chip 
                label={`Min: ${(metadata.consistency.min * 100).toFixed(1)}%`}
                variant="outlined"
                size="medium"
              />
            )}
            {metadata.consistency.max !== undefined && (
              <Chip 
                label={`Max: ${(metadata.consistency.max * 100).toFixed(1)}%`}
                variant="outlined"
                size="medium"
              />
            )}
            {metadata.consistency.std !== undefined && (
              <Chip 
                label={`Std: ${metadata.consistency.std.toFixed(3)}`}
                variant="outlined"
                size="medium"
              />
            )}
          </>
        )}
        <Chip 
          label={`Avg Time: ${metadata.avg_execution_time_ms}ms`}
          size="medium"
          sx={{ fontWeight: 'bold' }}
        />
      </Stack>
    </Paper>
  );
}

export default MetricsSection;

