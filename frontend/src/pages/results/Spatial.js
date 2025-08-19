// frontend/src/pages/results/Spatial.js
import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { getBuildingFlows } from '../../api/visualization';
// Import the standardized Alert component.
import { Alert } from '../../components';

const Spatial = () => {
  const { sessionId } = useOutletContext();
  const [flowData, setFlowData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (sessionId) {
      const fetchData = async () => {
        try {
          setLoading(true);
          setError('');
          const res = await getBuildingFlows(sessionId, '2021-09-01');
          const sortedData = res.data.sort((a, b) => a.hour - b.hour || a.building.localeCompare(b.building));
          setFlowData(sortedData);
        } catch (err) {
          console.error("Failed to fetch spatial data:", err);
          // Set a user-friendly error message.
          setError(err.response?.data?.error || 'Could not load spatial data.');
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [sessionId]);

  const renderTable = () => (
    <div className="overflow-x-auto mt-4 border rounded-lg shadow-sm">
      <table className="min-w-full bg-white">
        <thead className="bg-gray-50">
          <tr>
            <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hour</th>
            <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Building</th>
            <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Inflow</th>
            <th className="py-3 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Outflow</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {flowData.map((row, index) => (
            <tr key={index} className="hover:bg-gray-50">
              <td className="py-3 px-4 whitespace-nowrap">{row.hour}:00</td>
              <td className="py-3 px-4 whitespace-nowrap font-medium text-gray-900">{row.building}</td>
              <td className="py-3 px-4 whitespace-nowrap">{row.inflow}</td>
              <td className="py-3 px-4 whitespace-nowrap">{row.outflow}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (loading) return <div className="text-center p-4">Loading spatial data...</div>;

  // --- MODIFIED ERROR DISPLAY ---
  if (error) return <Alert message={error} type="error" />;

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Spatial Analysis (Building Flows on 2021-09-01)</h2>
      {flowData.length > 0 ? (
        renderTable()
      ) : (
        <p>No spatial flow data available for this session.</p>
      )}
    </div>
  );
};

export default Spatial;