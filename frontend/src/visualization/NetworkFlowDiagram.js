import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';

const NetworkFlowDiagram = ({ data: originalData, rawData }) => {
  const d3Container = useRef(null);

  // Process data to create nodes and links
  const processedData = useMemo(() => {
    if (!rawData || rawData.length === 0) {
      return { nodes: [], links: [] };
    }

    // Create nodes from unique AP IDs
    const apSet = new Set();
    rawData.forEach(record => {
      if (record.ap_id) {
        apSet.add(record.ap_id);
      }
    });

    const nodes = Array.from(apSet).map(ap => ({
      id: ap,
      name: ap,
      count: rawData.filter(r => r.ap_id === ap).length
    }));

    // Create links based on device movements between APs
    const deviceMovements = {};
    const deviceLastAP = {};

    rawData
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      .forEach(record => {
        const deviceId = record.device_id;
        const apId = record.ap_id;

        if (deviceLastAP[deviceId] && deviceLastAP[deviceId] !== apId) {
          const linkKey = `${deviceLastAP[deviceId]}-${apId}`;
          if (!deviceMovements[linkKey]) {
            deviceMovements[linkKey] = {
              source: deviceLastAP[deviceId],
              target: apId,
              count: 0,
              devices: new Set()
            };
          }
          deviceMovements[linkKey].count++;
          deviceMovements[linkKey].devices.add(deviceId);
        }
        deviceLastAP[deviceId] = apId;
      });

    const links = Object.values(deviceMovements).map(link => ({
      source: link.source,
      target: link.target,
      deviceCount: link.count,
      uniqueDevices: link.devices.size
    }));

    return { nodes, links };
  }, [rawData]);

  // Compute network statistics
  const networkStatistics = useMemo(() => {
    if (!rawData || !processedData) return null;

    const totalRecords = rawData.length;
    const uniqueDeviceRecords = new Set(rawData.map(record => record.device_id)).size;
    const uniqueNodes = processedData.nodes.length;
    const totalDeviceMovements = processedData.links.reduce((sum, link) => sum + link.deviceCount, 0);
    const uniqueDevices = new Set(processedData.links.flatMap(link => [link.source, link.target])).size;

    const mostActiveConnection = processedData.links.reduce((max, link) =>
      link.deviceCount > (max.deviceCount || 0) ? link : max,
      { deviceCount: 0 }
    );

    return {
      totalRecords,
      uniqueDeviceRecords,
      uniqueNodes,
      totalDeviceMovements,
      uniqueDevices,
      mostActiveConnection,
      flowDetectionRate: totalRecords > 0 ? (totalDeviceMovements / totalRecords * 100).toFixed(2) : 0
    };
  }, [rawData, processedData]);

  // D3 visualization
  useEffect(() => {
    if (!processedData.nodes.length || !d3Container.current) return;

    const svg = d3.select(d3Container.current);
    svg.selectAll("*").remove();

    const width = 800;
    const height = 600;
    const margin = { top: 20, right: 20, bottom: 20, left: 20 };

    // Create scales
    const nodeScale = d3.scaleLinear()
      .domain(d3.extent(processedData.nodes, d => d.count))
      .range([10, 30]);

    const linkScale = d3.scaleLinear()
      .domain(d3.extent(processedData.links, d => d.deviceCount))
      .range([1, 8]);

    // Create force simulation
    const simulation = d3.forceSimulation(processedData.nodes)
      .force("link", d3.forceLink(processedData.links).id(d => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(d => nodeScale(d.count) + 5));

    // Create links
    const link = svg.append("g")
      .selectAll("line")
      .data(processedData.links)
      .enter().append("line")
      .attr("stroke", "#999")
      .attr("stroke-opacity", 0.6)
      .attr("stroke-width", d => linkScale(d.deviceCount));

    // Create nodes
    const node = svg.append("g")
      .selectAll("circle")
      .data(processedData.nodes)
      .enter().append("circle")
      .attr("r", d => nodeScale(d.count))
      .attr("fill", "#1976d2")
      .attr("stroke", "#fff")
      .attr("stroke-width", 2)
      .call(d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended));

    // Add labels
    const labels = svg.append("g")
      .selectAll("text")
      .data(processedData.nodes)
      .enter().append("text")
      .text(d => d.name.length > 15 ? d.name.substring(0, 15) + "..." : d.name)
      .attr("font-size", 10)
      .attr("font-family", "Arial")
      .attr("text-anchor", "middle")
      .attr("dy", ".35em")
      .attr("fill", "#fff")
      .style("pointer-events", "none");

    // Add tooltips
    node.append("title")
      .text(d => `AP: ${d.name}\nRecords: ${d.count}`);

    link.append("title")
      .text(d => `${d.source.id} → ${d.target.id}\nMovements: ${d.deviceCount}\nUnique Devices: ${d.uniqueDevices}`);

    // Update positions on simulation tick
    simulation.on("tick", () => {
      link
        .attr("x1", d => d.source.x)
        .attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x)
        .attr("y2", d => d.target.y);

      node
        .attr("cx", d => d.x)
        .attr("cy", d => d.y);

      labels
        .attr("x", d => d.x)
        .attr("y", d => d.y);
    });

    // Drag functions
    function dragstarted(event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [processedData]);

  if (!rawData || rawData.length === 0) {
    return (
      <div className="flex justify-center items-center h-full">
        <p>No data available for network flow visualization</p>
      </div>
    );
  }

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
          <p>Larger nodes indicate more activity, thicker lines show more device movements.</p>
          <p>Nodes can be dragged to rearrange the network diagram. Hover for details.</p>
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
              <strong>Flow Detection Rate:</strong> {networkStatistics.flowDetectionRate}%
            </div>
            {networkStatistics.mostActiveConnection.deviceCount > 0 && (
              <div className="col-span-2">
                <strong>Most Active Connection:</strong> {networkStatistics.mostActiveConnection.deviceCount} devices
                between {networkStatistics.mostActiveConnection.source} and {networkStatistics.mostActiveConnection.target}
              </div>
            )}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Note: Flow detection is based on device records with changing access points.
            A movement is detected when the same device appears at different access points in chronological order.
          </p>
        </div>
      )}
    </div>
  );
};

export default NetworkFlowDiagram;