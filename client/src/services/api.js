import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000, // 15 seconds timeout
});

// Request interceptor to attach JWT token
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

// Response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Elegant fallback logs
    console.error('API Error Response:', error.response || error.message);
    
    // If unauthorized, could clear token and redirect, but we'll let calling components handle it or handle here
    if (error.response && error.response.status === 401) {
      // Temp token expiration or invalid session
      // Don't auto-logout if we are in the middle of 2FA verification
      const isAuthPage = window.location.pathname.includes('/login') || 
                         window.location.pathname.includes('/register') || 
                         window.location.pathname.includes('/otp');
      
      if (!isAuthPage) {
        // localStorage.removeItem('token');
        // window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
