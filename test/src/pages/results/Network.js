import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import * as d3 from 'd3';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, Button } from '../../components';
import { processNetworkData } from '../../utils';

// Fix Leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const ViewToggle = ({ viewMode, onViewChange }) => (
  <div className="flex space-x-2 mb-4">
    <Button
      variant={viewMode === 'map' ? 'primary' : 'outline'}
      onClick={() => onViewChange('map')}
      size="sm"
    >
      🗺️ Map View
    </Button>
    <Button
      variant={viewMode === 'network' ? 'primary' : 'outline'}
      onClick={() => onViewChange('network')}
      size="sm"
    >
      🔗 Network View
    </Button>
  </div>
);

const MapView = ({ data }) => {
  const { markers, center, bounds } = useMemo(() => {
    if (!data?.geo || data.geo.length === 0) {
      return {
        markers: [],
        center: [35.2271, -80.8431],
        bounds: null,
      };
    }

    const markers = [];
    const coordinates = [];

    data.geo.forEach(item => {
      if (item.ap_coordinate) {
        const [lat, lng] = item.ap_coordinate.split(',').map(Number);
        if (!isNaN(lat) && !isNaN(lng)) {
          // Calculate activity for this AP
          const apActivity = data.core?.filter(record => record.ap_id === item.ap_id).length || 0;

          markers.push({
            id: item.ap_id,
            position: [lat, lng],
            name: item.ap_id,
            type: item.location_geo_type,
            feature: item.location_feature,
            activity: apActivity,
          });
          coordinates.push([lat, lng]);
        }
      }
    });

    let center = [35.2271, -80.8431];
    let bounds = null;

    if (coordinates.length > 0) {
      const lats = coordinates.map(c => c[0]);
      const lngs = coordinates.map(c => c[1]);
      center = [
        (Math.min(...lats) + Math.max(...lats)) / 2,
        (Math.min(...lngs) + Math.max(...lngs)) / 2,
      ];
      bounds = [[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]];
    }

    return { markers, center, bounds };
  }, [data]);

  if (!data?.geo || data.geo.length === 0) {
    return (
      <div className="h-96 flex items-center justify-center bg-gray-100 rounded-lg">
        <div className="text-center text-gray-500">
          <p>No geographic data available</p>
          <p className="text-sm">Upload geographic data to view AP locations</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-96 rounded-lg overflow-hidden">
      <MapContainer
        center={center}
        zoom={13}
        bounds={bounds}
        className="h-full w-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        {markers.map(marker => (
          <Marker key={marker.id} position={marker.position}>
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">{marker.name}</p>
                <p>Type: {marker.type}</p>
                <p>Feature: {marker.feature}</p>
                <p>Activity: {marker.activity} events</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

const NetworkFlow = ({ data }) => {
  const svgRef = useRef(null);
  const graphData = useMemo(() => processNetworkData(data?.core), [data]);

  useEffect(() => {
    if (!svgRef.current || graphData.nodes.length === 0) return;

    d3.select(svgRef.current).selectAll('*').remove();

    const width = 800;
    const height = 400;

    const svg = d3.select(svgRef.current)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet');

    const nodeScale = d3.scaleLinear()
      .domain([0, d3.max(graphData.nodes, d => d.count)])
      .range([5, 20]);

    const linkScale = d3.scaleLinear()
      .domain([0, d3.max(graphData.links, d => d.value)])
      .range([1, 6]);

    const simulation = d3.forceSimulation(graphData.nodes)
      .force('link', d3.forceLink(graphData.links)
        .id(d => d.id)
        .distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(d => nodeScale(d.count) + 10));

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

    const link = svg.append('g')
      .selectAll('line')
      .data(graphData.links)
      .enter().append('line')
      .attr('stroke', '#999')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', d => linkScale(d.value))
      .attr('marker-end', 'url(#arrow)');

    const node = svg.append('g')
      .selectAll('circle')
      .data(graphData.nodes)
      .enter().append('circle')
      .attr('r', d => nodeScale(d.count))
      .attr('fill', '#3b82f6')
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer');

    const label = svg.append('g')
      .selectAll('text')
      .data(graphData.nodes)
      .enter().append('text')
      .text(d => d.name.length > 10 ? d.name.substring(0, 10) + '...' : d.name)
      .attr('font-size', 10)
      .attr('dx', 12)
      .attr('dy', 4);

    node.call(d3.drag()
      .on('start', dragstarted)
      .on('drag', dragged)
      .on('end', dragended));

    node.append('title')
      .text(d => `${d.name}\nActivity: ${d.count} events`);

    link.append('title')
      .text(d => `${d.source.id || d.source} → ${d.target.id || d.target}\nMovements: ${d.value}`);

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

    return () => {
      simulation.stop();
    };
  }, [graphData]);

  if (!data?.core || data.core.length === 0) {
    return (
      <div className="h-96 flex items-center justify-center bg-gray-100 rounded-lg">
        <div className="text-center text-gray-500">
          <p>No network data available</p>
          <p className="text-sm">Upload WiFi log data to view device movements</p>
        </div>
      </div>
    );
  }

  const stats = {
    totalMovements: graphData.links.reduce((sum, link) => sum + link.value, 0),
    activeAPs: graphData.nodes.length,
    maxFlow: Math.max(...graphData.links.map(l => l.value), 0)
  };

  return (
    <div className="space-y-4">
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

      <div className="bg-white rounded-lg p-4">
        <svg ref={svgRef} className="w-full h-96" />
      </div>

      <div className="text-sm text-gray-600">
        <p>• Node size represents activity level at each access point</p>
        <p>• Arrow thickness shows device movements between APs</p>
        <p>• Drag nodes to rearrange the layout</p>
      </div>
    </div>
  );
};

export const Network = ({ data }) => {
  const [viewMode, setViewMode] = useState('map');

  return (
    <div className="space-y-4">
      <ViewToggle viewMode={viewMode} onViewChange={setViewMode} />

      <Card>
        <h3 className="text-lg font-semibold mb-4">
          {viewMode === 'map' ? 'Geographic Network View' : 'Abstract Network Flow'}
        </h3>
        {viewMode === 'map' ? (
          <MapView data={data} />
        ) : (
          <NetworkFlow data={data} />
        )}
      </Card>
    </div>
  );
};