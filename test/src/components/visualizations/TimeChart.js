// src/components/visualizations/TimeChart.js
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export const TimeChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        No time data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis 
          dataKey="hour" 
          tickFormatter={(value) => `${value}:00`}
        />
        <YAxis />
        <Tooltip 
          labelFormatter={(value) => `Hour: ${value}:00`}
        />
        <Legend />
        <Bar dataKey="connections" fill="#10b981" name="Connections" />
        <Bar dataKey="disconnections" fill="#ef4444" name="Disconnections" />
      </BarChart>
    </ResponsiveContainer>
  );
};