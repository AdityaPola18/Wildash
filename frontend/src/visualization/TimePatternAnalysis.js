import React, { useState, useEffect, useMemo } from 'react';

const TimePatternAnalysis = ({ data: initialData }) => {
  const [viewMode, setViewMode] = useState('hourly');
  const [selectedAp, setSelectedAp] = useState('all');
  const [apList, setApList] = useState(['all']);
  const [processedData, setProcessedData] = useState([]);

  // 处理数据
  useEffect(() => {
    if (!initialData || initialData.length === 0) {
      setProcessedData([]);
      setApList(['all']);
      return;
    }

    // 确保数据有小时和连接/断开连接信息
    const processedHourlyData = initialData.map(item => ({
      hour: item.hour !== undefined ? item.hour : 0,
      connections: item.connections || 0,
      disconnections: item.disconnections || 0,
      total: (item.connections || 0) + (item.disconnections || 0)
    }));

    // 按小时排序
    const sortedData = processedHourlyData.sort((a, b) => a.hour - b.hour);

    // 提取唯一的AP列表
    const uniqueAps = ['all', ...new Set(initialData.map(item => item.ap_id || 'Unknown'))];

    setApList(uniqueAps);
    setProcessedData(sortedData);
  }, [initialData]);

  // 过滤数据
  const filteredData = useMemo(() => {
    if (selectedAp === 'all') return processedData;
    return processedData.filter(item => item.ap_id === selectedAp);
  }, [processedData, selectedAp]);

  // 渲染图表
  const renderChart = () => {
    if (filteredData.length === 0) {
      return <div className="text-center text-gray-500">No data available</div>;
    }

    // 找出最大值用于缩放
    const maxValue = Math.max(
      ...filteredData.map(d => Math.max(d.connections, d.disconnections)),
      1 // 避免除零错误
    );

    return (
      <div className="w-full h-full flex flex-col">
        <div className="flex-grow flex items-end h-64">
          {filteredData.map((item, index) => (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="w-full bg-blue-500"
                style={{
                  height: `${(item.connections / maxValue) * 100}%`,
                  minHeight: item.connections > 0 ? '4px' : '0'
                }}
              />
              <div
                className="w-full bg-red-500"
                style={{
                  height: `${(item.disconnections / maxValue) * 100}%`,
                  minHeight: item.disconnections > 0 ? '4px' : '0'
                }}
              />
              <div className="text-xs mt-1">{item.hour}:00</div>
            </div>
          ))}
        </div>
        <div className="flex justify-center mt-2">
          <div className="flex items-center mr-4">
            <div className="w-4 h-4 bg-blue-500 mr-2" />
            <span>Connections</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-red-500 mr-2" />
            <span>Disconnections</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full">
      <div className="flex justify-between mb-4">
        <h2 className="text-xl font-semibold">WiFi Traffic Time Patterns</h2>
        <div className="flex space-x-2">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="px-2 py-1 border rounded"
          >
            <option value="hourly">Hourly View</option>
            <option value="daily">Daily View</option>
          </select>
          <select
            value={selectedAp}
            onChange={(e) => setSelectedAp(e.target.value)}
            className="px-2 py-1 border rounded"
          >
            {apList.map(ap => (
              <option key={ap} value={ap}>
                {ap === 'all' ? 'All Access Points' : ap}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="border rounded p-4">
        {renderChart()}
      </div>
      <div className="mt-4 text-sm text-gray-600">
        <p>This chart shows connection and disconnection patterns over time.</p>
        <p>Blue bars represent new connections, red bars show disconnections.</p>
      </div>
    </div>
  );
};

export default TimePatternAnalysis;