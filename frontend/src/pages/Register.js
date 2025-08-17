import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Input, Select, Button, Alert } from '../components';

const ORG_TYPES = [
  { value: 'academia', label: 'Academia' },
  { value: 'government', label: 'Government' },
  { value: 'company', label: 'Company' },
];

export const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    orgType: 'academia',
    orgName: 'UNC Charlotte',
    privacyAgreed: false,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const newErrors = {};

    if (!formData.username) newErrors.username = 'Username is required';
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.password || formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    if (!formData.firstName) newErrors.firstName = 'First name is required';
    if (!formData.lastName) newErrors.lastName = 'Last name is required';
    if (!formData.privacyAgreed) newErrors.privacy = 'You must agree to the privacy policy';

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      await register(formData);
      navigate('/');
    } catch (err) {
      const errorData = err.response?.data;
      if (typeof errorData === 'object') {
        setErrors(errorData);
      } else {
        setErrors({ general: 'Registration failed' });
      }
    } finally {
      setLoading(false);
    }
  };

  const updateForm = (field, value) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Create your account
          </h2>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {errors.general && (
            <Alert type="error" onClose={() => setErrors({ ...errors, general: '' })}>
              {errors.general}
            </Alert>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="First Name"
                type="text"
                error={errors.firstName || errors.first_name}
                value={formData.firstName}
                onChange={(e) => updateForm('firstName', e.target.value)}
              />

              <Input
                label="Last Name"
                type="text"
                error={errors.lastName || errors.last_name}
                value={formData.lastName}
                onChange={(e) => updateForm('lastName', e.target.value)}
              />
            </div>

            <Input
              label="Username"
              type="text"
              error={errors.username}
              value={formData.username}
              onChange={(e) => updateForm('username', e.target.value)}
            />

            <Input
              label="Email"
              type="email"
              error={errors.email}
              value={formData.email}
              onChange={(e) => updateForm('email', e.target.value)}
            />

            <Input
              label="Password"
              type="password"
              error={errors.password}
              value={formData.password}
              onChange={(e) => updateForm('password', e.target.value)}
              placeholder="At least 8 characters"
            />

            <Select
              label="Organization Type"
              options={ORG_TYPES}
              error={errors.orgType || errors.organization_type}
              value={formData.orgType}
              onChange={(e) => updateForm('orgType', e.target.value)}
            />

            <Input
              label="Organization Name"
              type="text"
              error={errors.orgName || errors.organization_name}
              value={formData.orgName}
              onChange={(e) => updateForm('orgName', e.target.value)}
            />

            <div className="flex items-center">
              <input
                id="privacy"
                type="checkbox"
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                checked={formData.privacyAgreed}
                onChange={(e) => updateForm('privacyAgreed', e.target.checked)}
              />
              <label htmlFor="privacy" className="ml-2 block text-sm text-gray-900">
                I agree to the{' '}
                <a
                  href="https://legal.charlotte.edu/policies/terms-use/privacy-statement"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-600 hover:text-primary-500"
                >
                  privacy policy
                </a>
              </label>
            </div>
            {errors.privacy && (
              <p className="text-sm text-red-600">{errors.privacy}</p>
            )}
          </div>

          <Button type="submit" className="w-full" loading={loading}>
            Create Account
          </Button>

          <div className="text-center">
            <span className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
                Sign in
              </Link>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};