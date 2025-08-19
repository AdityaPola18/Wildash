// frontend/src/pages/Upload.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Input, Button, Select, Alert } from '../components';

// --- THE DEFINITIVE, CORRECT IMPORT ---
// We import the 'dataAPI' object from the central '/api/index.js' file.
// This matches the original design of your project.
import { dataAPI } from '../api';

const Upload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [type, setType] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file to upload.');
      return;
    }
    try {
      setLoading(true);
      setError('');

      // --- THE DEFINITIVE, CORRECT FUNCTION CALL ---
      // We must call the 'uploadData' function as a method of the 'dataAPI' object.
      // This is the solution that respects your project's original code structure.
      const res = await dataAPI.uploadData(file, type);

      const sessionId = res.data.session.id;
      navigate(`/results?session_id=${sessionId}`);

    } catch (err) {
      // Enhanced error logging to help debug any subsequent runtime issues.
      console.error("An error occurred during upload:", err);
      setError(err.response?.data?.error || 'An unexpected error occurred. Check the console for details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center h-full">
      <Card className="w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6">Upload Data</h2>
        {error && <Alert message={error} type="error" className="mb-4" />}
        <div className="space-y-4">
          <Input type="file" onChange={handleFileChange} />
          <Select
            value={type}
            onChange={(e) => setType(e.target.value)}
            options={[
              { value: 'all', label: 'All' },
              { value: 'core', label: 'Core' },
              { value: 'geo-special', label: 'Geo Special' },
            ]}
          />
          <Button onClick={handleUpload} disabled={loading || !file} className="w-full">
            {loading ? 'Uploading...' : 'Upload'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default Upload;