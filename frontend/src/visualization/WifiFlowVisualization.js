import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const WifiFlowVisualization = ({ data }) => {
  const [viewMode, setViewMode] = useState('apComparison');
  const apStats = Array.isArray(data) ? data : [];
  const loading = !data || data.length === 0;

  // 处理 AP 统计数据
  const processedApStats = useMemo(() => {
    if (loading) return [];

    return apStats.map(ap => ({
      name: ap.name || ap.ap_id || 'Unknown AP',
      total: ap.total || ap.value || 0,
      connections: ap.connections || 0,
      disconnections: ap.disconnections || 0
    }));
  }, [apStats, loading]);

  if (loading) {
    return <div>Loading visualization data...</div>;
  }

  return (
    <div className="flex flex-col w-full">
      <div className="p-4 bg-white rounded-lg shadow mb-6">
        <h2 className="text-xl font-semibold mb-4">WiFi Device Flow Visualization</h2>

        <div className="mb-4">
          <div className="flex gap-2">
            <button
              className={`px-4 py-2 rounded ${viewMode === 'apComparison' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
              onClick={() => setViewMode('apComparison')}
            >
              AP Comparison
            </button>
          </div>
        </div>

        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={processedApStats}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                interval={0}
                height={60}
              />
              <YAxis />
              <Tooltip
                formatter={(value, name) => [
                  value,
                  name === 'connections' ? 'Connections' :
                  name === 'disconnections' ? 'Disconnections' :
                  'Total Events'
                ]}
              />
              <Legend />
              <Bar dataKey="connections" fill="#4caf50" name="Connections" />
              <Bar dataKey="disconnections" fill="#f44336" name="Disconnections" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="p-4 bg-white rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-2">AP Activity Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {processedApStats.map(ap => (
            <div key={ap.name} className="p-3 border rounded">
              <h4 className="font-medium">{ap.name}</h4>
              <div className="mt-2 text-sm">
                <div>Total Events: {ap.total}</div>
                <div className="text-green-600">Connections: {ap.connections}</div>
                <div className="text-red-600">Disconnections: {ap.disconnections}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WifiFlowVisualization;