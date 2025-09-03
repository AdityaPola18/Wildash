// frontend/src/pages/results/Temporal.js
import React, { useEffect, useState } from 'react';
import { getDailyCount, getHourlyCount } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert, Card } from '../../components';

const Temporal = ({ sessionId, filters, filtersApplied }) => {
  const [dailyData, setDailyData] = useState([]);
  const [hourlyData, setHourlyData] = useState({ total: [], buildings: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) {
      setError('No session ID provided');
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');

        const [dailyRes, hourlyRes] = await Promise.all([
          getDailyCount(sessionId, filters),
          getHourlyCount(sessionId, filters, null, true)
        ]);

        setDailyData(dailyRes.data);
        setHourlyData(hourlyRes.data);
      } catch (err) {
        setError('Failed to load temporal data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [sessionId, filters, filtersApplied]);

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
        const date = new Date(data.name + 'T00:00:00');
        const formattedDate = date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
        return `${formattedDate}<br/>Users: ${data.value}`;
      }
    },
    xAxis: {
      type: 'category',
      data: dailyData.map(item => item.date),
      axisLabel: {
        rotate: 45,
        formatter: (value) => {
          const date = new Date(value + 'T00:00:00');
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
      type: 'line',
      smooth: true,
      lineStyle: {
        width: 3,
        color: '#3b82f6'
      },
      itemStyle: {
        color: '#3b82f6'
      },
      emphasis: {
        focus: 'series'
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

  const generateHourlyChartOption = () => {
    const series = [];
    const colors = [
      '#10b981', '#3b82f6', '#ef4444', '#f59e0b', '#8b5cf6',
      '#ec4899', '#14b8a6', '#f97316', '#06b6d4', '#84cc16',
      '#6366f1', '#a855f7', '#e11d48', '#0ea5e9', '#22c55e'
    ];
    let colorIndex = 0;

    if (hourlyData.total && hourlyData.total.length > 0) {
      series.push({
        name: 'Total',
        data: hourlyData.total.map(item => item.count),
        type: 'line',
        smooth: true,
        lineStyle: {
          width: 3,
          color: '#10b981'
        },
        itemStyle: {
          color: '#10b981'
        },
        emphasis: {
          focus: 'series'
        }
      });
    }

    if (hourlyData.buildings && Object.keys(hourlyData.buildings).length > 0) {
      Object.entries(hourlyData.buildings).forEach(([building, data]) => {
        colorIndex = (colorIndex + 1) % colors.length;
        series.push({
          name: building,
          data: data.map(item => item.count),
          type: 'line',
          smooth: true,
          lineStyle: {
            width: 2,
            color: colors[colorIndex]
          },
          itemStyle: {
            color: colors[colorIndex]
          },
          emphasis: {
            focus: 'series'
          }
        });
      });
    }

    const hasBuildings = hourlyData.buildings && Object.keys(hourlyData.buildings).length > 0;

    return {
      title: {
        text: hasBuildings ? 'Hourly Activity Count by Building' : 'Hourly Activity Count',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          let result = `${params[0].axisValue}<br/>`;
          params.forEach(item => {
            result += `${item.marker} ${item.seriesName}: ${item.value}<br/>`;
          });
          return result;
        }
      },
      legend: hasBuildings ? {
        type: 'scroll',
        bottom: 0,
        data: series.map(s => s.name),
        selected: series.reduce((acc, s) => {
          acc[s.name] = s.name === 'Total';
          return acc;
        }, {})
      } : null,
      xAxis: {
        type: 'category',
        data: Array.from({length: 24}, (_, i) => `${i}:00`),
        name: 'Hour of Day'
      },
      yAxis: {
        type: 'value',
        name: 'User Count'
      },
      series: series,
      grid: {
        left: '3%',
        right: '4%',
        bottom: hasBuildings ? '15%' : '5%',
        containLabel: true
      }
    };
  };

  const hourlyCountOption = generateHourlyChartOption();

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Temporal Analysis</h2>
        <p className="text-gray-600">Analyze user activity patterns over time</p>
      </div>

      <div className="space-y-6">
        {dailyData.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm bg-white">
            <ReactECharts
              option={dailyCountOption}
              style={{ height: '400px' }}
              opts={{ renderer: 'canvas' }}
            />
          </div>
        ) : (
          <Card>
            <h3 className="text-lg font-semibold mb-2">Daily User Count</h3>
            <p className="text-gray-600">No daily data available for this session.</p>
          </Card>
        )}

        {hourlyData.total && hourlyData.total.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm bg-white">
            <ReactECharts
              option={hourlyCountOption}
              style={{ height: '500px' }}
              opts={{ renderer: 'canvas' }}
            />
            <p className="text-sm text-gray-500 mt-2 text-center">
              {hourlyData.buildings && Object.keys(hourlyData.buildings).length > 0
                ? 'Click on legend items to show/hide building curves'
                : 'Building data not available - showing total only'}
            </p>
          </div>
        ) : (
          <Card>
            <h3 className="text-lg font-semibold mb-2">Hourly Activity Count</h3>
            <p className="text-gray-600">No hourly data available for this session.</p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Temporal;