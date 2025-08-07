// src/visualization/MapVisualization.js
import React, { useState, useMemo } from 'react';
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

const MapVisualization = ({ data }) => {
  const [filters, setFilters] = useState({
    aggregationMethod: 'median',
    startDate: new Date(),
    endDate: new Date(),
    weekdays: true,
    weekends: true,
    numberLocations: 'all'
  });

  // Process geo data to extract coordinates
  const mapData = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        markers: [],
        center: [35.2271, -80.8431], // Default to Charlotte, NC
        bounds: null
      };
    }

    const markers = [];
    const coordinates = [];

    data.forEach(item => {
      if (item.ap_coordinate) {
        try {
          // Parse coordinates from "lat,lng" format
          const coordParts = item.ap_coordinate.split(',');
          if (coordParts.length === 2) {
            const lat = parseFloat(coordParts[0].trim());
            const lng = parseFloat(coordParts[1].trim());

            // Validate coordinates
            if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
              markers.push({
                id: item.ap_id,
                position: [lat, lng],
                name: item.ap_id,
                type: item.location_geo_type || 'Unknown',
                feature: item.location_feature || 'No description',
                locationId: item.location_id
              });
              coordinates.push([lat, lng]);
            }
          }
        } catch (error) {
          console.warn('Invalid coordinate format for AP:', item.ap_id, item.ap_coordinate);
        }
      }
    });

    // Calculate map center and bounds
    let center = [35.2271, -80.8431]; // Default center
    let bounds = null;

    if (coordinates.length > 0) {
      if (coordinates.length === 1) {
        center = coordinates[0];
      } else {
        // Calculate center of all points
        const avgLat = coordinates.reduce((sum, coord) => sum + coord[0], 0) / coordinates.length;
        const avgLng = coordinates.reduce((sum, coord) => sum + coord[1], 0) / coordinates.length;
        center = [avgLat, avgLng];

        // Calculate bounds
        const lats = coordinates.map(coord => coord[0]);
        const lngs = coordinates.map(coord => coord[1]);
        bounds = [
          [Math.min(...lats), Math.min(...lngs)],
          [Math.max(...lats), Math.max(...lngs)]
        ];
      }
    }

    return { markers, center, bounds };
  }, [data]);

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

  const handleDownloadData = () => {
    if (mapData.markers.length === 0) {
      alert('No data to download');
      return;
    }

    // Create CSV content
    const csvHeaders = ['AP_ID', 'Latitude', 'Longitude', 'Location_Type', 'Feature', 'Location_ID'];
    const csvRows = mapData.markers.map(marker => [
      marker.name,
      marker.position[0],
      marker.position[1],
      marker.type,
      marker.feature,
      marker.locationId || ''
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'map_data.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ display: 'flex', gap: 2, height: '600px' }}>
      {/* Map Display Area */}
      <Box sx={{ flex: 1, borderRadius: 1, overflow: 'hidden' }}>
        <MapContainer
          center={mapData.center}
          zoom={mapData.markers.length === 0 ? 13 : mapData.bounds ? undefined : 15}
          bounds={mapData.bounds}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Render markers for each AP */}
          {mapData.markers.map((marker) => (
            <Marker key={marker.id} position={marker.position}>
              <Popup>
                <div>
                  <strong>AP ID:</strong> {marker.name}<br/>
                  <strong>Type:</strong> {marker.type}<br/>
                  <strong>Feature:</strong> {marker.feature}<br/>
                  <strong>Coordinates:</strong> {marker.position[0].toFixed(6)}, {marker.position[1].toFixed(6)}
                  {marker.locationId && (
                    <>
                      <br/>
                      <strong>Location ID:</strong> {marker.locationId}
                    </>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Show default marker if no geo data */}
          {mapData.markers.length === 0 && (
            <Marker position={mapData.center}>
              <Popup>
                <div>
                  <strong>No geo data available</strong><br/>
                  Please upload geo data to see AP locations on the map.
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </Box>

      {/* Control Panel */}
      <Paper sx={{ width: 300, p: 2, overflow: 'auto' }}>
        <Stack spacing={3}>
          <Typography variant="h6">
            Map Controls
          </Typography>

          {/* Data Info */}
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Data Summary
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Access Points: {mapData.markers.length}
            </Typography>
            {mapData.markers.length > 0 && (
              <Typography variant="body2" color="text.secondary">
                Location Types: {new Set(mapData.markers.map(m => m.type)).size}
              </Typography>
            )}
          </Box>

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
            onClick={handleDownloadData}
            fullWidth
            disabled={mapData.markers.length === 0}
          >
            Download Data
          </Button>

          {/* Location Types List */}
          {mapData.markers.length > 0 && (
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Location Types
              </Typography>
              {Array.from(new Set(mapData.markers.map(m => m.type))).map(type => (
                <Typography key={type} variant="body2" color="text.secondary">
                  • {type} ({mapData.markers.filter(m => m.type === type).length})
                </Typography>
              ))}
            </Box>
          )}
        </Stack>
      </Paper>
    </Box>
  );
};

export default MapVisualization;