// frontend/src/pages/results/Spatial.js
import React, { useEffect, useState } from 'react';
import { getTopAPs, getHourlyHeatmap } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert, Card } from '../../components';

const Spatial = ({ sessionId, filters, filtersApplied }) => {
  const [topAPsData, setTopAPsData] = useState([]);
  const [heatmapData, setHeatmapData] = useState([]);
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

        const [topAPsRes, heatmapRes] = await Promise.all([
          getTopAPs(sessionId, filters),
          getHourlyHeatmap(sessionId, filters)
        ]);

        setTopAPsData(topAPsRes.data);
        setHeatmapData(heatmapRes.data);
      } catch (err) {
        console.error('Error fetching spatial data:', err);
        setError('Failed to load spatial data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [sessionId, filtersApplied]); // Re-fetch when filters are applied

  if (loading) return <div className="text-center p-4">Loading spatial data...</div>;
  if (error) return <Alert message={error} type="error" />;

  // Process data for Top APs Bar Chart
  const topAPsChartOption = {
    title: {
      text: 'Top Access Points by Activity',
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
      data: topAPsData.slice(0, 10).map(item => item.ap_name), // Top 10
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
      data: topAPsData.slice(0, 10).map(item => item.activity_count),
      type: 'bar',
      itemStyle: {
        color: '#3b82f6'
      }
    }],
    grid: {
      left: '3%',
      right: '4%',
      bottom: '20%',
      containLabel: true
    }
  };

  // Process data for Heatmap
  const processHeatmapData = () => {
    if (!heatmapData || heatmapData.length === 0) return { option: null, isEmpty: true };

    // Get unique APs and their total activity
    const apTotals = {};
    heatmapData.forEach(item => {
      if (!apTotals[item.ap_name]) apTotals[item.ap_name] = 0;
      apTotals[item.ap_name] += item.activity_count;
    });

    // Sort APs by total activity and take the top 30
    const sortedAPsWithTotals = Object.entries(apTotals)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 30); // MODIFIED: Increased limit from 15 to 30

    // Separate names for index lookup and labels for the y-axis
    const sortedAPNames = sortedAPsWithTotals.map(([ap]) => ap);
    const yAxisLabels = sortedAPsWithTotals.map(([ap, total]) => `${ap} (${total})`); // NEW: Labels with total counts

    // Prepare data for ECharts heatmap
    const heatmapChartData = [];
    const maxValue = Math.max(...heatmapData.map(item => item.activity_count));

    heatmapData.forEach(item => {
      const apIndex = sortedAPNames.indexOf(item.ap_name);
      if (apIndex !== -1) { // Efficiently check if the AP is in our top 30 list
        heatmapChartData.push([
          item.hour,
          apIndex,
          item.activity_count
        ]);
      }
    });

    const heatmapOption = {
      title: {
        text: 'Hourly Activity Heatmap (Top 30 APs)', // MODIFIED: Updated title
        left: 'center'
      },
      tooltip: {
        position: 'top',
        formatter: (params) => {
          const [hour, apIndex, count] = params.data;
          const apName = sortedAPNames[apIndex]; // MODIFIED: Use the correct name array
          return `${apName}<br/>Hour: ${hour}:00<br/>Activities: ${count}`;
        }
      },
      grid: {
        height: '60%',
        top: '10%',
        containLabel: true // NEW: Ensures long labels with totals are visible
      },
      xAxis: {
        type: 'category',
        data: Array.from({length: 24}, (_, i) => `${i}:00`),
        splitArea: {
          show: true
        }
      },
      yAxis: {
        type: 'category',
        data: yAxisLabels, // MODIFIED: Use new labels with totals
        splitArea: {
          show: true
        }
      },
      visualMap: {
        min: 0,
        max: maxValue,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: '5%',
        inRange: {
          color: ['#313695', '#4575b4', '#74add1', '#abd9e9', '#e0f3f8',
                  '#ffffcc', '#fee090', '#fdae61', '#f46d43', '#d73027', '#a50026']
        }
      },
      series: [{
        name: 'Activity Count',
        type: 'heatmap',
        data: heatmapChartData,
        label: {
          show: false
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }]
    };

    return { option: heatmapOption, isEmpty: false };
  };

  const heatmapConfig = processHeatmapData();

  // Render summary statistics
  const renderSummaryStats = () => {
    if (!topAPsData || topAPsData.length === 0) return null;

    const totalAPs = topAPsData.length;
    const totalActivities = topAPsData.reduce((sum, ap) => sum + ap.activity_count, 0);
    const mostActiveAP = topAPsData[0]?.ap_name || 'N/A';

    // Find peak hour from heatmap data
    const hourlyTotals = {};
    heatmapData.forEach(item => {
      if (!hourlyTotals[item.hour]) hourlyTotals[item.hour] = 0;
      hourlyTotals[item.hour] += item.activity_count;
    });
    const peakHour = Object.entries(hourlyTotals)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'N/A';

    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="text-sm text-blue-600">Total APs</div>
          <div className="text-2xl font-bold text-blue-900">{totalAPs}</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="text-sm text-green-600">Total Activities</div>
          <div className="text-2xl font-bold text-green-900">{totalActivities}</div>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="text-sm text-purple-600">Most Active AP</div>
          <div className="text-lg font-bold text-purple-900 truncate" title={mostActiveAP}>
            {mostActiveAP}
          </div>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="text-sm text-orange-600">Peak Hour</div>
          <div className="text-2xl font-bold text-orange-900">{peakHour}:00</div>
        </div>
      </div>
    );
  };

  // Render Top APs Table
  const renderTopAPsTable = () => (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Top APs Ranking</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-50">
            <tr>
              <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rank
              </th>
              <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Access Point
              </th>
              <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Activity Count
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {topAPsData.slice(0, 20).map((ap) => (
              <tr key={ap.ap_name} className="hover:bg-gray-50">
                <td className="py-3 px-4 whitespace-nowrap font-medium text-gray-900">
                  #{ap.rank}
                </td>
                <td className="py-3 px-4 whitespace-nowrap font-medium text-blue-600">
                  {ap.ap_name}
                </td>
                <td className="py-3 px-4 whitespace-nowrap text-gray-900">
                  {ap.activity_count}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Spatial Analysis</h2>
        <p className="text-gray-600">Top APs ranking and hourly activity heatmap</p>
      </div>

      <div className="space-y-6">
        {/* Summary Statistics */}
        {renderSummaryStats()}

        {/* Top APs Bar Chart */}
        {topAPsData.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm bg-white">
            <ReactECharts
              option={topAPsChartOption}
              style={{ height: '400px' }}
              opts={{ renderer: 'canvas' }}
            />
          </div>
        ) : (
          <Card>
            <h3 className="text-lg font-semibold mb-2">Top Access Points</h3>
            <p className="text-gray-600">No AP data available for visualization.</p>
          </Card>
        )}

        {/* Hourly Heatmap */}
        {!heatmapConfig.isEmpty ? (
          <div className="border rounded-lg p-4 shadow-sm bg-white">
            <ReactECharts
              option={heatmapConfig.option}
              style={{ height: '800px' }} // Adjusted height for more APs
              opts={{ renderer: 'canvas' }}
            />
          </div>
        ) : (
          <Card>
            <h3 className="text-lg font-semibold mb-2">Hourly Activity Heatmap</h3>
            <p className="text-gray-600">No heatmap data available for visualization.</p>
          </Card>
        )}

        {/* Top APs Ranking Table */}
        {topAPsData.length > 0 && renderTopAPsTable()}
      </div>
    </div>
  );
};

export default Spatial;