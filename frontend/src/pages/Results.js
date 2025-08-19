// src/pages/Results.js
import React, { useState, useEffect } from 'react';
import { dataAPI } from '../api/data';
import { processTimeData, processApData } from '../utils/helpers';
import { Card, Alert } from '../components';
import {
  OverviewTab,
  NetworkTab,
  TemporalTab,
  SpatialTab
} from '../components/visualizations';

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'network', label: 'Network Visualization', icon: '🗺️' },
  { id: 'temporal', label: 'Temporal Analysis', icon: '⏰' },
  { id: 'spatial', label: 'Spatial Analysis', icon: '📡' },
];

export const Results = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    core: [],
    geo: [],
    timeData: [],
    apData: [],
    stats: {}
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const [coreResponse, geoResponse] = await Promise.all([
      dataAPI.getCore({ limit: 1000 }),
      dataAPI.getGeo({ limit: 100 }),
    ]);

    const coreData = coreResponse.data;
    const geoData = geoResponse.data;
    const timeData = processTimeData(coreData);
    const apData = processApData(coreData);

    // Calculate basic stats
    const stats = {
      totalRecords: coreData.length,
      uniqueDevices: new Set(coreData.map(r => r.device_id)).size,
      uniqueAPs: new Set(coreData.map(r => r.ap_id)).size,
      geoLocations: geoData.length,
      dateRange: coreData.length > 0 ? {
        start: new Date(Math.min(...coreData.map(r => new Date(r.timestamp)))),
        end: new Date(Math.max(...coreData.map(r => new Date(r.timestamp))))
      } : null
    };

    setData({ core: coreData, geo: geoData, timeData, apData, stats });
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <svg className="animate-spin h-12 w-12 text-primary-600 mx-auto" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="mt-4 text-gray-600">Loading data...</p>
        </div>
      </div>
    );
  }

  if (data.core.length === 0) {
    return <Alert type="error">No data available. Please upload data first.</Alert>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Analysis Results</h1>
        <button onClick={fetchData} className="text-primary-600 hover:text-primary-700">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-[600px]">
        {activeTab === 'overview' && <OverviewTab data={data} />}
        {activeTab === 'network' && <NetworkTab data={data} />}
        {activeTab === 'temporal' && <TemporalTab data={data} />}
        {activeTab === 'spatial' && <SpatialTab data={data} />}
      </div>
    </div>
  );
};