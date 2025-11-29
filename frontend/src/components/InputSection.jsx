import {
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Stack,
  InputAdornment,
  CircularProgress,
  Alert
} from '@mui/material';
import { PlayArrow, DataObject, Repeat } from '@mui/icons-material';

function InputSection({ jsonData, setJsonData, numRuns, setNumRuns, loading, error, onSubmit }) {
  return (
    <Paper elevation={6} sx={{ p: 4, mb: 4, borderRadius: 3 }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
        <DataObject color="primary" />
        <Typography variant="h5" fontWeight="600">
          Configuration
        </Typography>
      </Stack>

      <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
        {/* JSON Input - Left Side */}
        <Box sx={{ flex: 1 }}>
          <TextField
            label="JSON Data Input"
            multiline
            rows={8}
            fullWidth
            value={jsonData}
            onChange={(e) => setJsonData(e.target.value)}
            placeholder='{"key": "value"}'
            variant="outlined"
            sx={{
              '& .MuiOutlinedInput-root': {
                fontFamily: 'monospace',
                fontSize: '0.9rem'
              }
            }}
          />
        </Box>

        {/* Controls - Right Side */}
        <Box sx={{ width: 280, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Number of Runs"
            type="number"
            value={numRuns}
            onChange={(e) => {
              const value = e.target.value;
              if (value === '' || value === null) {
                setNumRuns('');
              } else {
                const num = parseInt(value);
                if (!isNaN(num) && num >= 1 && num <= 50) {
                  setNumRuns(num);
                } else if (!isNaN(num) && num < 1) {
                  setNumRuns(1);
                } else if (!isNaN(num) && num > 50) {
                  setNumRuns(50);
                }
              }
            }}
            onBlur={(e) => {
              if (numRuns === '' || numRuns < 1) {
                setNumRuns(3);
              }
            }}
            inputProps={{ min: 1, max: 50 }}
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Repeat />
                </InputAdornment>
              ),
            }}
          />

          <Button
            variant="contained"
            size="large"
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <PlayArrow />}
            onClick={onSubmit}
            disabled={loading}
            fullWidth
            sx={{ 
              height: 56,
              fontSize: '1.1rem',
              fontWeight: 'bold',
              background: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)',
              '&:hover': {
                background: 'linear-gradient(45deg, #556cd6 30%, #653a8e 90%)',
              }
            }}
          >
            {loading ? 'Running...' : 'Execute'}
          </Button>
        </Box>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mt: 3 }}>
          {error}
        </Alert>
      )}
    </Paper>
  );
}

export default InputSection;

