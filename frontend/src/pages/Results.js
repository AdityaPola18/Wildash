// frontend/src/pages/Results.js
import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, NavLink, useSearchParams, Navigate } from 'react-router-dom';
import { FilterPanel } from '../components';
import { getAvailableAPs, getSessionOverview, getTopAPs } from '../api/visualization';
import Temporal from './results/Temporal';
import Spatial from './results/Spatial';
import Flow from './results/Flow';
import Overview from './results/Overview';

// Helper function to format datetime for datetime-local input
const formatDateTimeLocal = (dateTimeString) => {
  if (!dateTimeString) return '';

  // Handle different date formats
  let date;
  if (dateTimeString.includes('T')) {
    date = new Date(dateTimeString);
  } else {
    date = new Date(dateTimeString.replace(' ', 'T'));
  }

  if (isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
};

const Results = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const [filters, setFilters] = useState({
    timeRange: { start: '', end: '' },
    dayType: 'all',
    selectedAPs: new Set(),
    timezone: 'EST' // Default timezone
  });

  const [availableAPs, setAvailableAPs] = useState([]);
  const [apStats, setApStats] = useState({});
  const [filtersApplied, setFiltersApplied] = useState(false);
  const [originalTimeRange, setOriginalTimeRange] = useState({ start: '', end: '' });

  // Fetch available APs and stats
  useEffect(() => {
    if (sessionId) {
      const fetchInitialData = async () => {
        try {
          // Fetch available APs
          const apsRes = await getAvailableAPs(sessionId);
          const aps = apsRes.data.aps || [];
          setAvailableAPs(aps);

          // Fetch AP stats for volume sorting
          try {
            const statsRes = await getTopAPs(sessionId, {});
            const statsMap = {};
            if (statsRes.data && Array.isArray(statsRes.data)) {
              statsRes.data.forEach(ap => {
                statsMap[ap.ap_name] = {
                  activityCount: ap.activity_count,
                  rank: ap.rank
                };
              });
            }
            setApStats(statsMap);
          } catch (statsErr) {
            console.error('Error fetching AP stats:', statsErr);
          }

          // Fetch overview to get time range
          const overviewRes = await getSessionOverview(sessionId);
          const timeRange = overviewRes.data.timeRange;

          // Set initial filters with proper time format
          const initialTimeRange = timeRange ? {
            start: formatDateTimeLocal(timeRange.startTime || `${timeRange.startDate} 00:00:00`),
            end: formatDateTimeLocal(timeRange.endTime || `${timeRange.endDate} 23:59:59`)
          } : { start: '', end: '' };

          // Store original time range for reset functionality
          setOriginalTimeRange(initialTimeRange);

          setFilters({
            timeRange: initialTimeRange,
            dayType: 'all',
            selectedAPs: new Set(aps),
            timezone: 'EST' // Default to EST as mentioned by user
          });
        } catch (err) {
          console.error('Error fetching initial data:', err);
        }
      };
      fetchInitialData();
    }
  }, [sessionId]);

  const handleApplyFilters = useCallback(() => {
    setFiltersApplied(prev => !prev);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      timeRange: originalTimeRange,
      dayType: 'all',
      selectedAPs: new Set(availableAPs),
      timezone: 'EST' // Reset to default timezone
    });
    setFiltersApplied(prev => !prev);
  }, [availableAPs, originalTimeRange]);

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
          apStats={apStats}
          onApplyFilters={handleApplyFilters}
          onResetFilters={handleResetFilters}
          originalTimeRange={originalTimeRange}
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
              apStats={apStats}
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