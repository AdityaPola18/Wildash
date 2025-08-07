// src/authentication/Register.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  Link,
  MenuItem,
  FormControlLabel,
  Checkbox,
  FormHelperText,
  CircularProgress
} from '@mui/material';
import { useAuth } from './AuthContext';

const organizationTypes = [
  { value: "government", label: "Government" },
  { value: "academia", label: "Academia" },
  { value: "company", label: "Company" }
];

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    orgType: 'academia',  // Default value
    orgName: 'UNC Charlotte',  // Default value
    privacyAgreement: false
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [privacyError, setPrivacyError] = useState('');

  const handleChange = (e) => {
    const { name, value, checked } = e.target;
    setFormData(prevState => ({
      ...prevState,
      [name]: name === 'privacyAgreement' ? checked : value
    }));

    if (name === 'privacyAgreement' && checked) {
      setPrivacyError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPrivacyError('');

    if (!formData.privacyAgreement) {
      setPrivacyError('You must accept the privacy policy to register');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);

    try {
      await register(formData);
      // Registration successful, navigate to home page
      navigate('/');
    } catch (err) {
      // Handle error response
      if (err.response && err.response.data) {
        // Build error message
        let errorMessage = '';
        const errorData = err.response.data;

        if (typeof errorData === 'string') {
          errorMessage = errorData;
        } else if (typeof errorData === 'object') {
          errorMessage = Object.entries(errorData)
            .map(([field, messages]) => {
              if (Array.isArray(messages)) {
                return `${field}: ${messages.join(', ')}`;
              }
              return `${field}: ${messages}`;
            })
            .join('\n');
        }

        setError(errorMessage || 'Registration failed. Please try again.');
      } else {
        setError('An unexpected error occurred during registration.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePrivacyClick = (e) => {
    e.preventDefault();
    window.open('https://legal.charlotte.edu/policies/terms-use/privacy-statement', '_blank', 'noopener,noreferrer');
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography component="h1" variant="h5">
          Sign up
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mt: 2, width: '100%' }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1 }}>
          <TextField
            margin="normal"
            required
            fullWidth
            name="username"
            label="Username"
            type="text"
            id="username"
            autoComplete="username"
            value={formData.username}
            onChange={handleChange}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="email"
            label="Email Address"
            type="email"
            id="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="password"
            label="Password"
            type="password"
            id="password"
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChange}
            helperText="Password must be at least 8 characters long"
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="firstName"
            label="First Name"
            type="text"
            id="firstName"
            value={formData.firstName}
            onChange={handleChange}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="lastName"
            label="Last Name"
            type="text"
            id="lastName"
            value={formData.lastName}
            onChange={handleChange}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            select
            name="orgType"
            label="Organization Type"
            value={formData.orgType}
            onChange={handleChange}
          >
            {organizationTypes.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            margin="normal"
            required
            fullWidth
            name="orgName"
            label="Organization Name"
            type="text"
            id="orgName"
            value={formData.orgName}
            onChange={handleChange}
          />

          <Box sx={{ mt: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  name="privacyAgreement"
                  checked={formData.privacyAgreement}
                  onChange={handleChange}
                  color="primary"
                />
              }
              label={
                <Typography variant="body2">
                  I consent to{' '}
                  <Link
                    href="#"
                    onClick={handlePrivacyClick}
                  >
                    UNC Charlotte's Privacy policy
                  </Link>
                </Typography>
              }
            />
            {privacyError && (
              <FormHelperText error>{privacyError}</FormHelperText>
            )}
          </Box>

          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            disabled={loading}
          >
            {loading ? 'Signing up...' : 'Sign Up'}
          </Button>
          <Box sx={{ textAlign: 'center' }}>
            <Link href="/login" variant="body2">
              {"Already have an account? Sign in"}
            </Link>
          </Box>
        </Box>
      </Box>
    </Container>
  );
};

export default Register;