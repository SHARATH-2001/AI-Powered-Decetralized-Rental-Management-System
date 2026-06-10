import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (data) => api.post('/login', { email: data.username, password: data.password }),
  register: (data) => api.post('/register', { name: data.username, email: data.email, password: data.password, role: data.role }),
  me: () => api.get('/me'),
};

export const propertyAPI = {
  list: (availableOnly = false) => api.get(`/property?available_only=${availableOnly}`),
  mine: () => api.get('/property/mine'),
  create: (data) => api.post('/property', data),
  getById: (id) => api.get(`/property/${id}`),
  toggleAvailability: (id) => api.put(`/property/${id}/toggle`),
  delete: (id) => api.delete(`/property/${id}`),
};

export const rentalAPI = {
  apply: (data) => api.post('/rental/apply', data),
  myApplications: () => api.get('/rental/my-applications'),
  incomingRequests: () => api.get('/rental/incoming-requests'),
  approve: (data) => api.post('/rental/approve', data),
  payRent: (data) => api.post('/rental/pay-rent', data),
  terminate: (id) => api.post(`/rental/${id}/terminate`),
};

export const aiAPI = {
  score: (data) => api.post('/ai/score', data),
};

export default api;
