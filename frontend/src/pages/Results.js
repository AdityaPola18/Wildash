// frontend/src/pages/Results.js
import React, { useState, useEffect } from 'react';
import { Routes, Route, NavLink, useSearchParams, Navigate } from 'react-router-dom';
import { FilterPanel } from '../components';
import { getAvailableAPs, getSessionOverview } from '../api/visualization';
import Temporal from './results/Temporal';
import Spatial from './results/Spatial';
import Flow from './results/Flow';
import Overview from './results/Overview';

// Helper function to format datetime for datetime-local input
const formatDateTimeLocal = (dateTimeString) => {
  if (!dateTimeString) return '';

  // Parse the datetime string and create a Date object
  const date = new Date(dateTimeString);

  // Check if the date is valid
  if (isNaN(date.getTime())) return '';

  // Format to YYYY-MM-DDTHH:MM (required format for datetime-local)
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const Results = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  // Global filter state
  const [filters, setFilters] = useState({
    timeRange: { start: '', end: '' },
    dayType: 'all',
    selectedAPs: new Set()
  });

  const [availableAPs, setAvailableAPs] = useState([]);
  const [filtersApplied, setFiltersApplied] = useState(false);

  // Fetch available APs and set initial time range on mount
  useEffect(() => {
    if (sessionId) {
      const fetchInitialData = async () => {
        try {
          // Fetch available APs
          const apsRes = await getAvailableAPs(sessionId);
          const aps = apsRes.data.aps || [];
          setAvailableAPs(aps);

          // Fetch overview to get time range
          const overviewRes = await getSessionOverview(sessionId);
          const timeRange = overviewRes.data.timeRange;

          // Set initial filters
          setFilters(prev => ({
            ...prev,
            selectedAPs: new Set(aps),
            timeRange: timeRange ? {
              start: timeRange.startTime ? formatDateTimeLocal(timeRange.startTime) : '',
              end: timeRange.endTime ? formatDateTimeLocal(timeRange.endTime) : ''
            } : { start: '', end: '' }
          }));
        } catch (err) {
          console.error('Error fetching initial data:', err);
          // Fallback: select all APs if available
          setFilters(prev => ({ ...prev, selectedAPs: new Set(availableAPs) }));
        }
      };
      fetchInitialData();
    }
  }, [sessionId]);

  const handleApplyFilters = () => {
    setFiltersApplied(prev => !prev); // Trigger re-fetch in child components
  };

  const handleResetFilters = () => {
    setFilters({
      timeRange: { start: '', end: '' },
      dayType: 'all',
      selectedAPs: new Set(availableAPs)
    });
    setFiltersApplied(prev => !prev);
  };

  const tabs = [
    { name: 'Overview', path: 'overview' },
    { name: 'Flow', path: 'flow' },
    { name: 'Temporal', path: 'temporal' },
    { name: 'Spatial', path: 'spatial' },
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
      {/* Navigation Tabs */}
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

      {/* Filter Panel */}
      <div className="mt-6">
        <FilterPanel
          filters={filters}
          onFiltersChange={setFilters}
          availableAPs={availableAPs}
          onApplyFilters={handleApplyFilters}
          onResetFilters={handleResetFilters}
        />
      </div>

      {/* Content */}
      <div>
        <Routes>
          <Route index element={<Navigate to={`overview?session_id=${sessionId}`} />} />
          <Route path="overview" element={
            <Overview
              sessionId={sessionId}
              filters={filters}
              filtersApplied={filtersApplied}
            />
          } />
          <Route path="flow" element={
            <Flow
              sessionId={sessionId}
              filters={filters}
              filtersApplied={filtersApplied}
            />
          } />
          <Route path="temporal" element={
            <Temporal
              sessionId={sessionId}
              filters={filters}
              filtersApplied={filtersApplied}
            />
          } />
          <Route path="spatial" element={
            <Spatial
              sessionId={sessionId}
              filters={filters}
              filtersApplied={filtersApplied}
            />
          } />
        </Routes>
      </div>
    </div>
  );
};

export default Results;