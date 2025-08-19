import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../../components';
import { calculateStats, formatDate } from '../../utils';

const StatsCards = ({ data }) => {
  const stats = calculateStats(data);

  const cards = [
    {
      title: 'Total Records',
      value: stats.totalRecords.toLocaleString(),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      color: 'bg-blue-500',
    },
    {
      title: 'Unique Devices',
      value: stats.uniqueDevices.toLocaleString(),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      ),
      color: 'bg-green-500',
    },
    {
      title: 'Access Points',
      value: stats.uniqueAPs.toLocaleString(),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
        </svg>
      ),
      color: 'bg-purple-500',
    },
    {
      title: 'Geo Locations',
      value: stats.geoLocations.toLocaleString(),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      color: 'bg-orange-500',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, index) => (
        <div key={index} className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className={`${card.color} p-3 rounded-lg text-white`}>
              {card.icon}
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">{card.title}</p>
              <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const DataInfo = ({ data }) => {
  const stats = calculateStats(data);

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Data Overview</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="font-medium text-gray-900 mb-2">Time Period</h4>
          {stats.timeRange ? (
            <p className="text-sm text-gray-600">
              {formatDate(stats.timeRange.start)} - {formatDate(stats.timeRange.end)}
            </p>
          ) : (
            <p className="text-sm text-gray-600">No time data available</p>
          )}
        </div>
        <div>
          <h4 className="font-medium text-gray-900 mb-2">Data Quality</h4>
          <p className="text-sm text-gray-600">
            {stats.geoLocations > 0 ? 'Geographic data available' : 'No geographic data'}
          </p>
        </div>
      </div>
    </Card>
  );
};

const ActivityChart = ({ data }) => {
  if (!data?.core || data.core.length === 0) {
    return (
      <Card>
        <h3 className="text-lg font-semibold mb-4">Activity Distribution</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No activity data available
        </div>
      </Card>
    );
  }

  const hourlyData = {};
  data.core.forEach(record => {
    const hour = new Date(record.timestamp).getHours();
    if (!hourlyData[hour]) {
      hourlyData[hour] = { hour, activity: 0 };
    }
    hourlyData[hour].activity++;
  });

  const chartData = Object.values(hourlyData).sort((a, b) => a.hour - b.hour);

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Hourly Activity Distribution</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="hour" tickFormatter={(value) => `${value}:00`} />
            <YAxis />
            <Tooltip labelFormatter={(value) => `Hour: ${value}:00`} />
            <Bar dataKey="activity" fill="#3b82f6" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export const Overview = ({ data }) => {
  return (
    <div className="space-y-6">
      <StatsCards data={data} />
      <DataInfo data={data} />
      <ActivityChart data={data} />
    </div>
  );
};