// frontend/src/pages/Results.js
import React from 'react';
import { Routes, Route, NavLink, useSearchParams, Navigate } from 'react-router-dom';
import Temporal from './results/Temporal';
import Spatial from './results/Spatial';
import Network from './results/Network';
import Overview from './results/Overview';

const Results = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const tabs = [
    { name: 'Overview', path: 'overview' },
    { name: 'Temporal', path: 'temporal' },
    { name: 'Spatial', path: 'spatial' },
    { name: 'Network', path: 'network' },
  ];

  if (!sessionId) {
    return (
      <div className="text-center p-8">
        <h2 className="text-2xl font-bold text-red-600">Session ID Missing</h2>
        <p className="mt-2">No analysis session was specified. Please upload a file to start.</p>
        <NavLink to="/upload" className="text-blue-500 hover:underline mt-4 inline-block">
          Go to Upload Page
        </NavLink>
      </div>
    );
  }

  return (
    <div>
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          {tabs.map((tab) => (
            <NavLink
              key={tab.name}
              to={`${tab.path}?session_id=${sessionId}`}
              className={({ isActive }) =>
                `whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                  isActive
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`
              }
            >
              {tab.name}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="p-4">
        <Routes>
          <Route index element={<Navigate to={`overview?session_id=${sessionId}`} />} />
          <Route path="overview" element={<Overview sessionId={sessionId} />} />
          <Route path="temporal" element={<Temporal sessionId={sessionId} />} />
          <Route path="spatial" element={<Spatial sessionId={sessionId} />} />
          <Route path="network" element={<Network sessionId={sessionId} />} />
        </Routes>
      </div>
    </div>
  );
};

export default Results;