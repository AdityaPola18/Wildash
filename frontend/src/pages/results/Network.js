// frontend/src/pages/results/Network.js
import React, { useEffect, useState } from 'react';
import { getOdFlow } from '../../api/visualization';
import ReactECharts from 'echarts-for-react';
import { Alert } from '../../components';

const Network = ({ sessionId }) => {
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    console.log('Network useEffect, sessionId:', sessionId);

    if (!sessionId) {
      setError('No session ID provided');
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError('');

      const res = await getOdFlow(sessionId, '2021-09-01');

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

      setGraphData({ nodes, links });
      setLoading(false);
    };

    fetchData();
  }, [sessionId]);

  if (loading) return <div className="text-center p-4">Loading network data...</div>;
  if (error) return <Alert message={error} type="error" />;

  const options = {
    title: { text: 'Building OD Flow Network' },
    tooltip: {
      formatter: (params) => {
        if (params.dataType === 'edge') {
          return `${params.data.source} → ${params.data.target}: ${params.data.value}`;
        }
        return params.name;
      }
    },
    series: [
      {
        type: 'graph',
        layout: 'force',
        data: graphData.nodes,
        links: graphData.links,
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

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Network Analysis (OD Flow on 2021-09-01)</h2>
      {graphData.nodes.length > 0 ? (
        <div className="border rounded-lg shadow-sm">
          <ReactECharts option={options} style={{ height: '700px', width: '100%' }} />
        </div>
      ) : (
        <p>No network data available for this session.</p>
      )}
    </div>
  );
};

export default Network;