import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Typography,
  Box,
  IconButton,
  Collapse,
  Checkbox
} from '@mui/material';
import { ExpandMore, DragIndicator, CompareArrows } from '@mui/icons-material';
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
function SortableRow({ run, isExpanded, onToggle, isSelected, onSelect }) {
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
    backgroundColor: isDragging ? '#e3f2fd' : isSelected ? '#e8f5e9' : 'inherit',
  };

  return (
    <TableRow 
      ref={setNodeRef}
      style={style}
      sx={{ 
        '&:hover': { bgcolor: isSelected ? '#c8e6c9' : '#f9f9f9' },
        '&:nth-of-type(odd)': { bgcolor: isSelected ? '#e8f5e9' : '#fafafa' }
      }}
    >
      <TableCell sx={{ padding: '8px', width: 50 }}>
        <Checkbox
          size="small"
          checked={isSelected}
          onChange={() => onSelect(run.run_id)}
          sx={{ padding: '4px' }}
        />
      </TableCell>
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

function OutputsTable({ orderedRuns, setOrderedRuns, expandedRows, toggleRow, selectedRuns, setSelectedRuns, onCompare }) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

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

  const handleSelect = (runId) => {
    setSelectedRuns(prev => {
      if (prev.includes(runId)) {
        return prev.filter(id => id !== runId);
      } else if (prev.length < 2) {
        return [...prev, runId];
      } else {
        // Replace the first selected with the new one
        return [prev[1], runId];
      }
    });
  };

  return (
    <Paper elevation={6} sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <Box sx={{ bgcolor: 'primary.main', p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" fontWeight="600" sx={{ color: 'white' }}>
          Response Comparison Table
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          {selectedRuns.length === 2 && (
            <Chip 
              label="Compare Selected" 
              size="small" 
              sx={{ bgcolor: 'success.main', color: 'white', cursor: 'pointer' }}
              icon={<CompareArrows sx={{ color: 'white !important' }} />}
              onClick={onCompare}
            />
          )}
          <Chip 
            label="Drag to reorder" 
            size="small" 
            sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }}
            icon={<DragIndicator sx={{ color: 'white !important' }} />}
          />
        </Box>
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
                ✓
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
                    isSelected={selectedRuns.includes(run.run_id)}
                    onSelect={handleSelect}
                  />
                ))}
              </TableBody>
            </SortableContext>
          </DndContext>
        </Table>
      </TableContainer>
    </Paper>
  );
}

export default OutputsTable;

