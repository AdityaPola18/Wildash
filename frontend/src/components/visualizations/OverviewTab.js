// src/components/visualizations/OverviewTab.js
import React from 'react';
import { formatDate } from '../../utils/helpers';

export const OverviewTab = ({ data }) => {
  const { stats, core } = data;

  const summaryCards = [
    { title: 'Total Records', value: stats.totalRecords?.toLocaleString() || '0', color: 'bg-blue-500' },
    { title: 'Unique Devices', value: stats.uniqueDevices?.toLocaleString() || '0', color: 'bg-green-500' },
    { title: 'Access Points', value: stats.uniqueAPs?.toLocaleString() || '0', color: 'bg-purple-500' },
    { title: 'Geo Locations', value: stats.geoLocations?.toLocaleString() || '0', color: 'bg-orange-500' },
  ];

  // Action type distribution
  const actionStats = core.reduce((acc, record) => {
    const action = record.action_type || 'unknown';
    acc[action] = (acc[action] || 0) + 1;
    return acc;
  }, {});

  // File period info
  const periodInfo = stats.dateRange ? {
    start: formatDate(stats.dateRange.start),
    end: formatDate(stats.dateRange.end),
    duration: Math.ceil((stats.dateRange.end - stats.dateRange.start) / (1000 * 60 * 60 * 24))
  } : null;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card, index) => (
          <div key={index} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className={`${card.color} p-3 rounded-lg text-white w-12 h-12 flex items-center justify-center`}>
                <span className="text-xl font-bold">{card.value.charAt(0)}</span>
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">{card.title}</p>
                <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Data Period and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Period Information */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Data Period</h3>
          {periodInfo ? (
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Start Date:</span>
                <span className="font-medium">{periodInfo.start}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">End Date:</span>
                <span className="font-medium">{periodInfo.end}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Duration:</span>
                <span className="font-medium">{periodInfo.duration} days</span>
              </div>
            </div>
          ) : (
            <p className="text-gray-500">No date information available</p>
          )}
        </div>

        {/* Action Type Distribution */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Action Distribution</h3>
          <div className="space-y-2">
            {Object.entries(actionStats).map(([action, count]) => (
              <div key={action} className="flex justify-between items-center">
                <span className="text-gray-600 capitalize">{action}:</span>
                <div className="flex items-center">
                  <span className="font-medium mr-2">{count.toLocaleString()}</span>
                  <span className="text-sm text-gray-500">
                    ({((count / stats.totalRecords) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Data Quality Overview */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Data Quality Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Coverage</h4>
            <p className="text-sm text-gray-600">
              {stats.geoLocations} of {stats.uniqueAPs} APs have location data
              ({stats.uniqueAPs > 0 ? ((stats.geoLocations / stats.uniqueAPs) * 100).toFixed(1) : 0}%)
            </p>
          </div>
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Activity Level</h4>
            <p className="text-sm text-gray-600">
              Average {stats.uniqueAPs > 0 ? (stats.totalRecords / stats.uniqueAPs).toFixed(1) : 0} records per AP
            </p>
          </div>
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Device Activity</h4>
            <p className="text-sm text-gray-600">
              Average {stats.uniqueDevices > 0 ? (stats.totalRecords / stats.uniqueDevices).toFixed(1) : 0} records per device
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};