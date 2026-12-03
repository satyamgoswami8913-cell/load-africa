import api from './api';

export const authService = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    if (response.data.success) {
      const token = response.data.data.token;
      const userStr = JSON.stringify(response.data.data.user);
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', userStr);
      // Clean legacy persistent keys
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    if (response.data.success && response.data.data?.token) {
      const token = response.data.data.token;
      const userStr = JSON.stringify(response.data.data.user);
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', userStr);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('user-updated'));
    }
    return response.data;
  },

  registerDriver: async (driverData) => {
    const response = await api.post('/auth/register/driver', driverData);
    return response.data;
  },

  getApprovedFleetOwners: async () => {
    const response = await api.get('/auth/fleet-owners/approved');
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    if (response.data.success && response.data.data) {
      const currentUser = authService.getCurrentUser() || {};
      const merged = { ...currentUser, ...response.data.data };
      const mergedStr = JSON.stringify(merged);
      sessionStorage.setItem('user', mergedStr);
      localStorage.setItem('user', mergedStr);
      window.dispatchEvent(new Event('user-updated'));
    }
    return response.data;
  },

  logout: () => {
    const keys = [
      'token',
      'user',
      'booking_form_data',
      'booking_pickup_value',
      'booking_pickup_selected',
      'booking_delivery_value',
      'booking_delivery_selected'
    ];
    keys.forEach(k => {
      sessionStorage.removeItem(k);
      localStorage.removeItem(k);
    });
    window.dispatchEvent(new Event('user-updated'));
    window.location.href = '/login';
  },

  getToken: () => {
    return sessionStorage.getItem('token') || localStorage.getItem('token');
  },

  getCurrentUser: () => {
    const token = authService.getToken();
    const userStr = sessionStorage.getItem('user') || localStorage.getItem('user');
    if (!token || !userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch (e) {
      return null;
    }
  },

  uploadFile: async (formData) => {
    const response = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  submitCompliance: async (documents) => {
    const response = await api.post('/fleet/compliance/submit', { company_documents: documents });
    return response.data;
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/auth/profile', profileData);
    if (response.data.success && response.data.data) {
      const currentUser = authService.getCurrentUser();
      const updatedUser = { ...currentUser, ...response.data.data };
      const updatedUserStr = JSON.stringify(updatedUser);
      if (sessionStorage.getItem('user')) {
        sessionStorage.setItem('user', updatedUserStr);
      }
      if (localStorage.getItem('user')) {
        localStorage.setItem('user', updatedUserStr);
      }
      window.dispatchEvent(new Event('user-updated'));
    }
    return response.data;
  },

  changeCredentials: async (credentialsData) => {
    const response = await api.put('/auth/change-credentials', credentialsData);
    if (response.data.success && response.data.data) {
      if (response.data.data.token) {
        sessionStorage.setItem('token', response.data.data.token);
      }
      if (response.data.data.user) {
        const currentUser = authService.getCurrentUser() || {};
        const merged = { ...currentUser, ...response.data.data.user };
        const mergedStr = JSON.stringify(merged);
        sessionStorage.setItem('user', mergedStr);
        localStorage.setItem('user', mergedStr);
        window.dispatchEvent(new Event('user-updated'));
      }
    }
    return response.data;
  }
};
