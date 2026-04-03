import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Gyms
export const getGyms = () => api.get('/gyms');
export const getGym = (id) => api.get(`/gyms/${id}`);
export const getGymStats = (id) => api.get(`/gyms/${id}/stats`);

// Members
export const getMembers = (params) => api.get('/members', { params });
export const getMember = (id) => api.get(`/members/${id}`);

// Checkins
export const getCheckins = (params) => api.get('/checkins', { params });
export const createCheckin = (data) => api.post('/checkins', data);
export const checkout = (id) => api.put(`/checkins/${id}/checkout`);
export const getOccupancy = (gymId) => api.get(`/checkins/occupancy/${gymId}`);

// Payments
export const getPayments = (params) => api.get('/payments', { params });

// Analytics
export const getRevenueHeatmap = (gymId) => api.get(`/analytics/revenue-heatmap/${gymId}`);
export const getMembershipDistribution = (gymId) => api.get(`/analytics/membership-distribution/${gymId}`);
export const getPeakHours = (gymId) => api.get(`/analytics/peak-hours/${gymId}`);
export const getRevenueVolatility = (gymId) => api.get(`/analytics/revenue-volatility/${gymId}`);
export const getChurnRisk = (gymId) => api.get(`/analytics/churn-risk/${gymId}`);

// Anomalies
export const getAnomalies = (params) => api.get('/anomalies', { params });
export const dismissAnomaly = (id) => api.put(`/anomalies/${id}/dismiss`);
export const resolveAnomaly = (id) => api.put(`/anomalies/${id}/resolve`);

export default api;
