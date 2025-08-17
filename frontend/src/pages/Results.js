// src/pages/Results.js
import React, { useState, useEffect } from 'react';
import { dataAPI } from '../api/data';
import { processTimeData, processApData } from '../utils/helpers';
import { Card, Alert } from '../components';
import { MapView, TimeChart, ApChart, StatsCards, NetworkFlow } from '../components/visualizations';

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'map', label: 'Map View', icon: '🗺️' },
  { id: 'network', label: 'Network Flow', icon: '🔗' },
  { id: 'time', label: 'Time Analysis', icon: '⏰' },
  { id: 'ap', label: 'AP Statistics', icon: '📡' },
];

export const Results = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    core: [],
    geo: [],
    timeData: [],
    apData: [],
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      const [coreResponse, geoResponse] = await Promise.all([
        dataAPI.getCore({ limit: 1000 }),
        dataAPI.getGeo({ limit: 100 }),
      ]);

      const coreData = coreResponse.data;
      const geoData = geoResponse.data;

      setData({
        core: coreData,
        geo: geoData,
        timeData: processTimeData(coreData),
        apData: processApData(coreData),
      });
    } catch (err) {
      setError('Failed to load data. Please try uploading data first.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <svg className="animate-spin h-12 w-12 text-primary-600 mx-auto" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="mt-4 text-gray-600">Loading visualization data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert type="error">
        {error}
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Analysis Results</h1>
        <button
          onClick={fetchData}
          className="text-primary-600 hover:text-primary-700"
        >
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
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <StatsCards data={data} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <h3 className="text-lg font-semibold mb-4">Hourly Activity</h3>
                <div className="h-64">
                  <TimeChart data={data.timeData} />
                </div>
              </Card>

              <Card>
                <h3 className="text-lg font-semibold mb-4">Top Access Points</h3>
                <div className="h-64">
                  <ApChart data={data.apData} />
                </div>
              </Card>
            </div>
          </div>
        )}

        {activeTab === 'map' && (
          <Card className="h-[600px]">
            <MapView data={data.geo} />
          </Card>
        )}

        {activeTab === 'network' && (
          <Card>
            <h3 className="text-lg font-semibold mb-4">Device Movement Network</h3>
            <div className="h-[600px]">
              <NetworkFlow data={data.core} />
            </div>
          </Card>
        )}

        {activeTab === 'time' && (
          <Card>
            <h3 className="text-lg font-semibold mb-4">Time Pattern Analysis</h3>
            <div className="h-96">
              <TimeChart data={data.timeData} />
            </div>
          </Card>
        )}

        {activeTab === 'ap' && (
          <div className="space-y-6">
            <Card>
              <h3 className="text-lg font-semibold mb-4">Access Point Statistics</h3>
              <div className="h-96">
                <ApChart data={data.apData} />
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-semibold mb-4">Detailed AP Data</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        AP ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Connections
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Disconnections
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {data.apData.slice(0, 10).map((ap, index) => (
                      <tr key={index}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {ap.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {ap.connections}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {ap.disconnections}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {ap.total}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};