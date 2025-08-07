// src/visualization/Results.js
import React, { useState, useEffect } from 'react';
import {
  Box, Container, Tab, Tabs, Typography, Paper, CircularProgress, Alert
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

const TabPanel = ({ children, value, index }) => (
  <div hidden={value !== index}>
    {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
  </div>
);

const TABS = [
  { icon: <MapIcon />, label: 'Map Visualization' },
  { icon: <DeviceIcon />, label: 'Network Flow' },
  { icon: <TimelineIcon />, label: 'Time Analysis' },
  { icon: <BarChartIcon />, label: 'AP Statistics' },
];

const Results = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      setLoading(true);
      setError(null);

      try {
        const tokens = JSON.parse(localStorage.getItem('tokens') || '{}');
        const headers = { 'Authorization': `Bearer ${tokens.access}` };

        const [coreResponse, geoResponse] = await Promise.all([
          axios.get('http://localhost:8000/api/data/core/?limit=1000', { headers }),
          axios.get('http://localhost:8000/api/data/geo/?limit=100', { headers })
        ]);

        setData({
          core: coreResponse.data,
          geo: geoResponse.data,
          timeData: processTimeData(coreResponse.data),
          apData: processApData(coreResponse.data),
        });

      } catch (error) {
        setError('Failed to load visualization data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  // Process time data for visualization
  const processTimeData = (coreData) => {
    const hourlyData = {};

    coreData.forEach(record => {
      const hour = new Date(record.timestamp).getHours();
      if (!hourlyData[hour]) {
        hourlyData[hour] = { hour, connections: 0, disconnections: 0 };
      }

      if (record.action_type.includes('connect')) {
        hourlyData[hour].connections++;
      } else {
        hourlyData[hour].disconnections++;
      }
    });

    return Object.values(hourlyData).sort((a, b) => a.hour - b.hour);
  };

  // Process AP data for visualization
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

      if (record.action_type.includes('connect')) {
        apData[record.ap_id].connections++;
      } else {
        apData[record.ap_id].disconnections++;
      }
      apData[record.ap_id].total++;
    });

    return Object.values(apData);
  };

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  if (!data) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        <Paper sx={{ p: 3 }}>
          <Typography>No data found. Please upload WiFi data files to see visualizations.</Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4 }}>
      <Typography variant="h4" gutterBottom>Analysis Results</Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)} variant="fullWidth">
          {TABS.map((tab, index) => (
            <Tab key={index} icon={tab.icon} label={tab.label} />
          ))}
        </Tabs>
      </Box>

      <TabPanel value={activeTab} index={0}>
        <MapVisualization data={data.geo} />
      </TabPanel>

      <TabPanel value={activeTab} index={1}>
        <Box sx={{ height: '600px', bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
          <NetworkFlowDiagram rawData={data.core} />
        </Box>
      </TabPanel>

      <TabPanel value={activeTab} index={2}>
        <Box sx={{ height: '600px', bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
          <TimePatternAnalysis data={data.timeData} />
        </Box>
      </TabPanel>

      <TabPanel value={activeTab} index={3}>
        <Box sx={{ height: '600px', bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
          <WifiFlowVisualization data={data.apData} />
        </Box>
      </TabPanel>
    </Container>
  );
};

export default Results;