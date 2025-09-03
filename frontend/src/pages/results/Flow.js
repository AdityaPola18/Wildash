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
  const [viewMode, setViewMode] = useState('map');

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

        const networkRes = await getOdFlow(sessionId, filters);

        const maxValue = networkRes.data.edges.length > 0
          ? Math.max(...networkRes.data.edges.map(e => e.value))
          : 1;

        const nodes = networkRes.data.nodes.map(node => ({
          id: node.id,
          name: node.label,
          symbolSize: 12,
          itemStyle: {
            color: '#3b82f6'
          }
        }));

        const addBidirectionalInfo = (edges) => {
          const flowMap = new Map();
          
          edges.forEach(edge => {
            const key = `${edge.from}-${edge.to}`;
            flowMap.set(key, edge.value);
          });
          
          return edges.map(edge => {
            const width = Math.min(10, Math.max(1, (edge.value / maxValue) * 10));
            const arrowSize = Math.max(width * 1.5, 8);
            const reverseKey = `${edge.to}-${edge.from}`;
            const reverseValue = flowMap.get(reverseKey) || 0;
            
            return {
              source: edge.from,
              target: edge.to,
              value: edge.value,
              reverseValue: reverseValue,
              symbol: ['none', 'triangle'],
              symbolSize: [0, arrowSize],
              lineStyle: {
                width,
                color: `rgba(59, 130, 246, ${0.3 + (edge.value / maxValue) * 0.7})`,
              }
            };
          });
        };

        const links = addBidirectionalInfo(networkRes.data.edges);

        setFlowData({ nodes, links });

        const mapRes = await getMapFlow(sessionId, filters);
        setMapData(mapRes.data);

      } catch (err) {
        setError('Failed to load flow data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [sessionId, filters, filtersApplied]);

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
          const data = params.data;
          return `<strong>${data.source} ↔ ${data.target}</strong><br/>` +
                 `${data.source} → ${data.target}: ${data.value}<br/>` +
                 `${data.target} → ${data.source}: ${data.reverseValue}`;
        }
        return `Building: ${params.name}`;
      }
    },
    toolbox: {
      feature: {
        dataZoom: {
          yAxisIndex: false
        },
        restore: {},
        saveAsImage: {}
      }
    },
    series: [
      {
        type: 'graph',
        layout: 'circular',
        circular: {
          rotateLabel: true
        },
        data: flowData.nodes,
        links: flowData.links,
        roam: true,
        draggable: true,
        focusNodeAdjacency: true,
        label: {
          show: true,
          position: 'right',
          fontSize: 10,
          formatter: '{b}'
        },
        labelLayout: {
          hideOverlap: true
        },
        edgeSymbol: ['none', 'triangle'],
        edgeSymbolSize: [0, 8],
        edgeLabel: {
          show: false
        },
        emphasis: {
          focus: 'adjacency',
          itemStyle: {
            color: '#1d4ed8',
            shadowBlur: 6,
            shadowColor: 'rgba(29, 78, 216, 0.4)'
          },
          lineStyle: {
            opacity: 0.9,
            color: 'rgba(29, 78, 216, 0.8)'
          },
          blurScope: 'coordinateSystem'
        }
      },
    ],
    animationDuration: 1500,
    animationEasingUpdate: 'quinticInOut'
  };

  const renderNetworkView = () => (
    <div className="border rounded-lg shadow-sm bg-white">
      <ReactECharts
        option={networkOptions}
        style={{ height: '600px', width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
      <p className="text-sm text-gray-500 text-center py-2">
        Drag to pan, scroll to zoom. Hover over nodes and edges for details.
      </p>
    </div>
  );

  const renderMapView = () => {
    if (!mapData.buildings || mapData.buildings.length === 0) {
      return (
        <div className="border rounded-lg shadow-sm bg-white p-8 text-center">
          <p className="text-gray-600">No building coordinates available for map visualization.</p>
        </div>
      );
    }

    const avgLat = mapData.buildings.reduce((sum, b) => sum + b.lat, 0) / mapData.buildings.length;
    const avgLng = mapData.buildings.reduce((sum, b) => sum + b.lng, 0) / mapData.buildings.length;

    const maxFlow = mapData.flows && mapData.flows.length > 0
      ? Math.max(...mapData.flows.map(f => f.value))
      : 1;

    return (
      <div className="border rounded-lg shadow-sm bg-white">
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

            {mapData.flows && mapData.flows.map((flow, index) => {
              const normalizedValue = flow.value / maxFlow;
              const weight = Math.max(1, Math.min(12, normalizedValue * 12));
              const opacity = 0.3 + normalizedValue * 0.5;

              return (
                <Polyline
                  key={index}
                  positions={[flow.fromCoords, flow.toCoords]}
                  color="#3b82f6"
                  weight={weight}
                  opacity={opacity}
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
              );
            })}
          </MapContainer>
        </div>
        {mapData.flows && mapData.flows.length > 0 && (
          <p className="text-sm text-gray-500 text-center py-2">
            Flow lines: thicker lines indicate higher movement volume (max: {maxFlow})
          </p>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold">Flow Analysis</h2>
          <p className="text-gray-600">Movement patterns between buildings</p>
        </div>
        <div className="flex space-x-2">
          <Button
            variant={viewMode === 'map' ? 'primary' : 'outline'}
            onClick={() => setViewMode('map')}
          >
            Map View
          </Button>
          <Button
            variant={viewMode === 'network' ? 'primary' : 'outline'}
            onClick={() => setViewMode('network')}
          >
            Network View
          </Button>
        </div>
      </div>

      <div>
        {flowData.nodes.length > 0 ? (
          viewMode === 'map' ? renderMapView() : renderNetworkView()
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