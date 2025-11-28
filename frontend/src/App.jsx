import { useState } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert,
  Stack,
  InputAdornment,
  IconButton,
  Collapse
} from '@mui/material';
import { PlayArrow, Assessment, DataObject, Repeat, ExpandMore, DragIndicator } from '@mui/icons-material';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Sortable Row Component
function SortableRow({ run, isExpanded, onToggle }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: run.run_id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    backgroundColor: isDragging ? '#e3f2fd' : 'inherit',
  };

  return (
    <TableRow 
      ref={setNodeRef}
      style={style}
      sx={{ 
        '&:hover': { bgcolor: '#f9f9f9' },
        '&:nth-of-type(odd)': { bgcolor: '#fafafa' }
      }}
    >
      <TableCell sx={{ padding: '8px', width: 50 }}>
        <IconButton 
          size="small" 
          {...attributes} 
          {...listeners}
          sx={{ cursor: 'grab', '&:active': { cursor: 'grabbing' }, padding: '4px' }}
        >
          <DragIndicator fontSize="small" />
        </IconButton>
      </TableCell>
      <TableCell sx={{ padding: '8px', width: 50 }}>
        <IconButton 
          size="small" 
          onClick={onToggle}
          sx={{ 
            transition: 'transform 0.2s',
            transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)',
            padding: '4px'
          }}
        >
          <ExpandMore fontSize="small" />
        </IconButton>
      </TableCell>
      <TableCell sx={{ width: 70 }}>
        <Chip 
          label={run.run_id} 
          color="primary" 
          size="small"
          sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}
        />
      </TableCell>
      <TableCell>
        <Collapse in={isExpanded} timeout="auto">
          <Box
            sx={{
              fontFamily: 'monospace',
              fontSize: '0.85rem',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              bgcolor: '#ffffff',
              p: 2,
              borderRadius: 1,
              border: '1px solid #e0e0e0',
              maxHeight: 300,
              overflow: 'auto',
              lineHeight: 1.6
            }}
          >
            {run.output}
          </Box>
        </Collapse>
        {!isExpanded && (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            Click to expand...
          </Typography>
        )}
      </TableCell>
      <TableCell sx={{ width: 100 }}>
        <Chip 
          label={`${run.execution_time_ms}ms`} 
          variant="outlined"
          size="small"
          sx={{ fontSize: '0.7rem' }}
        />
      </TableCell>
    </TableRow>
  );
}

function App() {
  const [jsonData, setJsonData] = useState('{\n  "example": "data"\n}');
  const [numRuns, setNumRuns] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState(null);
  const [orderedRuns, setOrderedRuns] = useState([]);
  const [expandedRows, setExpandedRows] = useState({});

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    
    try {
      const parsedData = JSON.parse(jsonData);
      
      // Validate numRuns
      const runs = numRuns === '' || numRuns < 1 ? 3 : numRuns;
      if (numRuns === '' || numRuns < 1) {
        setNumRuns(3);
      }
      
      const response = await fetch('http://localhost:8000/api/run/default', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: parsedData,
          num_runs: runs
        })
      });

      if (!response.ok) {
        throw new Error(`Error: ${response.statusText}`);
      }

      const data = await response.json();
      setResults(data);
      setOrderedRuns(data.runs);
      
      // Initialize all rows as expanded
      const initialExpanded = {};
      data.runs.forEach(run => {
        initialExpanded[run.run_id] = true;
      });
      setExpandedRows(initialExpanded);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleRow = (runId) => {
    setExpandedRows(prev => ({
      ...prev,
      [runId]: !prev[runId]
    }));
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setOrderedRuns((items) => {
        const oldIndex = items.findIndex(item => item.run_id === active.id);
        const newIndex = items.findIndex(item => item.run_id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', py: 4 }}>
      <Container maxWidth="xl">
        <Typography 
          variant="h3" 
          align="center" 
          fontWeight="bold" 
          sx={{ mb: 4, color: 'white', textShadow: '2px 2px 4px rgba(0,0,0,0.3)' }}
        >
          🌿 GreenSwapp AI Runner
        </Typography>
        
        {/* Input Section - Redesigned */}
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
                onClick={handleSubmit}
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

        {/* Results Section - Table Format for Easy Comparison */}
        {results && (
          <>
            {/* Summary Metrics */}
            <Paper elevation={4} sx={{ p: 3, mb: 3, borderRadius: 3, bgcolor: '#f8f9fa' }}>
              <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
                <Assessment color="primary" />
                <Typography variant="h6" fontWeight="600">
                  Execution Summary
                </Typography>
              </Stack>
              
              <Stack direction="row" spacing={2} flexWrap="wrap">
                <Chip 
                  label={`Total: ${results.metadata.total_runs}`} 
                  color="primary" 
                  size="medium"
                  sx={{ fontWeight: 'bold' }}
                />
                <Chip 
                  label={`Unique: ${results.metadata.unique_outputs}`} 
                  color="secondary" 
                  size="medium"
                  sx={{ fontWeight: 'bold' }}
                />
                <Chip 
                  label={`Consistency: ${(results.metadata.consistency_score * 100).toFixed(1)}%`} 
                  color={results.metadata.consistency_score > 0.8 ? 'success' : 'warning'} 
                  size="medium"
                  sx={{ fontWeight: 'bold' }}
                />
                <Chip 
                  label={`Avg Time: ${results.metadata.avg_execution_time_ms}ms`}
                  size="medium"
                  sx={{ fontWeight: 'bold' }}
                />
              </Stack>
            </Paper>

            {/* Comparison Table - Collapsible & Draggable Rows */}
            <Paper elevation={6} sx={{ borderRadius: 3, overflow: 'hidden' }}>
              <Box sx={{ bgcolor: 'primary.main', p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" fontWeight="600" sx={{ color: 'white' }}>
                  Response Comparison Table
                </Typography>
                <Chip 
                  label="Drag to reorder" 
                  size="small" 
                  sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }}
                  icon={<DragIndicator sx={{ color: 'white !important' }} />}
                />
              </Box>

              <TableContainer sx={{ maxHeight: 'calc(100vh - 250px)' }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell 
                        sx={{ 
                          bgcolor: '#f5f5f5', 
                          fontWeight: 'bold',
                          width: 50,
                          fontSize: '0.95rem',
                          padding: '8px'
                        }}
                      >
                      </TableCell>
                      <TableCell 
                        sx={{ 
                          bgcolor: '#f5f5f5', 
                          fontWeight: 'bold',
                          width: 50,
                          fontSize: '0.95rem',
                          padding: '8px'
                        }}
                      >
                      </TableCell>
                      <TableCell 
                        sx={{ 
                          bgcolor: '#f5f5f5', 
                          fontWeight: 'bold',
                          width: 70,
                          fontSize: '0.95rem'
                        }}
                      >
                        Run #
                      </TableCell>
                      <TableCell 
                        sx={{ 
                          bgcolor: '#f5f5f5', 
                          fontWeight: 'bold',
                          fontSize: '0.95rem'
                        }}
                      >
                        Output
                      </TableCell>
                      <TableCell 
                        sx={{ 
                          bgcolor: '#f5f5f5', 
                          fontWeight: 'bold',
                          width: 100,
                          fontSize: '0.95rem'
                        }}
                      >
                        Time
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <DndContext 
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext 
                      items={orderedRuns.map(run => run.run_id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <TableBody>
                        {orderedRuns.map((run) => (
                          <SortableRow
                            key={run.run_id}
                            run={run}
                            isExpanded={expandedRows[run.run_id]}
                            onToggle={() => toggleRow(run.run_id)}
                          />
                        ))}
                      </TableBody>
                    </SortableContext>
                  </DndContext>
                </Table>
              </TableContainer>
            </Paper>
    </>
        )}
      </Container>
    </Box>
  );
}

export default App;
