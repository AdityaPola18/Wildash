// src/visualization/Results.js
import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Tab,
  Tabs,
  Typography,
  Paper,
  CircularProgress,
  Alert
} from '@mui/material';
import MapIcon from '@mui/icons-material/Map';
import TimelineIcon from '@mui/icons-material/Timeline';
import BarChartIcon from '@mui/icons-material/BarChart';
import DeviceIcon from '@mui/icons-material/Devices';
import MapVisualization from './MapVisualization';
import NetworkFlowDiagram from './NetworkFlowDiagram';
import TimePatternAnalysis from './TimePatternAnalysis';
import WifiFlowVisualization from './WifiFlowVisualization';
import axios from 'axios';
import { useAuth } from '../authentication/AuthContext';

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          <Typography component="div">{children}</Typography>
        </Box>
      )}
    </div>
  );
}

const Results = () => {
  const [value, setValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [analysisData, setAnalysisData] = useState(null);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  const handleChange = (event, newValue) => {
    setValue(newValue);
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Get JWT token
        const tokens = JSON.parse(localStorage.getItem('tokens'));
        if (!tokens || !tokens.access) {
          throw new Error('Authentication token not found');
        }

        const headers = {
          'Authorization': `Bearer ${tokens.access}`
        };

        // Fetch core and geo data
        const [coreResponse, geoResponse] = await Promise.all([
          axios.get('http://localhost:8000/api/data/core/?limit=1000', { headers }),
          axios.get('http://localhost:8000/api/data/geo/?limit=100', { headers })
        ]);

        // Process data for visualization
        const coreData = coreResponse.data;
        const geoData = geoResponse.data;

        // Create mock visualization data structure
        const processedData = {
          mapData: geoData,
          flowData: {
            nodes: [...new Set(coreData.map(item => item.ap_id))].map(ap => ({ id: ap })),
            links: []
          },
          timeData: processTimeData(coreData),
          apData: processApData(coreData),
          coreData: coreData // Add raw core data for NetworkFlowDiagram
        };

        setAnalysisData(processedData);
      } catch (error) {
        console.error('Error fetching data:', error);
        setError(
          error.response?.data?.message ||
          'Failed to load visualization data. Please try again later.'
        );
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user]);

  // Helper function to process time data
  const processTimeData = (coreData) => {
    const hourlyData = {};

    coreData.forEach(record => {
      const date = new Date(record.timestamp);
      const hour = date.getHours();

      if (!hourlyData[hour]) {
        hourlyData[hour] = { hour, connections: 0, disconnections: 0 };
      }

      if (record.action_type === 'connection' || record.action_type === 'connect') {
        hourlyData[hour].connections++;
      } else {
        hourlyData[hour].disconnections++;
      }
    });

    return Object.values(hourlyData).sort((a, b) => a.hour - b.hour);
  };

  // Helper function to process AP data
  const processApData = (coreData) => {
    const apData = {};

    coreData.forEach(record => {
      if (!apData[record.ap_id]) {
        apData[record.ap_id] = {
          name: record.ap_id,
          connections: 0,
          disconnections: 0,
          total: 0
        };
      }

      if (record.action_type === 'connection' || record.action_type === 'connect') {
        apData[record.ap_id].connections++;
      } else {
        apData[record.ap_id].disconnections++;
      }
      apData[record.ap_id].total++;
    });

    return Object.values(apData);
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4 }}>
      <Typography variant="h4" gutterBottom>
        Analysis Results
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs
          value={value}
          onChange={handleChange}
          variant="fullWidth"
          aria-label="analysis results tabs"
        >
          <Tab icon={<MapIcon />} label="Map Visualization" />
          <Tab icon={<DeviceIcon />} label="Network Flow" />
          <Tab icon={<TimelineIcon />} label="Time Analysis" />
          <Tab icon={<BarChartIcon />} label="AP Statistics" />
        </Tabs>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Paper sx={{ p: 3, my: 2, bgcolor: '#ffebee' }}>
          <Alert severity="error">{error}</Alert>
        </Paper>
      ) : !analysisData ? (
        <Paper sx={{ p: 3, my: 2 }}>
          <Typography>
            No data found. Please upload WiFi data files to see visualizations.
          </Typography>
        </Paper>
      ) : (
        <>
          <TabPanel value={value} index={0}>
            <Box sx={{ bgcolor: 'background.paper', borderRadius: 1 }}>
              <MapVisualization data={analysisData.mapData} />
            </Box>
          </TabPanel>

          <TabPanel value={value} index={1}>
            <Box sx={{ height: '600px', bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
              <NetworkFlowDiagram data={analysisData.flowData} rawData={analysisData.coreData} />
            </Box>
          </TabPanel>

          <TabPanel value={value} index={2}>
            <Box sx={{ height: '600px', bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
              <TimePatternAnalysis data={analysisData.timeData} />
            </Box>
          </TabPanel>

          <TabPanel value={value} index={3}>
            <Box sx={{ height: '600px', bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
              <WifiFlowVisualization data={analysisData.apData} />
            </Box>
          </TabPanel>
        </>
      )}
    </Container>
  );
};

export default Results;