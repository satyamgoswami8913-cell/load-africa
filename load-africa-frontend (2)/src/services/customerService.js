import api from './api';

export const customerService = {
  getDashboard: async () => {
    const response = await api.get('/customers/dashboard');
    return response.data;
  },

  getDashboardStats: async () => {
    const response = await api.get('/customers/dashboard');
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  updateProfile: async (data) => {
    const response = await api.put('/auth/profile', data);
    return response.data;
  },

  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  /**
   * Get all bookings where broker has prepared an official quotation.
   * Customer can Accept or Reject each quote here.
   */
  getMyQuotations: async () => {
    const response = await api.get('/customers/my-quotations');
    return response.data;
  },

  /**
   * Customer accepts the broker's quotation.
   * Status transitions: QUOTE_PREPARED → CUSTOMER_ACCEPTED → BOOKING_CONFIRMED
   */
  acceptQuote: async (bookingId) => {
    const response = await api.patch(`/bookings/${bookingId}/status`, {
      status: 'CUSTOMER_ACCEPTED',
      remarks: 'Customer accepted the quotation.',
    });
    return response.data;
  },

  /**
   * Customer rejects the broker's quotation.
   * Status transitions: QUOTE_PREPARED → REJECTED
   */
  rejectQuote: async (bookingId, reason = '') => {
    const response = await api.patch(`/bookings/${bookingId}/status`, {
      status: 'REJECTED',
      remarks: reason || 'Customer rejected the quotation.',
    });
    return response.data;
  },

  /**
   * Customer dismisses/removes a quotation from their list permanently.
   */
  dismissQuotation: async (bookingId) => {
    const response = await api.delete(`/customers/my-quotations/${bookingId}`);
    return response.data;
  },
};
