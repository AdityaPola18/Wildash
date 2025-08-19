export const cn = (...classes) => {
  return classes.filter(Boolean).join(' ');
};

export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatTime = (date) => {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const processTimeData = (data) => {
  const hourlyData = {};

  data.forEach(record => {
    const hour = new Date(record.timestamp).getHours();
    if (!hourlyData[hour]) {
      hourlyData[hour] = { hour, connections: 0, disconnections: 0 };
    }

    if (record.action_type?.includes('connect')) {
      hourlyData[hour].connections++;
    } else {
      hourlyData[hour].disconnections++;
    }
  });

  return Object.values(hourlyData).sort((a, b) => a.hour - b.hour);
};

export const processApData = (data) => {
  const apData = {};

  data.forEach(record => {
    if (!apData[record.ap_id]) {
      apData[record.ap_id] = {
        name: record.ap_id,
        connections: 0,
        disconnections: 0,
        total: 0,
      };
    }

    if (record.action_type?.includes('connect')) {
      apData[record.ap_id].connections++;
    } else {
      apData[record.ap_id].disconnections++;
    }
    apData[record.ap_id].total++;
  });

  return Object.values(apData);
};

export const processNetworkData = (data) => {
  if (!data || data.length === 0) {
    return { nodes: [], links: [] };
  }

  const apMap = new Map();
  const linkMap = new Map();
  const deviceLastAP = {};

  const sortedData = [...data].sort((a, b) =>
    new Date(a.timestamp) - new Date(b.timestamp)
  );

  sortedData.forEach(record => {
    if (!apMap.has(record.ap_id)) {
      apMap.set(record.ap_id, {
        id: record.ap_id,
        name: record.ap_id,
        count: 0
      });
    }
    apMap.get(record.ap_id).count++;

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
};

export const calculateStats = (data) => {
  const stats = {
    totalRecords: data?.core?.length || 0,
    uniqueDevices: new Set(data?.core?.map(r => r.device_id)).size || 0,
    uniqueAPs: new Set(data?.core?.map(r => r.ap_id)).size || 0,
    geoLocations: data?.geo?.length || 0,
    timeRange: null,
  };

  if (data?.core?.length > 0) {
    const timestamps = data.core.map(r => new Date(r.timestamp)).sort();
    stats.timeRange = {
      start: timestamps[0],
      end: timestamps[timestamps.length - 1],
    };
  }

  return stats;
};