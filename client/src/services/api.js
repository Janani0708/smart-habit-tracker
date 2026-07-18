import axios from 'axios';

// VITE_API_URL is set per-environment: unset in local dev (falls back to
// localhost:5000), and set to the deployed backend's URL in production
// (e.g. https://your-backend.onrender.com/api) via the hosting platform's
// environment variable settings. Vite only exposes env vars prefixed with
// VITE_ to client code — this is a security boundary, not a naming quirk.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
export const parseHabit = (text) => api.post('/habits/parse', { text });
export const getWeeklyInsight = (refresh = false) =>
  api.get(`/insights/weekly${refresh ? '?refresh=true' : ''}`);