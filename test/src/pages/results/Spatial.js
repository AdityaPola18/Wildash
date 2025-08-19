import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../../components';
import { processApData } from '../../utils';

const ApRanking = ({ data }) => {
  const apData = useMemo(() => processApData(data?.core || []), [data]);
  const topAPs = apData.sort((a, b) => b.total - a.total).slice(0, 10);

  if (topAPs.length === 0) {
    return (
      <Card>
        <h3 className="text-lg font-semibold mb-4">Top Access Points</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No AP data available
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Top Access Points by Activity</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rank
              </th>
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
                Total Activity
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {topAPs.map((ap, index) => (
              <tr key={ap.name} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  #{index + 1}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {ap.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                  {ap.connections}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                  {ap.disconnections}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                  {ap.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

const ApChart = ({ data }) => {
  const apData = useMemo(() => processApData(data?.core || []), [data]);
  const topAPs = apData.sort((a, b) => b.total - a.total).slice(0, 15);

  if (topAPs.length === 0) {
    return (
      <Card>
        <h3 className="text-lg font-semibold mb-4">AP Activity Chart</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No AP data available
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Top 15 APs Activity Comparison</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={topAPs} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              angle={-45}
              textAnchor="end"
              height={100}
              interval={0}
            />
            <YAxis />
            <Tooltip />
            <Bar dataKey="connections" fill="#10b981" name="Connections" />
            <Bar dataKey="disconnections" fill="#ef4444" name="Disconnections" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

const ApHeatmap = ({ data }) => {
  const heatmapData = useMemo(() => {
    if (!data?.core || data.core.length === 0) return [];

    const apHourlyData = {};

    data.core.forEach(record => {
      const hour = new Date(record.timestamp).getHours();
      const apId = record.ap_id;

      if (!apHourlyData[apId]) {
        apHourlyData[apId] = Array(24).fill(0);
      }
      apHourlyData[apId][hour]++;
    });

    // Get top 10 APs for the heatmap
    const apTotals = Object.keys(apHourlyData).map(apId => ({
      apId,
      total: apHourlyData[apId].reduce((sum, count) => sum + count, 0)
    })).sort((a, b) => b.total - a.total).slice(0, 10);

    return apTotals.map(({ apId }) => ({
      apId,
      hourlyData: apHourlyData[apId],
      maxValue: Math.max(...apHourlyData[apId])
    }));
  }, [data]);

  if (heatmapData.length === 0) {
    return (
      <Card>
        <h3 className="text-lg font-semibold mb-4">AP Hourly Activity Heatmap</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No data available for heatmap
        </div>
      </Card>
    );
  }

  const getColorIntensity = (value, maxValue) => {
    if (value === 0) return 'bg-gray-100';
    const intensity = value / maxValue;
    if (intensity < 0.2) return 'bg-blue-200';
    if (intensity < 0.4) return 'bg-blue-300';
    if (intensity < 0.6) return 'bg-blue-400';
    if (intensity < 0.8) return 'bg-blue-500';
    return 'bg-blue-600';
  };

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Top 10 APs Hourly Activity Heatmap</h3>
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          {/* Hours header */}
          <div className="flex mb-2">
            <div className="w-32 flex-shrink-0"></div>
            {Array.from({ length: 24 }, (_, i) => (
              <div key={i} className="w-8 text-xs text-center text-gray-600">
                {i}
              </div>
            ))}
          </div>

          {/* Heatmap rows */}
          {heatmapData.map(({ apId, hourlyData, maxValue }) => (
            <div key={apId} className="flex items-center mb-1">
              <div className="w-32 text-sm text-gray-700 pr-2 flex-shrink-0 truncate">
                {apId}
              </div>
              {hourlyData.map((value, hour) => (
                <div
                  key={hour}
                  className={`w-8 h-6 border border-gray-200 flex items-center justify-center text-xs ${
                    getColorIntensity(value, maxValue)
                  }`}
                  title={`${apId} at ${hour}:00 - ${value} events`}
                >
                  {value > 0 ? value : ''}
                </div>
              ))}
            </div>
          ))}

          {/* Legend */}
          <div className="mt-4 flex items-center space-x-2 text-xs text-gray-600">
            <span>Low</span>
            <div className="bg-blue-200 w-4 h-4 border"></div>
            <div className="bg-blue-300 w-4 h-4 border"></div>
            <div className="bg-blue-400 w-4 h-4 border"></div>
            <div className="bg-blue-500 w-4 h-4 border"></div>
            <div className="bg-blue-600 w-4 h-4 border"></div>
            <span>High</span>
          </div>
        </div>
      </div>
    </Card>
  );
};

const FlowStats = ({ data }) => {
  const flowData = useMemo(() => {
    if (!data?.core || data.core.length === 0) return [];

    const apFlows = {};

    data.core.forEach(record => {
      const apId = record.ap_id;
      if (!apFlows[apId]) {
        apFlows[apId] = { inflow: 0, outflow: 0 };
      }

      if (record.action_type?.includes('connect')) {
        apFlows[apId].inflow++;
      } else {
        apFlows[apId].outflow++;
      }
    });

    return Object.keys(apFlows).map(apId => ({
      apId,
      inflow: apFlows[apId].inflow,
      outflow: apFlows[apId].outflow,
      total: apFlows[apId].inflow + apFlows[apId].outflow
    })).sort((a, b) => b.total - a.total).slice(0, 10);
  }, [data]);

  if (flowData.length === 0) {
    return (
      <Card>
        <h3 className="text-lg font-semibold mb-4">Top Flows</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No flow data available
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Top 10 APs by Flow Volume</h3>
      <div className="space-y-3">
        {flowData.map((ap, index) => (
          <div key={ap.apId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <span className="text-sm font-medium text-gray-600">#{index + 1}</span>
              <span className="font-medium text-gray-900">{ap.apId}</span>
            </div>
            <div className="flex items-center space-x-4 text-sm">
              <span className="text-green-600">↗ {ap.inflow}</span>
              <span className="text-red-600">↘ {ap.outflow}</span>
              <span className="font-semibold text-gray-900">Total: {ap.total}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};

export const Spatial = ({ data }) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ApRanking data={data} />
        <FlowStats data={data} />
      </div>

      <ApChart data={data} />

      <ApHeatmap data={data} />
    </div>
  );
};