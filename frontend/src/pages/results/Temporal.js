// frontend/src/pages/results/Temporal.js
import React, { useEffect, useState } from 'react';
import { getDailyCount, getHourlyCount } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert } from '../../components';

const Temporal = ({ sessionId }) => {
  const [dailyData, setDailyData] = useState([]);
  const [hourlyData, setHourlyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    console.log('Temporal useEffect, sessionId:', sessionId);

    if (!sessionId) {
      setError('No session ID provided');
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError('');

      console.log('Fetching temporal data for session:', sessionId);

      const [dailyRes, hourlyRes] = await Promise.all([
        getDailyCount(sessionId, '2021-09-01', '2021-09-30'),
        getHourlyCount(sessionId, '2021-09-01')
      ]);

      console.log('Daily data:', dailyRes.data);
      console.log('Hourly data:', hourlyRes.data);

      setDailyData(dailyRes.data);
      setHourlyData(hourlyRes.data);
      setLoading(false);
    };

    fetchData();
  }, [sessionId]);

  if (loading) return <div className="text-center p-4">Loading temporal data...</div>;
  if (error) return <Alert message={error} type="error" />;

  const dailyCountOption = {
    title: { text: 'Daily User Count' },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: dailyData.map(item => item.date) },
    yAxis: { type: 'value' },
    series: [{ data: dailyData.map(item => item.count), type: 'bar' }],
    dataZoom: [{ type: 'slider' }, { type: 'inside' }],
  };

  const hourlyCountOption = {
    title: { text: 'Hourly User Count (on 2021-09-01)' },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: hourlyData.map(item => `${item.hour}:00`) },
    yAxis: { type: 'value' },
    series: [{ data: hourlyData.map(item => item.count), type: 'line', smooth: true }],
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Temporal Analysis</h2>
      <div className="space-y-8">
        {dailyData.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm">
            <ReactECharts option={dailyCountOption} style={{ height: '400px' }} />
          </div>
        ) : (
          <p>No daily data available for this session.</p>
        )}
        {hourlyData.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm">
            <ReactECharts option={hourlyCountOption} style={{ height: '400px' }} />
          </div>
        ) : (
          <p>No hourly data available for this session.</p>
        )}
      </div>
    </div>
  );
};

export default Temporal;