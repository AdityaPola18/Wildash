// frontend/src/api/visualization.js
import api from './config';

const getVisualizationData = (endpoint, params) => {
  return api.get(`visualization/${endpoint}/`, { params });
};

// Convert local datetime to specified timezone for backend
const convertTimeToTimezone = (datetimeLocal, timezone) => {
  if (!datetimeLocal || !timezone) return datetimeLocal;

  // Parse the datetime-local value (which is in user's local representation)
  const localDate = new Date(datetimeLocal);

  // Get timezone offset mapping
  const timezoneOffsets = {
    'EST': -5 * 60, // UTC-5 in minutes
    'EDT': -4 * 60, // UTC-4 in minutes
    'CST': -6 * 60, // UTC-6 in minutes
    'CDT': -5 * 60, // UTC-5 in minutes
    'PST': -8 * 60, // UTC-8 in minutes
    'PDT': -7 * 60, // UTC-7 in minutes
    'UTC': 0        // UTC in minutes
  };

  const offsetMinutes = timezoneOffsets[timezone] || -5; // Default to EST

  // Create a new date representing the time in the specified timezone
  // We want to interpret the datetime-local input as being in the specified timezone
  const timezoneDate = new Date(localDate.getTime() - (offsetMinutes * 60 * 1000));

  return timezoneDate.toISOString();
};

// Add filters to all API calls
const addFilters = (params, filters) => {
  const newParams = { ...params };

  if (filters.timeRange && filters.timeRange.start) {
    newParams.start_time = convertTimeToTimezone(filters.timeRange.start, filters.timezone);
  }
  if (filters.timeRange && filters.timeRange.end) {
    newParams.end_time = convertTimeToTimezone(filters.timeRange.end, filters.timezone);
  }
  if (filters.dayType && filters.dayType !== 'all') {
    newParams.day_type = filters.dayType;
  }
  if (filters.selectedAPs && filters.selectedAPs.size > 0) {
    newParams.selected_aps = Array.from(filters.selectedAPs).join(',');
  }
  if (filters.timezone) {
    newParams.timezone = filters.timezone;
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