import React, { useState, useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, Button, Select } from '../../components';
import { processTimeData } from '../../utils';

const TimeFilters = ({ dateRange, onDateRangeChange, resolution, onResolutionChange }) => {
  const resolutionOptions = [
    { value: 'hourly', label: 'Hourly' },
    { value: '30min', label: '30 Minutes' },
    { value: '15min', label: '15 Minutes' },
  ];

  return (
    <div className="flex flex-wrap gap-4 mb-4">
      <div className="flex items-center space-x-2">
        <label className="text-sm font-medium text-gray-700">Resolution:</label>
        <Select
          options={resolutionOptions}
          value={resolution}
          onChange={(e) => onResolutionChange(e.target.value)}
          className="w-32"
        />
      </div>

      <div className="flex items-center space-x-2">
        <label className="text-sm font-medium text-gray-700">Date Range:</label>
        <input
          type="date"
          value={dateRange.start}
          onChange={(e) => onDateRangeChange({ ...dateRange, start: e.target.value })}
          className="px-3 py-1 border border-gray-300 rounded-md text-sm"
        />
        <span className="text-gray-500">to</span>
        <input
          type="date"
          value={dateRange.end}
          onChange={(e) => onDateRangeChange({ ...dateRange, end: e.target.value })}
          className="px-3 py-1 border border-gray-300 rounded-md text-sm"
        />
      </div>
    </div>
  );
};

const HourlyStats = ({ data, resolution }) => {
  const processedData = useMemo(() => {
    if (!data?.core || data.core.length === 0) return [];

    const timeData = {};

    data.core.forEach(record => {
      const date = new Date(record.timestamp);
      let timeKey;

      if (resolution === '15min') {
        const quarter = Math.floor(date.getMinutes() / 15);
        timeKey = `${date.getHours()}:${quarter * 15}`;
      } else if (resolution === '30min') {
        const half = Math.floor(date.getMinutes() / 30);
        timeKey = `${date.getHours()}:${half * 30}`;
      } else {
        timeKey = date.getHours();
      }

      if (!timeData[timeKey]) {
        timeData[timeKey] = {
          time: timeKey,
          connections: 0,
          disconnections: 0,
          total: 0
        };
      }

      if (record.action_type?.includes('connect')) {
        timeData[timeKey].connections++;
      } else {
        timeData[timeKey].disconnections++;
      }
      timeData[timeKey].total++;
    });

    return Object.values(timeData).sort((a, b) => {
      if (typeof a.time === 'number') return a.time - b.time;
      return a.time.localeCompare(b.time);
    });
  }, [data, resolution]);

  if (processedData.length === 0) {
    return (
      <Card>
        <h3 className="text-lg font-semibold mb-4">Hourly Statistics</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No temporal data available
        </div>
      </Card>
    );
  }

  // Calculate statistics
  const totalCounts = processedData.map(d => d.total);
  const stats = {
    mean: Math.round(totalCounts.reduce((a, b) => a + b, 0) / totalCounts.length),
    median: totalCounts.sort((a, b) => a - b)[Math.floor(totalCounts.length / 2)],
    min: Math.min(...totalCounts),
    max: Math.max(...totalCounts),
  };

  return (
    <div className="space-y-6">
      <Card>
        <h3 className="text-lg font-semibold mb-4">Statistical Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-3 rounded">
            <div className="text-sm text-blue-600">Average</div>
            <div className="text-xl font-semibold text-blue-900">{stats.mean}</div>
          </div>
          <div className="bg-green-50 p-3 rounded">
            <div className="text-sm text-green-600">Median</div>
            <div className="text-xl font-semibold text-green-900">{stats.median}</div>
          </div>
          <div className="bg-orange-50 p-3 rounded">
            <div className="text-sm text-orange-600">Minimum</div>
            <div className="text-xl font-semibold text-orange-900">{stats.min}</div>
          </div>
          <div className="bg-red-50 p-3 rounded">
            <div className="text-sm text-red-600">Maximum</div>
            <div className="text-xl font-semibold text-red-900">{stats.max}</div>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold mb-4">Activity Distribution</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={processedData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                tickFormatter={(value) =>
                  typeof value === 'number' ? `${value}:00` : value
                }
              />
              <YAxis />
              <Tooltip
                labelFormatter={(value) =>
                  typeof value === 'number' ? `Hour: ${value}:00` : `Time: ${value}`
                }
              />
              <Legend />
              <Bar dataKey="connections" fill="#10b981" name="Connections" />
              <Bar dataKey="disconnections" fill="#ef4444" name="Disconnections" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold mb-4">Activity Trend</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={processedData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                tickFormatter={(value) =>
                  typeof value === 'number' ? `${value}:00` : value
                }
              />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="total"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Total Activity"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};

const DownloadButton = ({ data, filename = 'temporal_data.csv' }) => {
  const handleDownload = () => {
    if (!data?.core || data.core.length === 0) return;

    const csvContent = [
      'timestamp,ap_id,device_id,action_type',
      ...data.core.map(record =>
        `${record.timestamp},${record.ap_id},${record.device_id},${record.action_type}`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <Button onClick={handleDownload} variant="outline" size="sm">
      📥 Download CSV
    </Button>
  );
};

export const Temporal = ({ data }) => {
  const [resolution, setResolution] = useState('hourly');
  const [dateRange, setDateRange] = useState({
    start: '',
    end: '',
  });

  // Set default date range based on data
  useMemo(() => {
    if (data?.core && data.core.length > 0 && !dateRange.start) {
      const timestamps = data.core.map(r => new Date(r.timestamp)).sort();
      const start = timestamps[0].toISOString().split('T')[0];
      const end = timestamps[timestamps.length - 1].toISOString().split('T')[0];
      setDateRange({ start, end });
    }
  }, [data, dateRange.start]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <TimeFilters
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          resolution={resolution}
          onResolutionChange={setResolution}
        />
        <DownloadButton data={data} />
      </div>

      <HourlyStats data={data} resolution={resolution} />
    </div>
  );
};