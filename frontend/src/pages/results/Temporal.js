// frontend/src/pages/results/Temporal.js
import React, { useEffect, useState } from 'react';
import { getDailyCount, getHourlyCount } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert, Card } from '../../components';

const Temporal = ({ sessionId }) => {
  const [dailyData, setDailyData] = useState([]);
  const [hourlyData, setHourlyData] = useState([]);
  const [userStats, setUserStats] = useState(null);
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
        getDailyCount(sessionId), // 移除硬编码的日期
        getHourlyCount(sessionId) // 移除硬编码的日期
      ]);

      console.log('Daily data:', dailyRes.data);
      console.log('Hourly data:', hourlyRes.data);

      setDailyData(dailyRes.data);
      setHourlyData(hourlyRes.data);

      // 计算统计信息
      if (dailyRes.data.length > 0) {
        const counts = dailyRes.data.map(item => item.count);
        const stats = {
          mean: Math.round(counts.reduce((a, b) => a + b, 0) / counts.length),
          min: Math.min(...counts),
          max: Math.max(...counts),
          p25: Math.round(counts.sort((a, b) => a - b)[Math.floor(counts.length * 0.25)]),
          p50: Math.round(counts.sort((a, b) => a - b)[Math.floor(counts.length * 0.5)]),
          p75: Math.round(counts.sort((a, b) => a - b)[Math.floor(counts.length * 0.75)])
        };
        setUserStats(stats);
      }

      setLoading(false);
    };

    fetchData();
  }, [sessionId]);

  if (loading) return <div className="text-center p-4">Loading temporal data...</div>;
  if (error) return <Alert message={error} type="error" />;

  const dailyCountOption = {
    title: {
      text: 'Daily User Count',
      left: 'center'
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const data = params[0];
        return `${data.name}<br/>Users: ${data.value}`;
      }
    },
    xAxis: {
      type: 'category',
      data: dailyData.map(item => item.date),
      axisLabel: {
        rotate: 45,
        formatter: (value) => {
          const date = new Date(value);
          return `${date.getMonth() + 1}/${date.getDate()}`;
        }
      }
    },
    yAxis: {
      type: 'value',
      name: 'User Count'
    },
    series: [{
      data: dailyData.map(item => item.count),
      type: 'bar',
      itemStyle: {
        color: '#3b82f6'
      }
    }],
    dataZoom: [
      { type: 'slider', start: 0, end: 100 },
      { type: 'inside' }
    ],
    grid: {
      left: '3%',
      right: '4%',
      bottom: '20%',
      containLabel: true
    }
  };

  const hourlyCountOption = {
    title: {
      text: 'Hourly User Count',
      left: 'center'
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const data = params[0];
        return `${data.name}<br/>Users: ${data.value}`;
      }
    },
    xAxis: {
      type: 'category',
      data: hourlyData.map(item => `${item.hour}:00`),
      name: 'Hour of Day'
    },
    yAxis: {
      type: 'value',
      name: 'User Count'
    },
    series: [{
      data: hourlyData.map(item => item.count),
      type: 'line',
      smooth: true,
      lineStyle: {
        color: '#10b981',
        width: 3
      },
      itemStyle: {
        color: '#10b981'
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(16, 185, 129, 0.3)' },
            { offset: 1, color: 'rgba(16, 185, 129, 0.1)' }
          ]
        }
      }
    }],
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    }
  };

  const renderStatsCard = () => (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Daily User Statistics</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">{userStats?.mean || 0}</div>
          <div className="text-sm text-gray-500">Mean</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">{userStats?.min || 0}</div>
          <div className="text-sm text-gray-500">Min</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-red-600">{userStats?.max || 0}</div>
          <div className="text-sm text-gray-500">Max</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-600">{userStats?.p25 || 0}</div>
          <div className="text-sm text-gray-500">25th %</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-indigo-600">{userStats?.p50 || 0}</div>
          <div className="text-sm text-gray-500">Median</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-orange-600">{userStats?.p75 || 0}</div>
          <div className="text-sm text-gray-500">75th %</div>
        </div>
      </div>
    </Card>
  );

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Temporal Analysis</h2>

      <div className="space-y-6">
        {userStats && renderStatsCard()}

        {dailyData.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm bg-white">
            <ReactECharts option={dailyCountOption} style={{ height: '400px' }} />
          </div>
        ) : (
          <p>No daily data available for this session.</p>
        )}

        {hourlyData.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm bg-white">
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