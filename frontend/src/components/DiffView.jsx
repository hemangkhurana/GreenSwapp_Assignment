import { Paper, Typography, Box, Button, Chip } from '@mui/material';
import { Close, CompareArrows } from '@mui/icons-material';
import { diffLines } from 'diff';

function DiffView({ run1, run2, onClose }) {
  const differences = diffLines(run1.output, run2.output);

  return (
    <Paper elevation={6} sx={{ borderRadius: 3, overflow: 'hidden', mb: 3 }}>
      <Box sx={{ bgcolor: 'success.main', p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <CompareArrows sx={{ color: 'white' }} />
          <Typography variant="h6" fontWeight="600" sx={{ color: 'white' }}>
            Diff View: Run #{run1.run_id} vs Run #{run2.run_id}
          </Typography>
        </Box>
        <Button 
          startIcon={<Close />}
          onClick={onClose}
          sx={{ color: 'white' }}
        >
          Close
        </Button>
      </Box>

      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <Chip label={`Run #${run1.run_id} (${run1.execution_time_ms}ms)`} color="error" size="small" />
          <Chip label={`Run #${run2.run_id} (${run2.execution_time_ms}ms)`} color="success" size="small" />
        </Box>

        <Box
          sx={{
            fontFamily: 'monospace',
            fontSize: '0.85rem',
            bgcolor: '#f9f9f9',
            p: 2,
            borderRadius: 1,
            border: '1px solid #e0e0e0',
            maxHeight: 500,
            overflow: 'auto'
          }}
        >
          {differences.map((part, index) => {
            let bgColor = 'transparent';
            let color = 'inherit';
            let prefix = ' ';

            if (part.added) {
              bgColor = '#e6ffed';
              color = '#22863a';
              prefix = '+ ';
            } else if (part.removed) {
              bgColor = '#ffeef0';
              color = '#cb2431';
              prefix = '- ';
            }

            return (
              <Box
                key={index}
                sx={{
                  backgroundColor: bgColor,
                  color: color,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  lineHeight: 1.6,
                  px: 1,
                  py: 0.5
                }}
              >
                {part.value.split('\n').map((line, lineIndex) => (
                  <div key={lineIndex}>
                    {line && (
                      <>
                        <span style={{ opacity: 0.5, marginRight: '8px' }}>{prefix}</span>
                        {line}
                      </>
                    )}
                    {!line && lineIndex < part.value.split('\n').length - 1 && '\n'}
                  </div>
                ))}
              </Box>
            );
          })}
        </Box>

        <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
          <Typography variant="body2" color="text.secondary">
            <span style={{ color: '#cb2431', fontWeight: 'bold' }}>Red</span>: Lines in Run #{run1.run_id} only
          </Typography>
          <Typography variant="body2" color="text.secondary">
            <span style={{ color: '#22863a', fontWeight: 'bold' }}>Green</span>: Lines in Run #{run2.run_id} only
          </Typography>
        </Box>
      </Box>
    </Paper>
  );
}

export default DiffView;

