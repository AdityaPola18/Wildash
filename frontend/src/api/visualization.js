// frontend/src/api/visualization.js
import api from './config';

const getVisualizationData = (endpoint, params) => {
  return api.get(`visualization/${endpoint}/`, { params });
};

export const getDailyCount = (sessionId, startDate, endDate) => {
  return getVisualizationData('temporal/daily_count', {
    session_id: sessionId,
    start_date: startDate,
    end_date: endDate
  });
};

export const getHourlyCount = (sessionId, date) => {
  return getVisualizationData('temporal/hourly_count', {
    session_id: sessionId,
    date: date
  });
};

export const getBuildingFlows = (sessionId, date) => {
  return getVisualizationData('spatial/building_flows', {
    session_id: sessionId,
    date: date
  });
};

export const getOdFlow = (sessionId, date) => {
  return getVisualizationData('network/od_flow', {
    session_id: sessionId,
    date: date
  });
};

export const getMapFlow = (sessionId, date) => {
  return getVisualizationData('map/flow', {
    session_id: sessionId,
    date: date
  });
};

export const getSessionOverview = (sessionId) => {
  return getVisualizationData('overview', {
    session_id: sessionId
  });
};