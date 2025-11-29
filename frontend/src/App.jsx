import { useState } from 'react';
import { Container, Typography, Box } from '@mui/material';
import InputSection from './components/InputSection';
import MetricsSection from './components/MetricsSection';
import OutputsTable from './components/OutputsTable';
import DiffView from './components/DiffView';

function App() {
  const [jsonData, setJsonData] = useState('{\n  "example": "data"\n}');
  const [numRuns, setNumRuns] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState(null);
  const [orderedRuns, setOrderedRuns] = useState([]);
  const [expandedRows, setExpandedRows] = useState({});
  const [selectedRuns, setSelectedRuns] = useState([]);
  const [showDiff, setShowDiff] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    setShowDiff(false);
    setSelectedRuns([]);
    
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

  const handleCompare = () => {
    if (selectedRuns.length === 2) {
      setShowDiff(true);
    }
  };

  const getRunById = (runId) => {
    return orderedRuns.find(run => run.run_id === runId);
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
          GreenSwapp Prompt Forge
        </Typography>
        
        {/* Input Section */}
        <InputSection
          jsonData={jsonData}
          setJsonData={setJsonData}
          numRuns={numRuns}
          setNumRuns={setNumRuns}
          loading={loading}
          error={error}
          onSubmit={handleSubmit}
        />

        {/* Results Section */}
        {results && (
          <>
            {/* Metrics Section */}
            <MetricsSection metadata={results.metadata} />

            {/* Diff View */}
            {showDiff && selectedRuns.length === 2 && (
              <DiffView
                run1={getRunById(selectedRuns[0])}
                run2={getRunById(selectedRuns[1])}
                onClose={() => setShowDiff(false)}
              />
            )}

            {/* Outputs Table */}
            <OutputsTable
              orderedRuns={orderedRuns}
              setOrderedRuns={setOrderedRuns}
              expandedRows={expandedRows}
              toggleRow={toggleRow}
              selectedRuns={selectedRuns}
              setSelectedRuns={setSelectedRuns}
              onCompare={handleCompare}
            />
          </>
        )}
      </Container>
    </Box>
  );
}

export default App;
