// src/components/visualizations/ApChart.js
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export const ApChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        No AP data available
      </div>
    );
  }

  // Sort and limit to top 10 APs
  const sortedData = [...data]
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={sortedData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="name"
          angle={-45}
          textAnchor="end"
          height={100}
        />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="connections" fill="#10b981" name="Connections" />
        <Bar dataKey="disconnections" fill="#ef4444" name="Disconnections" />
      </BarChart>
    </ResponsiveContainer>
  );
};