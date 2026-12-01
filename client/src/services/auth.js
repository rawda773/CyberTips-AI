import api from './api';

const authService = {
  async register(name, email, password) {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  },

  async login(email, password) {
    const normalizedEmail = email?.toString().trim().toLowerCase();
    const response = await api.post('/auth/login', { email: normalizedEmail, password });
    return response.data;
  },

  async adminLogin(email, password) {
    const normalizedEmail = email?.toString().trim().toLowerCase();
    const response = await api.post('/auth/admin-login', { email: normalizedEmail, password });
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
    const normalizedEmail = email?.toString().trim().toLowerCase();
    const response = await api.post('/auth/forgot-password', { email: normalizedEmail });
    return response.data;
  },

  async resetPassword(email, otpCode, newPassword) {
    const normalizedEmail = email?.toString().trim().toLowerCase();
    const response = await api.post('/auth/reset-password', { email: normalizedEmail, otpCode, newPassword });
    return response.data;
  }
};

export default authService;
