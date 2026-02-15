import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear auth and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Authentication API
export const authAPI = {
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getProfile: async () => {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },
};

// Leads API
export const leadsAPI = {
  getLeads: async (filters = {}) => {
    const response = await api.get('/leads', { params: filters });
    return response.data;
  },

  getHighValueLeads: async () => {
    const response = await api.get('/leads/high-value');
    return response.data;
  },

  getLead: async (id) => {
    const response = await api.get(`/leads/${id}`);
    return response.data;
  },

  createLead: async (leadData) => {
    const response = await api.post('/leads', leadData);
    return response.data;
  },

  updateLead: async (id, leadData) => {
    const response = await api.put(`/leads/${id}`, leadData);
    return response.data;
  },

  deleteLead: async (id) => {
    const response = await api.delete(`/leads/${id}`);
    return response.data;
  },
};

// Web Scraping API
export const scrapingAPI = {
  scrapeCompany: async (domain) => {
    const response = await api.post('/scraping/company', { domain });
    return response.data;
  },

  bulkScrape: async (domains) => {
    const response = await api.post('/scraping/bulk', { domains });
    return response.data;
  },

  getStatus: async () => {
    const response = await api.get('/scraping/status');
    return response.data;
  },
};

// Payment API
export const paymentAPI = {
  getPlans: async () => {
    const response = await api.get('/payments/plans');
    return response.data;
  },

  createCheckout: async (planId) => {
    const response = await api.post('/payments/create-checkout', { planId });
    return response.data;
  },

  getPortalUrl: async () => {
    const response = await api.post('/payments/customer-portal');
    return response.data;
  },
};

// Health Check API
export const healthAPI = {
  check: async () => {
    const response = await api.get('/health');
    return response.data;
  },
};

// Export the axios instance for custom requests
export { api };

export default {
  auth: authAPI,
  leads: leadsAPI,
  scraping: scrapingAPI,
  payment: paymentAPI,
  health: healthAPI,
};
