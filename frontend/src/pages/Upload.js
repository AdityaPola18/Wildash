import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { dataAPI } from '../api/data';
import { Button, Card, Select, Alert } from '../components';

const FILE_TYPES = [
  { value: 'all', label: 'Auto-detect' },
  { value: 'core', label: 'Core Data (WiFi logs)' },
  { value: 'geo', label: 'Geographic Data (AP locations)' },
];

export const Upload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [fileType, setFileType] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file) => {
    setFile(file);
    setError('');
    setSuccess('');

    // Auto-detect file type
    const fileName = file.name.toLowerCase();
    if (fileName.includes('core')) {
      setFileType('core');
    } else if (fileName.includes('geo')) {
      setFileType('geo');
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await dataAPI.upload(file, fileType);
      setSuccess(response.data.message || 'File uploaded successfully!');
      setTimeout(() => {
        navigate('/results');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Upload Data</h1>

      <Card>
        <div className="space-y-6">
          {/* Drag and Drop Area */}
          <div
            className={`relative border-2 border-dashed rounded-lg p-12 text-center ${
              dragActive ? 'border-primary-500 bg-primary-50' : 'border-gray-300'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              type="file"
              id="file-input"
              className="hidden"
              accept=".csv,.zip,.txt,.log"
              onChange={handleFileChange}
            />

            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 48 48"
            >
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <p className="mt-2 text-sm text-gray-600">
              <label htmlFor="file-input" className="cursor-pointer text-primary-600 hover:text-primary-500">
                Click to upload
              </label>
              {' '}or drag and drop
            </p>
            <p className="text-xs text-gray-500">CSV, ZIP, TXT, LOG files</p>

            {file && (
              <div className="mt-4 inline-flex items-center px-4 py-2 bg-gray-100 rounded-md">
                <svg className="h-5 w-5 text-gray-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm text-gray-700">{file.name}</span>
                <button
                  onClick={() => setFile(null)}
                  className="ml-2 text-gray-400 hover:text-gray-600"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            )}
          </div>

          {/* File Type Selection */}
          <Select
            label="File Type"
            options={FILE_TYPES}
            value={fileType}
            onChange={(e) => setFileType(e.target.value)}
          />

          {/* Alerts */}
          {error && <Alert type="error" onClose={() => setError('')}>{error}</Alert>}
          {success && <Alert type="success">{success}</Alert>}

          {/* Upload Button */}
          <Button
            onClick={handleUpload}
            loading={loading}
            disabled={!file}
            className="w-full"
          >
            Upload File
          </Button>
        </div>
      </Card>

      {/* Info Cards */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900">Core Data Format</h3>
          <p className="mt-1 text-sm text-gray-600">
            WiFi connection logs with columns: timestamp, ap_id, device_id, action_type
          </p>
        </Card>

        <Card className="p-4">
          <h3 className="font-semibold text-gray-900">Geographic Data Format</h3>
          <p className="mt-1 text-sm text-gray-600">
            AP location data with columns: ap_id, ap_coordinate, location_geo_type, location_feature
          </p>
        </Card>
      </div>
    </div>
  );
};