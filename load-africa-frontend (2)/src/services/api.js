import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 Unauthorized (Expired Session for authenticated requests)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthRoute = url.includes('/auth/login') || 
                        url.includes('/auth/register') ||
                        url.includes('/auth/me');
    
    const pathname = window.location.pathname;
    const isPublicPage = pathname.includes('/register') ||
                         pathname.includes('/login') ||
                         pathname === '/' ||
                         pathname.includes('/fleet') ||
                         pathname.includes('/plant') ||
                         pathname.includes('/drivers') ||
                         pathname.includes('/contact') ||
                         pathname.includes('/customers');

    if (error.response && error.response.status === 401 && !isAuthRoute && !isPublicPage) {
      // Clear token and redirect to login only if token is expired on protected routes
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
