// src/components/visualizations/NetworkFlow.js
import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';

export const NetworkFlow = ({ data }) => {
  const svgRef = useRef(null);

  // Process data to create nodes and links
  const graphData = useMemo(() => {
    if (!data || data.length === 0) {
      return { nodes: [], links: [] };
    }

    // Track AP nodes and device movements
    const apMap = new Map();
    const linkMap = new Map();
    const deviceLastAP = {};

    // Sort by timestamp to track movements
    const sortedData = [...data].sort((a, b) =>
      new Date(a.timestamp) - new Date(b.timestamp)
    );

    // Build nodes from unique APs
    sortedData.forEach(record => {
      if (!apMap.has(record.ap_id)) {
        apMap.set(record.ap_id, {
          id: record.ap_id,
          name: record.ap_id,
          count: 0
        });
      }
      apMap.get(record.ap_id).count++;

      // Track device movements between APs
      const deviceId = record.device_id;
      const currentAP = record.ap_id;

      if (deviceLastAP[deviceId] && deviceLastAP[deviceId] !== currentAP) {
        const linkKey = `${deviceLastAP[deviceId]}->${currentAP}`;

        if (!linkMap.has(linkKey)) {
          linkMap.set(linkKey, {
            source: deviceLastAP[deviceId],
            target: currentAP,
            value: 0
          });
        }
        linkMap.get(linkKey).value++;
      }

      deviceLastAP[deviceId] = currentAP;
    });

    return {
      nodes: Array.from(apMap.values()),
      links: Array.from(linkMap.values())
    };
  }, [data]);

  useEffect(() => {
    if (!svgRef.current || graphData.nodes.length === 0) return;

    // Clear previous content
    d3.select(svgRef.current).selectAll('*').remove();

    // Setup dimensions
    const width = 800;
    const height = 600;

    const svg = d3.select(svgRef.current)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet');

    // Create scales
    const nodeScale = d3.scaleLinear()
      .domain([0, d3.max(graphData.nodes, d => d.count)])
      .range([5, 20]);

    const linkScale = d3.scaleLinear()
      .domain([0, d3.max(graphData.links, d => d.value)])
      .range([1, 6]);

    // Create force simulation
    const simulation = d3.forceSimulation(graphData.nodes)
      .force('link', d3.forceLink(graphData.links)
        .id(d => d.id)
        .distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(d => nodeScale(d.count) + 10));

    // Add arrow markers for directed edges
    svg.append('defs').selectAll('marker')
      .data(['arrow'])
      .enter().append('marker')
      .attr('id', 'arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 15)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#999');

    // Add links
    const link = svg.append('g')
      .selectAll('line')
      .data(graphData.links)
      .enter().append('line')
      .attr('stroke', '#999')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', d => linkScale(d.value))
      .attr('marker-end', 'url(#arrow)');

    // Add nodes
    const node = svg.append('g')
      .selectAll('circle')
      .data(graphData.nodes)
      .enter().append('circle')
      .attr('r', d => nodeScale(d.count))
      .attr('fill', '#3b82f6')
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer');

    // Add labels
    const label = svg.append('g')
      .selectAll('text')
      .data(graphData.nodes)
      .enter().append('text')
      .text(d => d.name.length > 10 ? d.name.substring(0, 10) + '...' : d.name)
      .attr('font-size', 10)
      .attr('dx', 12)
      .attr('dy', 4);

    // Add drag behavior
    node.call(d3.drag()
      .on('start', dragstarted)
      .on('drag', dragged)
      .on('end', dragended));

    // Add tooltips
    node.append('title')
      .text(d => `${d.name}\nActivity: ${d.count} events`);

    link.append('title')
      .text(d => `${d.source.id || d.source} → ${d.target.id || d.target}\nMovements: ${d.value}`);

    // Update positions on tick
    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      node
        .attr('cx', d => d.x)
        .attr('cy', d => d.y);

      label
        .attr('x', d => d.x)
        .attr('y', d => d.y);
    });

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

    // Cleanup on unmount
    return () => {
      simulation.stop();
    };
  }, [graphData]);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        No network data available
      </div>
    );
  }

  // Calculate statistics
  const stats = {
    totalMovements: graphData.links.reduce((sum, link) => sum + link.value, 0),
    activeAPs: graphData.nodes.length,
    maxFlow: Math.max(...graphData.links.map(l => l.value), 0)
  };

  return (
    <div className="space-y-4">
      {/* Statistics Bar */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-50 p-3 rounded">
          <div className="text-sm text-gray-600">Total Movements</div>
          <div className="text-xl font-semibold">{stats.totalMovements}</div>
        </div>
        <div className="bg-gray-50 p-3 rounded">
          <div className="text-sm text-gray-600">Active APs</div>
          <div className="text-xl font-semibold">{stats.activeAPs}</div>
        </div>
        <div className="bg-gray-50 p-3 rounded">
          <div className="text-sm text-gray-600">Max Flow</div>
          <div className="text-xl font-semibold">{stats.maxFlow}</div>
        </div>
      </div>

      {/* Network Diagram */}
      <div className="bg-white rounded-lg p-4">
        <svg ref={svgRef} className="w-full h-full" />
      </div>

      {/* Legend */}
      <div className="text-sm text-gray-600">
        <p>• Node size represents activity level at each access point</p>
        <p>• Arrow thickness shows the number of device movements between APs</p>
        <p>• Drag nodes to rearrange the network layout</p>
      </div>
    </div>
  );
};