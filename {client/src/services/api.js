const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Helper function to handle API responses
const handleResponse = async (response) => {
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }
  
  return data;
};

// Helper function to get auth token
const getAuthToken = () => {
  return localStorage.getItem('token');
};

// Helper function to create headers
const createHeaders = (includeAuth = true) => {
  const headers = {
    'Content-Type': 'application/json',
  };
  
  if (includeAuth) {
    const token = getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  
  return headers;
};

// Authentication API
export const authAPI = {
  register: async (userData) => {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: createHeaders(false),
      body: JSON.stringify(userData),
    });
    return handleResponse(response);
  },

  login: async (credentials) => {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: createHeaders(false),
      body: JSON.stringify(credentials),
    });
    const data = await handleResponse(response);
    
    // Store token in localStorage
    if (data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    
    return data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getProfile: async () => {
    const response = await fetch(`${API_URL}/auth/profile`, {
      method: 'GET',
      headers: createHeaders(true),
    });
    return handleResponse(response);
  },

  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated: () => {
    return !!getAuthToken();
  },
};

// Leads API
export const leadsAPI = {
  // Get all leads with optional filters
  getLeads: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    if (filters.classification) queryParams.append('classification', filters.classification);
    if (filters.priority) queryParams.append('priority', filters.priority);
    if (filters.page) queryParams.append('page', filters.page);
    if (filters.limit) queryParams.append('limit', filters.limit);
    
    const url = `${API_URL}/leads${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: createHeaders(true),
    });
    return handleResponse(response);
  },

  // Get high-value leads only
  getHighValueLeads: async () => {
    const response = await fetch(`${API_URL}/leads/high-value`, {
      method: 'GET',
      headers: createHeaders(true),
    });
    return handleResponse(response);
  },

  // Get a single lead by ID
  getLead: async (id) => {
    const response = await fetch(`${API_URL}/leads/${id}`, {
      method: 'GET',
      headers: createHeaders(true),
    });
    return handleResponse(response);
  },

  // Create a new lead
  createLead: async (leadData) => {
    const response = await fetch(`${API_URL}/leads`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify(leadData),
    });
    return handleResponse(response);
  },

  // Update a lead
  updateLead: async (id, leadData) => {
    const response = await fetch(`${API_URL}/leads/${id}`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify(leadData),
    });
    return handleResponse(response);
  },

  // Delete a lead
  deleteLead: async (id) => {
    const response = await fetch(`${API_URL}/leads/${id}`, {
      method: 'DELETE',
      headers: createHeaders(true),
    });
    return handleResponse(response);
  },
};

// Web Scraping API
export const scrapingAPI = {
  // Scrape a single company
  scrapeCompany: async (domain) => {
    const response = await fetch(`${API_URL}/scraping/company`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify({ domain }),
    });
    return handleResponse(response);
  },

  // Bulk scrape multiple companies
  bulkScrape: async (domains) => {
    const response = await fetch(`${API_URL}/scraping/bulk`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify({ domains }),
    });
    return handleResponse(response);
  },

  // Get scraping service status
  getStatus: async () => {
    const response = await fetch(`${API_URL}/scraping/status`, {
      method: 'GET',
      headers: createHeaders(true),
    });
    return handleResponse(response);
  },
};

// Payment API
export const paymentAPI = {
  // Get available pricing plans
  getPlans: async () => {
    const response = await fetch(`${API_URL}/payments/plans`, {
      method: 'GET',
      headers: createHeaders(false),
    });
    return handleResponse(response);
  },

  // Create checkout session
  createCheckout: async (planId) => {
    const response = await fetch(`${API_URL}/payments/create-checkout`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify({ planId }),
    });
    return handleResponse(response);
  },

  // Get customer portal URL
  getPortalUrl: async () => {
    const response = await fetch(`${API_URL}/payments/customer-portal`, {
      method: 'POST',
      headers: createHeaders(true),
    });
    return handleResponse(response);
  },
};

// Health Check API
export const healthAPI = {
  check: async () => {
    const response = await fetch(`${API_URL.replace('/api', '')}/api/health`, {
      method: 'GET',
    });
    return handleResponse(response);
  },
};

export default {
  auth: authAPI,
  leads: leadsAPI,
  scraping: scrapingAPI,
  payment: paymentAPI,
  health: healthAPI,
};
