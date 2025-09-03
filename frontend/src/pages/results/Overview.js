// frontend/src/pages/results/Overview.js
import React, { useEffect, useState } from 'react';
import { Card, Alert } from '../../components';
import { getSessionOverview, getDailyCount } from '../../api/visualization';

const Overview = ({ sessionId, filters, filtersApplied, apStats }) => {
  const [overviewData, setOverviewData] = useState(null);
  const [dailyStats, setDailyStats] = useState(null);
  const [topBuildings, setTopBuildings] = useState([]);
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

        // Fetch overview data
        const overviewRes = await getSessionOverview(sessionId, filters);
        setOverviewData(overviewRes.data);

        // Fetch daily statistics
        const dailyRes = await getDailyCount(sessionId, filters);
        if (dailyRes.data && dailyRes.data.length > 0) {
          const counts = dailyRes.data.map(item => item.count);
          const sortedCounts = [...counts].sort((a, b) => a - b);

          setDailyStats({
            mean: Math.round(counts.reduce((a, b) => a + b, 0) / counts.length),
            min: Math.min(...counts),
            max: Math.max(...counts),
            p25: Math.round(sortedCounts[Math.floor(sortedCounts.length * 0.25)]),
            p50: Math.round(sortedCounts[Math.floor(sortedCounts.length * 0.5)]),
            p75: Math.round(sortedCounts[Math.floor(sortedCounts.length * 0.75)])
          });
        }

        // Get top buildings from apStats
        if (apStats && Object.keys(apStats).length > 0) {
          const sorted = Object.entries(apStats)
            .sort(([, a], [, b]) => b.activityCount - a.activityCount)
            .slice(0, 10)
            .map(([name, stats]) => ({
              name,
              count: stats.activityCount,
              rank: stats.rank
            }));
          setTopBuildings(sorted);
        }
      } catch (err) {
        console.error('Error fetching overview:', err);
        setError('Failed to load overview data');
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, [sessionId, filters, filtersApplied, apStats]);

  if (loading) return <div className="text-center p-4">Loading overview data...</div>;
  if (error) return <Alert message={error} type="error" />;
  if (!overviewData) return <Alert message="No data available" type="warning" />;

  const renderMetricCard = (title, value, subtitle, trend, color = 'blue') => (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">{title}</h3>
        {trend && (
          <div className={`text-xs px-2 py-1 rounded-full bg-${color}-50 text-${color}-600 font-medium`}>
            {trend}
          </div>
        )}
      </div>
      <div className="flex items-baseline">
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {subtitle && <p className="ml-2 text-sm text-gray-500">{subtitle}</p>}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 bg-gray-50 -m-6 p-6 min-h-screen">
      {/* Header Section */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
          <p className="text-gray-600 mt-1">Real-time insights from your WiFi data analysis</p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">Session</div>
          <div className="font-medium text-gray-900">{overviewData.fileInfo.sessionName}</div>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {renderMetricCard(
          'Total Records', 
          overviewData.totalRecords.toLocaleString(),
          'data points',
          null,
          'blue'
        )}
        {renderMetricCard(
          'Active Users', 
          overviewData.uniqueUsers.toLocaleString(),
          'unique devices',
          dailyStats ? `Avg ${Math.round(overviewData.uniqueUsers / overviewData.timeRange?.totalDays || 1)}/day` : null,
          'green'
        )}
        {renderMetricCard(
          'Buildings', 
          overviewData.uniqueBuildings.toLocaleString(),
          'locations',
          overviewData.geoInfo ? `${overviewData.geoInfo.totalLocations} APs` : null,
          'purple'
        )}
        {renderMetricCard(
          'Time Span', 
          `${overviewData.timeRange?.totalDays || 0}`,
          'days',
          dailyStats ? `Peak: ${dailyStats.max}` : null,
          'orange'
        )}
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Activity Distribution */}
        {dailyStats && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Activity Distribution</h3>
              <div className="text-sm text-gray-500">Daily Users</div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Average</span>
                  <span className="font-semibold">{dailyStats.mean}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Median</span>
                  <span className="font-semibold">{dailyStats.p50}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Peak</span>
                  <span className="font-semibold text-green-600">{dailyStats.max}</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Minimum</span>
                  <span className="font-semibold">{dailyStats.min}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">75th %</span>
                  <span className="font-semibold">{dailyStats.p75}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">25th %</span>
                  <span className="font-semibold">{dailyStats.p25}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top Locations */}
        {topBuildings.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Top Locations</h3>
              <div className="text-sm text-gray-500">By Activity</div>
            </div>
            <div className="space-y-3">
              {topBuildings.slice(0, 6).map((building, index) => (
                <div key={building.name} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                      index < 3 ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {index + 1}
                    </div>
                    <span className="ml-3 text-sm font-medium text-gray-900 truncate">{building.name}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-sm font-semibold text-gray-900 mr-2">{building.count.toLocaleString()}</span>
                    <div className={`h-2 w-12 rounded-full bg-gray-200`}>
                      <div 
                        className="h-2 bg-blue-500 rounded-full"
                        style={{ width: `${(building.count / topBuildings[0].count) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Time Range Information */}
      {overviewData.timeRange && (
        <Card>
          <h3 className="text-lg font-semibold mb-4">Time Range</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-600">Start Time</div>
              <div className="text-lg font-medium">{overviewData.timeRange.startTime || `${overviewData.timeRange.startDate} 00:00:00`}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">End Time</div>
              <div className="text-lg font-medium">{overviewData.timeRange.endTime || `${overviewData.timeRange.endDate} 23:59:59`}</div>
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
            <div className="text-sm text-gray-600">Session Name</div>
            <div className="text-lg font-medium">{overviewData.fileInfo.sessionName}</div>
          </div>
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

        {overviewData.fileInfo.fileNames && overviewData.fileInfo.fileNames.length > 0 && (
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