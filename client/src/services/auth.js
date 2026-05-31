import api from './api';

const authService = {
  async register(name, email, password) {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  },

  async login(email, password) {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  async verifyOtp(otpCode) {
    const response = await api.post('/auth/verify-otp', { otpCode });
    return response.data;
  },

  async getProfile() {
    const response = await api.get('/auth/me');
    return response.data;
  },

  async resendOtp() {
    const response = await api.post('/auth/resend-otp');
    return response.data;
  },

  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  async resetPassword(email, otpCode, newPassword) {
    const response = await api.post('/auth/reset-password', { email, otpCode, newPassword });
    return response.data;
  }
};

export default authService;
