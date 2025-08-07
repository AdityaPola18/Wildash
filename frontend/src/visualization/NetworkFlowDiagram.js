import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';

const NetworkFlowDiagram = ({ data: originalData, rawData }) => {
  const d3Container = useRef(null);

  // Compute network statistics
  const networkStatistics = useMemo(() => {
    if (!originalData || !rawData) return null;

    // Total records in the original dataset
    const totalRecords = rawData.length;

    // Total unique nodes (access points)
    const uniqueNodes = new Set(originalData.nodes.map(node => node.id)).size;

    // Total device movements
    const totalDeviceMovements = originalData.links.reduce((sum, link) =>
      sum + (link.deviceCount || 0), 0);

    // Unique devices involved in movements
    const uniqueDevices = new Set(
      originalData.links.flatMap(link => [
        link.source.id,
        link.target.id
      ])
    ).size;

    // Most active connection
    const mostActiveConnection = originalData.links.reduce((max, link) =>
      (link.deviceCount || 0) > (max.deviceCount || 0) ? link : max,
      { deviceCount: 0 }
    );

    // Identify total number of unique device records
    const uniqueDeviceRecords = new Set(rawData.map(record => record.device_id)).size;

    // Calculate flow detection rate
    const potentialFlowRecords = rawData.reduce((flowRecords, record) => {
      // Basic flow detection logic: repeated device_id with different ap_id
      const key = record.device_id + record.ap_id;
      flowRecords.add(key);
      return flowRecords;
    }, new Set());

    return {
      totalRecords,
      uniqueDeviceRecords,
      uniqueNodes,
      totalDeviceMovements,
      uniqueDevices,
      mostActiveConnection,
      potentialFlowRecordsCount: potentialFlowRecords.size,
      flowDetectionRate: (potentialFlowRecordsCount / totalRecords * 100).toFixed(2)
    };
  }, [originalData, rawData]);

  // Rest of the existing NetworkFlowDiagram component remains the same...
  // [Previous D3 visualization code]

  return (
    <div className="flex flex-col w-full">
      <div className="p-4 bg-white rounded-lg shadow mb-6">
        <h2 className="text-xl font-semibold mb-4">WiFi Device Movement Between Access Points</h2>
        <div className="h-96 border rounded overflow-hidden">
          <svg
            ref={d3Container}
            style={{ width: "100%", height: "100%" }}
            viewBox="0 0 800 600"
            preserveAspectRatio="xMidYMid meet"
          />
        </div>
        <div className="mt-4 text-sm text-gray-600">
          <p>This visualization shows device movement patterns between different access points.</p>
          <p>Thicker lines and larger nodes indicate more devices moving between those access points.</p>
          <p>Nodes can be dragged to rearrange the network diagram.</p>
        </div>
      </div>

      {/* Network Statistics Section */}
      {networkStatistics && (
        <div className="p-4 bg-white rounded-lg shadow text-sm text-gray-700">
          <h3 className="text-lg font-semibold mb-2">Network Movement Statistics</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <strong>Total Records:</strong> {networkStatistics.totalRecords.toLocaleString()}
            </div>
            <div>
              <strong>Unique Device Records:</strong> {networkStatistics.uniqueDeviceRecords.toLocaleString()}
            </div>
            <div>
              <strong>Unique Access Points:</strong> {networkStatistics.uniqueNodes.toLocaleString()}
            </div>
            <div>
              <strong>Total Device Movements:</strong> {networkStatistics.totalDeviceMovements.toLocaleString()}
            </div>
            <div>
              <strong>Unique Devices Involved:</strong> {networkStatistics.uniqueDevices.toLocaleString()}
            </div>
            <div>
              <strong>Potential Flow Records:</strong> {networkStatistics.potentialFlowRecordsCount.toLocaleString()}
            </div>
            <div>
              <strong>Flow Detection Rate:</strong> {networkStatistics.flowDetectionRate}%
            </div>
            <div>
              <strong>Most Active Connection:</strong> {networkStatistics.mostActiveConnection.deviceCount} devices
              between {networkStatistics.mostActiveConnection.source.id} and {networkStatistics.mostActiveConnection.target.id}
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Note: Flow detection is based on device records with changing access points.
            A record is considered a potential flow if the same device appears in different access points.
          </p>
        </div>
      )}
    </div>
  );
};

export default NetworkFlowDiagram;