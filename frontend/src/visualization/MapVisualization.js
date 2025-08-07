// src/visualization/MapVisualization.js
import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TextField,
  Checkbox,
  FormControlLabel,
  Button,
  FormGroup,
  Stack,
  Divider
} from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import DownloadIcon from '@mui/icons-material/Download';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const MapVisualization = () => {
  const [filters, setFilters] = useState({
    aggregationMethod: 'median',
    startDate: new Date(),
    endDate: new Date(),
    weekdays: true,
    weekends: true,
    numberLocations: 'all'
  });

  // Initial map center coordinates (Charlotte, NC)
  const center = [35.2271, -80.8431];

  const handleFilterChange = (name) => (event) => {
    setFilters({
      ...filters,
      [name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
    });
  };

  const handleDateChange = (name) => (newValue) => {
    setFilters({
      ...filters,
      [name]: newValue,
    });
  };

  const handleApplyFilters = () => {
    console.log('Applying filters:', filters);
    // TODO: Implement filter application logic
  };

  return (
    <Box sx={{ display: 'flex', gap: 2, height: '600px' }}>
      {/* Map Display Area */}
      <Box sx={{ flex: 1, borderRadius: 1, overflow: 'hidden' }}>
        <MapContainer
          center={center}
          zoom={13}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={center}>
            <Popup>
              Charlotte, NC
            </Popup>
          </Marker>
        </MapContainer>
      </Box>

      {/* Control Panel */}
      <Paper sx={{ width: 300, p: 2, overflow: 'auto' }}>
        <Stack spacing={3}>
          <Typography variant="h6">
            Map Filters
          </Typography>

          <FormControl fullWidth>
            <InputLabel>Aggregation Method</InputLabel>
            <Select
              value={filters.aggregationMethod}
              label="Aggregation Method"
              onChange={handleFilterChange('aggregationMethod')}
            >
              <MenuItem value="median">Median User Count</MenuItem>
              <MenuItem value="mean">Mean User Count</MenuItem>
              <MenuItem value="total">Total User Count</MenuItem>
            </Select>
          </FormControl>

          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              label="Start Date"
              value={filters.startDate}
              onChange={handleDateChange('startDate')}
              renderInput={(params) => <TextField {...params} fullWidth />}
            />
            <DatePicker
              label="End Date"
              value={filters.endDate}
              onChange={handleDateChange('endDate')}
              renderInput={(params) => <TextField {...params} fullWidth />}
            />
          </LocalizationProvider>

          <FormGroup>
            <Typography variant="subtitle2" gutterBottom>
              Day of Week
            </Typography>
            <FormControlLabel
              control={
                <Checkbox
                  checked={filters.weekdays}
                  onChange={handleFilterChange('weekdays')}
                />
              }
              label="Weekdays"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={filters.weekends}
                  onChange={handleFilterChange('weekends')}
                />
              }
              label="Weekends"
            />
          </FormGroup>

          <FormControl fullWidth>
            <InputLabel>Number of Locations</InputLabel>
            <Select
              value={filters.numberLocations}
              label="Number of Locations"
              onChange={handleFilterChange('numberLocations')}
            >
              <MenuItem value="all">All Buildings</MenuItem>
              <MenuItem value="top10">Top 10 Busiest Buildings</MenuItem>
              <MenuItem value="top25">Top 25 Busiest Buildings</MenuItem>
              <MenuItem value="top50">Top 50 Busiest Buildings</MenuItem>
            </Select>
          </FormControl>

          <Button
            variant="contained"
            startIcon={<FilterAltIcon />}
            onClick={handleApplyFilters}
            fullWidth
          >
            Apply Filters
          </Button>

          <Divider />

          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            fullWidth
          >
            Download Data
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};

export default MapVisualization;