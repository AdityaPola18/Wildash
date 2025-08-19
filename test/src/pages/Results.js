import React, { useState, useEffect } from 'react';
import { dataAPI } from '../api/data';
import { Alert } from '../components';
import { Overview } from './results/Overview';
import { Network } from './results/Network';
import { Temporal } from './results/Temporal';
import { Spatial } from './results/Spatial';

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'network', label: 'Network', icon: '🗺️' },
  { id: 'temporal', label: 'Temporal', icon: '⏰' },
  { id: 'spatial', label: 'Spatial', icon: '📡' },
];

export const Results = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    core: [],
    geo: [],
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError('');

    const [coreResponse, geoResponse] = await Promise.all([
      dataAPI.getCore({ limit: 1000 }),
      dataAPI.getGeo({ limit: 100 }),
    ]);

    setData({
      core: coreResponse.data,
      geo: geoResponse.data,
    });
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
          <p className="mt-4 text-gray-600">Loading analysis data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return <Alert type="error">{error}</Alert>;
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return <Overview data={data} />;
      case 'network':
        return <Network data={data} />;
      case 'temporal':
        return <Temporal data={data} />;
      case 'spatial':
        return <Spatial data={data} />;
      default:
        return <Overview data={data} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Analysis Results</h1>
        <button
          onClick={fetchData}
          className="text-primary-600 hover:text-primary-700"
          title="Refresh data"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-[500px]">
        {renderTabContent()}
      </div>
    </div>
  );
};