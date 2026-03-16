import axios from 'axios';

const API_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

export const healthCheck = async () => {
  const response = await api.get('/api/health');
  return response.data;
};

// Accessibility Audit endpoints
export const getAudits = async () => {
  const response = await api.get('/api/accessibility-audits');
  return response.data;
};

export const getAudit = async (id: string) => {
  const response = await api.get(`/api/accessibility-audit/${id}`);
  return response.data;
};

export const deleteAudit = async (id: string) => {
  await api.delete(`/api/accessibility-audit/${id}`);
};

export const getAnalytics = async () => {
  const response = await api.get('/api/analytics');
  return response.data;
};