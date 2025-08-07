import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import {
  Box,
  Typography,
  Button,
  ButtonGroup,
  Paper,
  Grid,
  Card,
  CardContent
} from '@mui/material';

const WifiFlowVisualization = ({ data }) => {
  const [viewMode, setViewMode] = useState('apComparison');
  const apStats = Array.isArray(data) ? data : [];
  const loading = !data || data.length === 0;

  // Process AP statistics data
  const processedApStats = useMemo(() => {
    if (loading) return [];

    return apStats.map(ap => ({
      name: ap.name || ap.ap_id || 'Unknown AP',
      total: ap.total || ap.value || 0,
      connections: ap.connections || 0,
      disconnections: ap.disconnections || 0
    }));
  }, [apStats, loading]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <Typography>Loading visualization data...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%' }}>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          WiFi Device Flow Visualization
        </Typography>

        <Box sx={{ mb: 3 }}>
          <ButtonGroup variant="contained">
            <Button
              variant={viewMode === 'apComparison' ? 'contained' : 'outlined'}
              onClick={() => setViewMode('apComparison')}
            >
              AP Comparison
            </Button>
          </ButtonGroup>
        </Box>

        <Box sx={{ height: 400 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={processedApStats}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                interval={0}
                height={60}
              />
              <YAxis />
              <Tooltip
                formatter={(value, name) => [
                  value,
                  name === 'connections' ? 'Connections' :
                  name === 'disconnections' ? 'Disconnections' :
                  'Total Events'
                ]}
              />
              <Legend />
              <Bar dataKey="connections" fill="#4caf50" name="Connections" />
              <Bar dataKey="disconnections" fill="#f44336" name="Disconnections" />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          AP Activity Summary
        </Typography>
        <Grid container spacing={2}>
          {processedApStats.map((ap, index) => (
            <Grid item xs={12} md={6} lg={4} key={index}>
              <Card>
                <CardContent>
                  <Typography variant="h6" component="h4" gutterBottom>
                    {ap.name}
                  </Typography>
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2">
                      Total Events: {ap.total}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'success.main' }}>
                      Connections: {ap.connections}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'error.main' }}>
                      Disconnections: {ap.disconnections}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>
    </Box>
  );
};

export default WifiFlowVisualization;