// src/home/Home.js
import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Container, Typography, Box, Button, Paper, FormControlLabel,
  Checkbox, Link, Stack, Menu, MenuItem, IconButton, Alert,
  Snackbar, FormControl, InputLabel, Select
} from '@mui/material';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import axios from 'axios';
import { useAuth } from '../authentication/AuthContext';

const FILE_TYPES = [
  { value: 'all', label: 'All (Auto-detect)' },
  { value: 'core', label: 'Core Data' },
  { value: 'geo', label: 'Geo Data' },
];

const Home = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [fileType, setFileType] = useState('all');
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'info' });

  const showNotification = (message, severity = 'info') => {
    setNotification({ open: true, message, severity });
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      // Auto-detect file type based on filename
      const fileName = selectedFile.name.toLowerCase();
      if (fileName.includes('core')) setFileType('core');
      else if (fileName.includes('geo')) setFileType('geo');
      else setFileType('all');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!user) {
      showNotification('Please log in to upload files', 'error');
      return;
    }

    if (!file) {
      showNotification('Please select a file to upload', 'error');
      return;
    }

    if (!privacyAgreed) {
      showNotification('Please agree to the privacy policy', 'error');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', fileType);

    try {
      const tokens = JSON.parse(localStorage.getItem('tokens') || '{}');
      const response = await axios.post('http://localhost:8000/api/data/upload/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${tokens.access}`
        },
      });

      showNotification('File uploaded successfully!', 'success');
      setFile(null);
      setTimeout(() => navigate('/results'), 1000);

    } catch (error) {
      const message = error.response?.data?.error || 'Upload failed. Please try again.';
      showNotification(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 8 }}>
      {/* User Menu */}
      <Box sx={{ position: 'absolute', top: 16, right: 16 }}>
        {user ? (
          <>
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="large">
              <AccountCircleIcon />
            </IconButton>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
            >
              <MenuItem disabled>{user.username}</MenuItem>
              <MenuItem onClick={logout}>Logout</MenuItem>
            </Menu>
          </>
        ) : (
          <Stack direction="row" spacing={2}>
            <Button component={RouterLink} to="/login" variant="outlined">Log in</Button>
            <Button component={RouterLink} to="/register" variant="contained">Sign up</Button>
          </Stack>
        )}
      </Box>

      {/* Main Content */}
      <Stack spacing={4} alignItems="center" sx={{ mb: 6, mt: 4 }}>
        <Typography variant="h4" component="h1">Welcome to WebGIS</Typography>
        <Typography variant="body1">
          This web app simplifies spatial and temporal data insight generation from file upload.
        </Typography>
      </Stack>

      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h6" gutterBottom>Upload Your File</Typography>

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={3}>
            {/* File Upload */}
            <Box>
              <input
                accept=".csv,.zip,.txt,.log"
                style={{ display: 'none' }}
                id="file-input"
                type="file"
                onChange={handleFileChange}
              />
              <label htmlFor="file-input">
                <Button variant="contained" component="span">Choose File</Button>
              </label>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {file ? file.name : 'No file chosen'}
              </Typography>
            </Box>

            {/* File Type Selection */}
            <FormControl fullWidth>
              <InputLabel>File Type</InputLabel>
              <Select
                value={fileType}
                label="File Type"
                onChange={(e) => setFileType(e.target.value)}
              >
                {FILE_TYPES.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Privacy Agreement */}
            <FormControlLabel
              control={
                <Checkbox
                  checked={privacyAgreed}
                  onChange={(e) => setPrivacyAgreed(e.target.checked)}
                />
              }
              label={
                <Typography variant="body2">
                  I consent to{' '}
                  <Link
                    href="https://legal.charlotte.edu/policies/terms-use/privacy-statement"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    UNC Charlotte's Privacy policy
                  </Link>
                </Typography>
              }
            />

            {/* Submit Button */}
            <Button
              type="submit"
              variant="contained"
              disabled={!file || !privacyAgreed || loading}
              fullWidth
            >
              {loading ? 'Uploading...' : 'Upload'}
            </Button>

            {/* Login Prompt */}
            {!user && (
              <Alert severity="info">
                You need to be logged in to upload files. Please{' '}
                <Link component={RouterLink} to="/login">log in</Link> or{' '}
                <Link component={RouterLink} to="/register">register</Link> first.
              </Alert>
            )}
          </Stack>
        </Box>
      </Paper>

      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={() => setNotification({ ...notification, open: false })}
      >
        <Alert severity={notification.severity} onClose={() => setNotification({ ...notification, open: false })}>
          {notification.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Home;