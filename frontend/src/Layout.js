// src/Layout.js
import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box } from '@mui/material';
import logo from './assets/logo.png';

const Layout = ({ children }) => {
  return (
    <Box sx={{ minHeight: '100vh' }}>
      {/* Fixed position logo container */}
      <Box
        sx={{
          position: 'fixed',
          top: 16,
          left: 16,
          width: '300px',
          height: 'auto',
          zIndex: 1000,
        }}
      >
        <RouterLink to="/">
          <img
            src={logo}
            alt="WebGIS Logo"
            style={{
              width: '100%',
              height: 'auto',
              cursor: 'pointer'
            }}
          />
        </RouterLink>
      </Box>

      {/* Main content with padding for logo */}
      <Box sx={{ pt: '80px' }}>
        {children}
      </Box>
    </Box>
  );
};

export default Layout;