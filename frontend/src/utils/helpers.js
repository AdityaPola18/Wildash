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