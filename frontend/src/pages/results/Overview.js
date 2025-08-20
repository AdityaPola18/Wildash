// frontend/src/pages/results/Overview.js
import React, { useEffect, useState } from 'react';
import { Card, Alert } from '../../components';
import { getSessionOverview } from '../../api/visualization';

const Overview = ({ sessionId, filters, filtersApplied }) => {
  const [overviewData, setOverviewData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) {
      setError('No session ID provided');
      setLoading(false);
      return;
    }

    const fetchOverview = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await getSessionOverview(sessionId, filters);
        setOverviewData(res.data);
      } catch (err) {
        console.error('Error fetching overview:', err);
        setError('Failed to load overview data');
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, [sessionId, filtersApplied]); // Re-fetch when filters are applied

  if (loading) return <div className="text-center p-4">Loading overview data...</div>;
  if (error) return <Alert message={error} type="error" />;
  if (!overviewData) return <Alert message="No data available" type="warning" />;

  const renderStatCard = (title, value, icon, color = 'blue') => (
    <Card>
      <div className="flex items-center">
        <div className={`bg-${color}-500 p-3 rounded-lg text-white`}>
          {icon}
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </Card>
  );

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Data Overview</h2>

      {/* Main Statistics */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {renderStatCard(
          'Total Records',
          overviewData.totalRecords.toLocaleString(),
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>,
          'blue'
        )}

        {renderStatCard(
          'Unique Users',
          overviewData.uniqueUsers.toLocaleString(),
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
          </svg>,
          'green'
        )}

        {renderStatCard(
          'Unique Buildings',
          overviewData.uniqueBuildings.toLocaleString(),
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>,
          'purple'
        )}
      </div>

      {/* Time Range Information */}
      {overviewData.timeRange && (
        <Card>
          <h3 className="text-lg font-semibold mb-4">Time Range</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-gray-600">Start Date</div>
              <div className="text-lg font-medium">{overviewData.timeRange.startDate}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">End Date</div>
              <div className="text-lg font-medium">{overviewData.timeRange.endDate}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Total Days</div>
              <div className="text-lg font-medium">{overviewData.timeRange.totalDays} days</div>
            </div>
          </div>
        </Card>
      )}

      {/* Geographic Information */}
      {overviewData.geoInfo && (
        <Card>
          <h3 className="text-lg font-semibold mb-4">Geographic Coverage</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-600">Center Location</div>
              <div className="text-lg font-medium">
                {overviewData.geoInfo.centerLat}, {overviewData.geoInfo.centerLng}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Total Locations</div>
              <div className="text-lg font-medium">{overviewData.geoInfo.totalLocations}</div>
            </div>
          </div>
        </Card>
      )}

      {/* File Information */}
      <Card>
        <h3 className="text-lg font-semibold mb-4">File Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-600">Processed Records</div>
            <div className="text-lg font-medium">{overviewData.fileInfo.processedRecords.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">File Size</div>
            <div className="text-lg font-medium">{overviewData.fileInfo.estimatedFileSize}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Upload Time</div>
            <div className="text-lg font-medium">{overviewData.fileInfo.createdAt}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">File Count</div>
            <div className="text-lg font-medium">{overviewData.fileInfo.fileCount} files</div>
          </div>
        </div>

        {overviewData.fileInfo.fileNames.length > 0 && (
          <div className="mt-4">
            <div className="text-sm text-gray-600 mb-2">Files:</div>
            <div className="text-sm text-gray-800">
              {overviewData.fileInfo.fileNames.join(', ')}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Overview;