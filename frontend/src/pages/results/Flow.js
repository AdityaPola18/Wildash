// frontend/src/pages/results/Flow.js
import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { getOdFlow, getMapFlow } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert, Button } from '../../components';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const Flow = ({ sessionId, filters, filtersApplied }) => {
  const [flowData, setFlowData] = useState({ nodes: [], links: [] });
  const [mapData, setMapData] = useState({ buildings: [], flows: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('network'); // 'network' or 'map'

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

        // Fetch network data for graph visualization
        const networkRes = await getOdFlow(sessionId, filters);

        const nodes = networkRes.data.nodes.map(node => ({
          id: node.id,
          name: node.label,
          symbolSize: 30,
        }));

        const links = networkRes.data.edges.map(edge => ({
          source: edge.from,
          target: edge.to,
          value: edge.value,
          lineStyle: {
            width: Math.max(1, Math.log2(edge.value + 1) * 2),
            color: '#3b82f6'
          }
        }));

        setFlowData({ nodes, links });

        // Fetch map data for geographical visualization
        const mapRes = await getMapFlow(sessionId, filters);
        setMapData(mapRes.data);

      } catch (err) {
        console.error('Error fetching flow data:', err);
        setError('Failed to load flow data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [sessionId, filtersApplied]); // Re-fetch when filters are applied

  if (loading) return <div className="text-center p-4">Loading flow data...</div>;
  if (error) return <Alert message={error} type="error" />;

  const networkOptions = {
    title: {
      text: 'Building Flow Network',
      left: 'center'
    },
    tooltip: {
      formatter: (params) => {
        if (params.dataType === 'edge') {
          return `${params.data.source} → ${params.data.target}<br/>Flow: ${params.data.value}`;
        }
        return `Building: ${params.name}`;
      }
    },
    series: [
      {
        type: 'graph',
        layout: 'force',
        data: flowData.nodes,
        links: flowData.links,
        roam: true,
        label: {
          show: true,
          position: 'right',
          fontSize: 10
        },
        force: {
          repulsion: 200,
          edgeLength: 80
        },
        edgeSymbol: ['none', 'arrow'],
        edgeSymbolSize: [4, 8],
        edgeLabel: {
          show: true,
          formatter: (params) => params.data.value,
          color: '#666',
          fontSize: 8
        }
      },
    ],
    animationDuration: 1000,
    animationEasingUpdate: 'quinticInOut'
  };

  const renderNetworkView = () => (
    <div className="border rounded-lg shadow-sm bg-white">
      <div className="p-4 border-b">
        <h3 className="text-lg font-semibold">Network Flow Diagram</h3>
        <p className="text-sm text-gray-600">
          Showing flow connections between buildings. Arrow thickness indicates flow volume.
        </p>
      </div>
      <ReactECharts
        option={networkOptions}
        style={{ height: '600px', width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  );

  const renderMapView = () => {
    if (!mapData.buildings || mapData.buildings.length === 0) {
      return (
        <div className="border rounded-lg shadow-sm bg-white p-8 text-center">
          <h3 className="text-lg font-semibold mb-2">Map View</h3>
          <p className="text-gray-600">No building coordinates available for map visualization.</p>
        </div>
      );
    }

    // Calculate map center based on building locations
    const avgLat = mapData.buildings.reduce((sum, b) => sum + b.lat, 0) / mapData.buildings.length;
    const avgLng = mapData.buildings.reduce((sum, b) => sum + b.lng, 0) / mapData.buildings.length;

    return (
      <div className="border rounded-lg shadow-sm bg-white">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold">Geographical Flow Map</h3>
          <p className="text-sm text-gray-600">
            Building locations with flow connections. Marker size indicates activity level.
          </p>
        </div>
        <div style={{ height: '600px' }}>
          <MapContainer
            center={[avgLat, avgLng]}
            zoom={15}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Building markers */}
            {mapData.buildings.map(building => (
              <Marker
                key={building.id}
                position={[building.lat, building.lng]}
              >
                <Popup>
                  <div>
                    <strong>{building.name}</strong><br/>
                    Activity Count: {building.flow}<br/>
                    Coordinates: {building.lat.toFixed(6)}, {building.lng.toFixed(6)}
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Flow lines */}
            {mapData.flows && mapData.flows.map((flow, index) => (
              <Polyline
                key={index}
                positions={[flow.fromCoords, flow.toCoords]}
                color="#3b82f6"
                weight={Math.max(2, Math.log2(flow.value + 1) * 2)}
                opacity={0.7}
              >
                <Popup>
                  <div>
                    <strong>Flow Connection</strong><br/>
                    From: {flow.from}<br/>
                    To: {flow.to}<br/>
                    Volume: {flow.value}
                  </div>
                </Popup>
              </Polyline>
            ))}
          </MapContainer>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold">Flow Analysis</h2>
          <p className="text-gray-600">Analyze movement patterns between buildings</p>
        </div>
        <div className="flex space-x-2">
          <Button
            variant={viewMode === 'network' ? 'primary' : 'outline'}
            onClick={() => setViewMode('network')}
          >
            Network View
          </Button>
          <Button
            variant={viewMode === 'map' ? 'primary' : 'outline'}
            onClick={() => setViewMode('map')}
          >
            Map View
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {/* Statistics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="text-sm text-blue-600">Total Buildings</div>
            <div className="text-2xl font-bold text-blue-900">
              {flowData.nodes.length}
            </div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="text-sm text-green-600">Flow Connections</div>
            <div className="text-2xl font-bold text-green-900">
              {flowData.links.length}
            </div>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="text-sm text-purple-600">Buildings with Coordinates</div>
            <div className="text-2xl font-bold text-purple-900">
              {mapData.buildings ? mapData.buildings.length : 0}
            </div>
          </div>
        </div>

        {/* Main Visualization */}
        {flowData.nodes.length > 0 ? (
          viewMode === 'network' ? renderNetworkView() : renderMapView()
        ) : (
          <div className="border rounded-lg shadow-sm bg-white p-8 text-center">
            <h3 className="text-lg font-semibold mb-2">No Flow Data</h3>
            <p className="text-gray-600">No flow data available for this session.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Flow;