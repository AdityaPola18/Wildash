// frontend/src/pages/results/Spatial.js
import React, { useEffect, useState } from 'react';
import { getTopAPs } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert, Card } from '../../components';

const Spatial = ({ sessionId, filters, filtersApplied }) => {
  const [topAPsData, setTopAPsData] = useState([]);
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

        const topAPsRes = await getTopAPs(sessionId, filters);
        setTopAPsData(topAPsRes.data);
      } catch (err) {
        console.error('Error fetching spatial data:', err);
        setError('Failed to load spatial data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [sessionId, filters, filtersApplied]);

  if (loading) return <div className="text-center p-4">Loading spatial data...</div>;
  if (error) return <Alert message={error} type="error" />;

  // Process data for Top APs Bar Chart - consistent top 20
  const TOP_N = 20;
  const topAPsChartOption = {
    title: {
      text: `Top ${TOP_N} Buildings by Activity`,
      left: 'center'
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const data = params[0];
        return `${data.name}<br/>Activities: ${data.value}<br/>Rank: #${data.dataIndex + 1}`;
      }
    },
    xAxis: {
      type: 'category',
      data: topAPsData.slice(0, TOP_N).map(item => item.ap_name),
      axisLabel: {
        rotate: 45,
        interval: 0
      }
    },
    yAxis: {
      type: 'value',
      name: 'Activity Count'
    },
    series: [{
      data: topAPsData.slice(0, TOP_N).map(item => item.activity_count),
      type: 'bar',
      itemStyle: {
        color: (params) => {
          // Gradient color based on rank
          const colors = ['#3b82f6', '#60a5fa', '#93c5fd', '#dbeafe'];
          const index = Math.floor(params.dataIndex / 5);
          return colors[Math.min(index, colors.length - 1)];
        }
      }
    }],
    dataZoom: [
      {
        type: 'slider',
        start: 0,
        end: 100,
        bottom: '5%'
      }
    ],
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      containLabel: true
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Spatial Analysis</h2>
        <p className="text-gray-600">Building activity distribution</p>
      </div>

      <div className="space-y-6">
        {/* Top Buildings Bar Chart */}
        {topAPsData.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm bg-white">
            <ReactECharts
              option={topAPsChartOption}
              style={{ height: '500px' }}
              opts={{ renderer: 'canvas' }}
            />
            <p className="text-sm text-gray-500 mt-2 text-center">
              Use the slider below to navigate through buildings
            </p>
          </div>
        ) : (
          <Card>
            <h3 className="text-lg font-semibold mb-2">Building Activity Distribution</h3>
            <p className="text-gray-600">No building data available for visualization.</p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Spatial;