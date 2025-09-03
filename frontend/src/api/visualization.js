// frontend/src/api/visualization.js
import api from './config';

const getVisualizationData = (endpoint, params) => {
  return api.get(`visualization/${endpoint}/`, { params });
};

// Add filters to all API calls
const addFilters = (params, filters) => {
  const newParams = { ...params };

  if (filters.timeRange && filters.timeRange.start) {
    // Convert datetime-local format to backend expected format
    const startDate = new Date(filters.timeRange.start);
    newParams.start_time = startDate.toISOString();
  }
  if (filters.timeRange && filters.timeRange.end) {
    const endDate = new Date(filters.timeRange.end);
    newParams.end_time = endDate.toISOString();
  }
  if (filters.dayType && filters.dayType !== 'all') {
    newParams.day_type = filters.dayType;
  }
  if (filters.selectedAPs && filters.selectedAPs.size > 0) {
    newParams.selected_aps = Array.from(filters.selectedAPs).join(',');
  }

  return newParams;
};

export const getDailyCount = (sessionId, filters = {}, startDate, endDate) => {
  const params = addFilters({
    session_id: sessionId,
    start_date: startDate,
    end_date: endDate
  }, filters);
  return getVisualizationData('temporal/daily_count', params);
};

export const getHourlyCount = (sessionId, filters = {}, date, includeBuildings = true) => {
  const params = addFilters({
    session_id: sessionId,
    date: date,
    include_buildings: includeBuildings
  }, filters);
  return getVisualizationData('temporal/hourly_count', params);
};

export const getBuildingFlows = (sessionId, filters = {}, date) => {
  const params = addFilters({
    session_id: sessionId,
    date: date
  }, filters);
  return getVisualizationData('spatial/building_flows', params);
};

export const getOdFlow = (sessionId, filters = {}, date) => {
  const params = addFilters({
    session_id: sessionId,
    date: date
  }, filters);
  return getVisualizationData('network/od_flow', params);
};

export const getMapFlow = (sessionId, filters = {}, date) => {
  const params = addFilters({
    session_id: sessionId,
    date: date
  }, filters);
  return getVisualizationData('map/flow', params);
};

export const getSessionOverview = (sessionId, filters = {}) => {
  const params = addFilters({
    session_id: sessionId
  }, filters);
  return getVisualizationData('overview', params);
};

export const getAvailableAPs = (sessionId) => {
  return getVisualizationData('available_aps', {
    session_id: sessionId
  });
};

export const getTopAPs = (sessionId, filters = {}, date) => {
  const params = addFilters({
    session_id: sessionId,
    date: date
  }, filters);
  return getVisualizationData('spatial/top_aps', params);
};

export const getHourlyHeatmap = (sessionId, filters = {}, date) => {
  const params = addFilters({
    session_id: sessionId,
    date: date
  }, filters);
  return getVisualizationData('spatial/hourly_heatmap', params);
};