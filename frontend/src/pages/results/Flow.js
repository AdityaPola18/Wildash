// frontend/src/pages/results/Flow.js
import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { getOdFlow } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert, Button } from '../../components';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// 修复Leaflet默认图标
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const Flow = ({ sessionId }) => {
  const [flowData, setFlowData] = useState({ nodes: [], links: [] });
  const [mapData, setMapData] = useState({ buildings: [], flows: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('network'); // 'network' or 'map'

  useEffect(() => {
    console.log('Flow useEffect, sessionId:', sessionId);

    if (!sessionId) {
      setError('No session ID provided');
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError('');

      // 获取网络图数据
      const res = await getOdFlow(sessionId); // 移除硬编码日期

      const nodes = res.data.nodes.map(node => ({
        id: node.id,
        name: node.label,
        symbolSize: 25,
      }));

      const links = res.data.edges.map(edge => ({
        source: edge.from,
        target: edge.to,
        value: edge.value,
        lineStyle: {
          width: Math.max(1, Math.log2(edge.value) * 2)
        }
      }));

      setFlowData({ nodes, links });

      // 模拟地图数据（实际应该从API获取）
      const mockMapData = {
        buildings: [
          { id: 'Building_A', name: 'Building A', lat: 35.227085, lng: -80.843155, flow: 15 },
          { id: 'Building_B', name: 'Building B', lat: 35.227185, lng: -80.843255, flow: 12 },
          { id: 'Building_C', name: 'Building C', lat: 35.227285, lng: -80.843355, flow: 8 }
        ],
        flows: [
          { from: 'Building_A', to: 'Building_B', value: 5,
            fromCoords: [35.227085, -80.843155], toCoords: [35.227185, -80.843255] },
          { from: 'Building_B', to: 'Building_C', value: 3,
            fromCoords: [35.227185, -80.843255], toCoords: [35.227285, -80.843355] }
        ]
      };

      setMapData(mockMapData);
      setLoading(false);
    };

    fetchData();
  }, [sessionId]);

  if (loading) return <div className="text-center p-4">Loading flow data...</div>;
  if (error) return <Alert message={error} type="error" />;

  const networkOptions = {
    title: { text: 'Building Flow Network' },
    tooltip: {
      formatter: (params) => {
        if (params.dataType === 'edge') {
          return `${params.data.source} → ${params.data.target}: ${params.data.value} flows`;
        }
        return params.name;
      }
    },
    series: [
      {
        type: 'graph',
        layout: 'force',
        data: flowData.nodes,
        links: flowData.links,
        roam: true,
        label: { show: true, position: 'right' },
        force: { repulsion: 150, edgeLength: 50 },
        edgeSymbol: ['none', 'arrow'],
        edgeSymbolSize: [4, 10],
        edgeLabel: {
          show: true,
          formatter: (params) => params.data.value,
          color: '#333',
          fontSize: 10
        }
      },
    ],
  };

  const renderNetworkView = () => (
    <div className="border rounded-lg shadow-sm">
      <ReactECharts option={networkOptions} style={{ height: '700px', width: '100%' }} />
    </div>
  );

  const renderMapView = () => (
    <div className="border rounded-lg shadow-sm" style={{ height: '700px' }}>
      <MapContainer
        center={[35.227185, -80.843255]}
        zoom={16}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* 建筑物标记 */}
        {mapData.buildings.map(building => (
          <Marker
            key={building.id}
            position={[building.lat, building.lng]}
          >
            <Popup>
              <div>
                <strong>{building.name}</strong><br/>
                Flow Activity: {building.flow}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* 流量线 */}
        {mapData.flows.map((flow, index) => (
          <Polyline
            key={index}
            positions={[flow.fromCoords, flow.toCoords]}
            color="red"
            weight={Math.max(2, flow.value)}
            opacity={0.7}
          >
            <Popup>
              {flow.from} → {flow.to}: {flow.value} flows
            </Popup>
          </Polyline>
        ))}
      </MapContainer>
    </div>
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Flow Analysis</h2>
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

      {flowData.nodes.length > 0 || mapData.buildings.length > 0 ? (
        viewMode === 'network' ? renderNetworkView() : renderMapView()
      ) : (
        <p>No flow data available for this session.</p>
      )}
    </div>
  );
};

export default Flow;