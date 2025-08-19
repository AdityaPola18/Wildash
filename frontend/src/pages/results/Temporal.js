// frontend/src/pages/results/Temporal.js
import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { getDailyCount, getHourlyCount } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
// Import the standardized Alert component for consistent error display.
import { Alert } from '../../components';

const Temporal = () => {
  const { sessionId } = useOutletContext();
  const [dailyData, setDailyData] = useState([]);
  const [hourlyData, setHourlyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (sessionId) {
      const fetchData = async () => {
        try {
          setLoading(true);
          setError('');
          const [dailyRes, hourlyRes] = await Promise.all([
            getDailyCount(sessionId, '2021-09-01', '2021-09-30'),
            getHourlyCount(sessionId, '2021-09-01')
          ]);
          setDailyData(dailyRes.data);
          setHourlyData(hourlyRes.data);
        } catch (err) {
          console.error("Failed to fetch temporal data:", err);
          // Set a user-friendly error message from the server response if available.
          setError(err.response?.data?.error || 'Could not load temporal data. The server might be busy or an error occurred.');
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [sessionId]);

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

  if (loading) return <div className="text-center p-4">Loading temporal data...</div>;

  // --- MODIFIED ERROR DISPLAY ---
  // If an error occurred, render the Alert component with the error message.
  if (error) return <Alert message={error} type="error" />;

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