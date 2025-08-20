// frontend/src/pages/results/Spatial.js
import React, { useEffect, useState } from 'react';
import { getBuildingFlows } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert, Card } from '../../components';

const Spatial = ({ sessionId, filters, filtersApplied }) => {
  const [flowData, setFlowData] = useState([]);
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

        const res = await getBuildingFlows(sessionId, filters);
        const sortedData = res.data.sort((a, b) => a.hour - b.hour || a.building.localeCompare(b.building));
        setFlowData(sortedData);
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

  // Process data for visualization
  const processDataForChart = () => {
    if (!flowData || flowData.length === 0) return { hours: [], series: [] };

    const buildings = [...new Set(flowData.map(item => item.building))];
    const hours = [...new Set(flowData.map(item => item.hour))].sort((a, b) => a - b);

    const inflowSeries = {
      name: 'Inflow',
      type: 'bar',
      stack: 'flow',
      data: [],
      itemStyle: { color: '#10b981' }
    };

    const outflowSeries = {
      name: 'Outflow',
      type: 'bar',
      stack: 'flow',
      data: [],
      itemStyle: { color: '#ef4444' }
    };

    // Create data for each hour-building combination
    const dataMap = new Map();
    flowData.forEach(item => {
      const key = `${item.hour}-${item.building}`;
      dataMap.set(key, item);
    });

    hours.forEach(hour => {
      let totalInflow = 0;
      let totalOutflow = 0;

      buildings.forEach(building => {
        const key = `${hour}-${building}`;
        const data = dataMap.get(key);
        if (data) {
          totalInflow += data.inflow || 0;
          totalOutflow += data.outflow || 0;
        }
      });

      inflowSeries.data.push(totalInflow);
      outflowSeries.data.push(totalOutflow);
    });

    return {
      hours: hours.map(h => `${h}:00`),
      series: [inflowSeries, outflowSeries]
    };
  };

  const chartData = processDataForChart();

  const flowChartOption = {
    title: {
      text: 'Hourly Building Flows',
      left: 'center'
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: (params) => {
        let result = `Hour: ${params[0].name}<br/>`;
        params.forEach(param => {
          result += `${param.seriesName}: ${param.value}<br/>`;
        });
        return result;
      }
    },
    legend: {
      data: ['Inflow', 'Outflow'],
      top: 30
    },
    xAxis: {
      type: 'category',
      data: chartData.hours,
      name: 'Hour of Day'
    },
    yAxis: {
      type: 'value',
      name: 'Flow Count'
    },
    series: chartData.series,
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true
    }
  };

  const renderFlowTable = () => (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Detailed Building Flows</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-50">
            <tr>
              <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Hour
              </th>
              <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Building
              </th>
              <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Inflow
              </th>
              <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Outflow
              </th>
              <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Net Flow
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {flowData.map((row, index) => {
              const netFlow = (row.inflow || 0) - (row.outflow || 0);
              return (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="py-3 px-4 whitespace-nowrap font-medium">
                    {row.hour}:00
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-medium text-gray-900">
                    {row.building}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-green-600 font-medium">
                    {row.inflow || 0}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-red-600 font-medium">
                    {row.outflow || 0}
                  </td>
                  <td className={`py-3 px-4 whitespace-nowrap font-medium ${
                    netFlow > 0 ? 'text-green-600' : netFlow < 0 ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {netFlow > 0 ? '+' : ''}{netFlow}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const renderSummaryStats = () => {
    if (!flowData || flowData.length === 0) return null;

    const totalInflow = flowData.reduce((sum, item) => sum + (item.inflow || 0), 0);
    const totalOutflow = flowData.reduce((sum, item) => sum + (item.outflow || 0), 0);
    const uniqueBuildings = new Set(flowData.map(item => item.building)).size;
    const uniqueHours = new Set(flowData.map(item => item.hour)).size;

    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="text-sm text-blue-600">Total Inflow</div>
          <div className="text-2xl font-bold text-blue-900">{totalInflow}</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="text-sm text-red-600">Total Outflow</div>
          <div className="text-2xl font-bold text-red-900">{totalOutflow}</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="text-sm text-green-600">Buildings</div>
          <div className="text-2xl font-bold text-green-900">{uniqueBuildings}</div>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="text-sm text-purple-600">Time Periods</div>
          <div className="text-2xl font-bold text-purple-900">{uniqueHours} hours</div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Spatial Analysis</h2>
        <p className="text-gray-600">Analyze building-level inflow and outflow patterns</p>
      </div>

      <div className="space-y-6">
        {/* Summary Statistics */}
        {renderSummaryStats()}

        {/* Flow Chart */}
        {flowData.length > 0 ? (
          <div className="border rounded-lg p-4 shadow-sm bg-white">
            <ReactECharts
              option={flowChartOption}
              style={{ height: '400px' }}
              opts={{ renderer: 'canvas' }}
            />
          </div>
        ) : (
          <Card>
            <h3 className="text-lg font-semibold mb-2">Building Flow Chart</h3>
            <p className="text-gray-600">No flow data available for visualization.</p>
          </Card>
        )}

        {/* Detailed Table */}
        {flowData.length > 0 ? (
          renderFlowTable()
        ) : (
          <Card>
            <h3 className="text-lg font-semibold mb-2">Building Flow Details</h3>
            <p className="text-gray-600">No spatial flow data available for this session.</p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Spatial;