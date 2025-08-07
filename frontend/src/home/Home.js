// src/home/Home.js
import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Button,
  Paper,
  FormControlLabel,
  Checkbox,
  Link,
  Stack,
  Menu,
  MenuItem,
  IconButton,
  Alert,
  Snackbar,
  FormControl,
  InputLabel,
  Select
} from '@mui/material';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import axios from 'axios';
import { useAuth } from '../authentication/AuthContext';

const Home = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [fileType, setFileType] = useState('all'); // Default file type
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'info'
  });
  const [uploadResult, setUploadResult] = useState({
    success: false,
    message: '',
    data: null
  });

  const handleFileChange = (event) => {
    if (event.target.files && event.target.files[0]) {
      setFile(event.target.files[0]);

      // Auto-detect file type based on filename
      const fileName = event.target.files[0].name.toLowerCase();
      const fileExtension = fileName.split('.').pop();

      // Check file name first
      if (fileName.includes('core')) {
        setFileType('core');
      } else if (fileName.includes('geo')) {
        setFileType('geo');
      } else if (fileName.includes('wilson')) {
        setFileType('wilson');
      }
      // Then check file extension
      else if (fileExtension === 'zip') {
        setFileType('wilson');
      } else if (fileExtension === 'txt' || fileExtension === 'log') {
        // For txt and log files, we need to guess based on naming conventions
        // Let's default to the 'wilson' type if it contains keywords
        if (fileName.includes('wifi') || fileName.includes('log') || fileName.includes('wilson')) {
          setFileType('wilson');
        } else {
          setFileType('all');
        }
      } else {
        setFileType('all');
      }
    }
  };

  const handleFileTypeChange = (event) => {
    setFileType(event.target.value);
  };

  const handlePrivacyChange = (event) => {
    setPrivacyAgreed(event.target.checked);
  };

  // Reset upload result state
  const resetUploadResult = () => {
    setUploadResult({
      success: false,
      message: '',
      data: null
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    resetUploadResult();

    if (!user) {
      setSnackbar({
        open: true,
        message: 'Please log in to upload files',
        severity: 'error'
      });
      setTimeout(() => navigate('/login'), 2000);
      return;
    }

    if (!file) {
      setSnackbar({
        open: true,
        message: 'Please select a file to upload',
        severity: 'error'
      });
      return;
    }

    if (!privacyAgreed) {
      setSnackbar({
        open: true,
        message: 'Please agree to the privacy policy',
        severity: 'error'
      });
      return;
    }

    // Create FormData object
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', fileType);

    setLoading(true);
    try {
      // Get JWT token
      const tokens = JSON.parse(localStorage.getItem('tokens'));
      if (!tokens || !tokens.access) {
        throw new Error('Authentication token not found');
      }

      // Add option to handle duplicate records
      const confirmReplaceExisting = fileType === 'geo' && window.confirm(
        'This action might replace existing geographic data records if they have the same identifiers. Continue?'
      );

      if (fileType !== 'geo' || confirmReplaceExisting) {
        const response = await axios.post('http://localhost:8000/api/data/upload/', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${tokens.access}`
          },
        });

        console.log('Upload response:', response.data);

                  // Set upload success result
        setUploadResult({
          success: true,
          message: 'File uploaded successfully!',
          data: response.data
        });

        // Reset form state
        setFile(null);
        // Don't reset privacy agreement - keep the checkbox checked for user convenience
        // setPrivacyAgreed(false);
        setLoading(false);

        // No automatic navigation anymore
      } else {
        // User canceled the operation
        throw new Error('Upload canceled by user');
      }
    } catch (error) {
      console.error('Upload error:', error);

      // Handle specific error cases
      if (error.message === 'Upload canceled by user') {
        setSnackbar({
          open: true,
          message: 'Upload canceled',
          severity: 'info'
        });
        resetUploadResult();
      } else if (error.response?.data?.error?.includes('UNIQUE constraint failed')) {
        setSnackbar({
          open: true,
          message: 'Upload failed: Data contains duplicate AP IDs that already exist in the database.',
          severity: 'error'
        });
      } else {
        setSnackbar({
          open: true,
          message: error.response?.data?.error || 'Upload failed. Please try again.',
          severity: 'error'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleMenuClose();
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  return (
    <Container maxWidth="md" sx={{ py: 8 }}>
      {/* User Menu */}
      <Box sx={{ position: 'absolute', top: 16, right: 16 }}>
        {user ? (
          <>
            <IconButton onClick={handleMenuClick} size="large">
              <AccountCircleIcon />
            </IconButton>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
            >
              <MenuItem disabled>
                {user.username}
              </MenuItem>
              <MenuItem onClick={handleLogout}>Logout</MenuItem>
            </Menu>
          </>
        ) : (
          <Stack direction="row" spacing={2}>
            <Button component={RouterLink} to="/login" variant="outlined">
              Log in
            </Button>
            <Button component={RouterLink} to="/register" variant="contained">
              Sign up
            </Button>
          </Stack>
        )}
      </Box>

      <Stack spacing={4} alignItems="center" sx={{ mb: 6, mt: 4 }}>
        <Typography variant="h4" component="h1">
          Welcome to WebGIS
        </Typography>
        <Typography variant="body1">
          This web app simplifies spatial and temporal data insight generation from file upload.
        </Typography>
      </Stack>

      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h6" gutterBottom>
          Upload Your File
        </Typography>

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={3}>
            <Box>
              <input
                accept=".csv,.zip,.txt,.log"
                style={{ display: 'none' }}
                id="contained-button-file"
                type="file"
                onChange={handleFileChange}
              />
              <label htmlFor="contained-button-file">
                <Button variant="contained" component="span">
                  Choose File
                </Button>
              </label>

              <Typography variant="body2" sx={{ mt: 1 }}>
                {file ? file.name : 'No file chosen'}
              </Typography>
            </Box>

            {/* File Type Selection */}
            <FormControl fullWidth>
              <InputLabel id="file-type-label">File Type</InputLabel>
              <Select
                labelId="file-type-label"
                id="file-type-select"
                value={fileType}
                label="File Type"
                onChange={handleFileTypeChange}
              >
                <MenuItem value="all">All (Auto-detect)</MenuItem>
                <MenuItem value="core">Core Data</MenuItem>
                <MenuItem value="geo">Geo Data</MenuItem>
                <MenuItem value="wilson">Wilson WiFi Log Data</MenuItem>
              </Select>
            </FormControl>

            <Box>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={privacyAgreed}
                    onChange={handlePrivacyChange}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="body2">
                    I consent to{' '}
                    <Link
                      href="https://legal.charlotte.edu/policies/terms-use/privacy-statement"
                      target="_blank"
                      rel="noopener noreferrer"
                      underline="hover"
                    >
                      UNC Charlotte's Privacy policy
                    </Link>
                  </Typography>
                }
              />
            </Box>

            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={!file || !privacyAgreed || loading}
              fullWidth
              onClick={handleSubmit}
            >
              {loading ? 'Uploading...' : 'Upload'}
            </Button>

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

      {/* Upload Result Display Section */}
      {uploadResult.success && (
        <Paper elevation={3} sx={{ p: 4, mt: 4, bgcolor: '#f0f7ff', borderLeft: '4px solid #2196f3' }}>
          <Stack spacing={2}>
            <Typography variant="h6" color="primary">
              Upload Successful
            </Typography>

            <Typography variant="body1">
              {uploadResult.message}
            </Typography>

            {uploadResult.data && uploadResult.data.core && (
              <Typography variant="body2">
                Core data: {uploadResult.data.core.message}
              </Typography>
            )}

            {uploadResult.data && uploadResult.data.geo && (
              <Typography variant="body2">
                Geo data: {uploadResult.data.geo.message}
              </Typography>
            )}

            {uploadResult.data && uploadResult.data.wilson && (
              <Typography variant="body2">
                Wilson data: {uploadResult.data.wilson.message}
              </Typography>
            )}

            <Stack direction="row" spacing={2} sx={{ width: '100%' }}>
              <Button
                variant="contained"
                color="primary"
                onClick={() => navigate('/results')}
                fullWidth
              >
                View Results
              </Button>
              <Button
                variant="outlined"
                onClick={() => {
                  resetUploadResult();
                  setFile(null);
                }}
                fullWidth
              >
                Upload Another File
              </Button>
            </Stack>
          </Stack>
        </Paper>
      )}

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Home;