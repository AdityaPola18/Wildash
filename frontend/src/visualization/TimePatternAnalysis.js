import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const TimePatternAnalysis = ({ data: initialData }) => {
  const [viewMode, setViewMode] = useState('hourly');
  const [selectedAp, setSelectedAp] = useState('all');

  // Process and filter data
  const { processedData, apList } = useMemo(() => {
    if (!initialData || initialData.length === 0) {
      return { processedData: [], apList: ['all'] };
    }

    // Get unique APs
    const uniqueAps = ['all', ...new Set(initialData.map(item => item.ap_id || 'Unknown'))];

    // Filter data by selected AP
    let filteredData = initialData;
    if (selectedAp !== 'all') {
      filteredData = initialData.filter(item => item.ap_id === selectedAp);
    }

    // Sort by hour
    const sortedData = filteredData.sort((a, b) => a.hour - b.hour);

    return {
      processedData: sortedData,
      apList: uniqueAps
    };
  }, [initialData, selectedAp]);

  return (
    <div className="w-full">
      <div className="flex justify-between mb-4">
        <h2 className="text-xl font-semibold">WiFi Traffic Time Patterns</h2>
        <div className="flex space-x-2">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="px-2 py-1 border rounded"
          >
            <option value="hourly">Hourly View</option>
            <option value="daily">Daily View</option>
          </select>
          <select
            value={selectedAp}
            onChange={(e) => setSelectedAp(e.target.value)}
            className="px-2 py-1 border rounded"
          >
            {apList.map(ap => (
              <option key={ap} value={ap}>
                {ap === 'all' ? 'All Access Points' : ap}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="border rounded p-4 bg-white">
        {processedData.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No data available</div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="hour"
                tickFormatter={(value) => `${value}:00`}
              />
              <YAxis />
              <Tooltip
                labelFormatter={(value) => `Hour: ${value}:00`}
                formatter={(value, name) => [
                  value,
                  name === 'connections' ? 'Connections' : 'Disconnections'
                ]}
              />
              <Legend />
              <Bar dataKey="connections" fill="#4caf50" name="Connections" />
              <Bar dataKey="disconnections" fill="#f44336" name="Disconnections" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-4 text-sm text-gray-600">
        <p>This chart shows connection and disconnection patterns over time.</p>
        <p>Green bars represent new connections, red bars show disconnections.</p>
      </div>
    </div>
  );
};

export default TimePatternAnalysis;