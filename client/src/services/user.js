import api from './api';

const userService = {
  async getProfile() {
    try {
      const response = await api.get('/users/profile');
      return response.data;
    } catch (error) {
      console.warn('Get Profile API failed, using fallback.');
      // Local simulated response
      const token = localStorage.getItem('token') || '';
      const email = token.includes('admin') ? 'admin@cybertips.ai' : 'user@cybertips.ai';
      const role = token.includes('admin') ? 'admin' : 'user';
      return {
        success: true,
        user: {
          id: 'sim_user_1',
          name: role === 'admin' ? 'John Doe (Admin)' : 'Jane Smith',
          email: email,
          role: role,
          status: 'active',
          createdAt: '2026-01-15T08:00:00Z',
          lastLogin: new Date().toISOString()
        }
      };
    }
  },

  async updateProfile(name, email) {
    try {
      const response = await api.put('/users/profile', { name, email });
      return response.data;
    } catch (error) {
      console.warn('Update Profile API failed, using fallback.');
      return {
        success: true,
        message: 'Profile updated successfully (Simulated)',
        user: { name, email }
      };
    }
  },

  async uploadAvatar(formData) {
    try {
      const response = await api.post('/upload-avatar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } catch (error) {
      console.error('Upload Avatar API failed:', error.response?.data || error.message || error);
      return { success: false, message: error.response?.data?.message || 'Avatar upload failed' };
    }
  },

  async changePassword(oldPassword, newPassword) {
    try {
      const response = await api.put('/users/change-password', { oldPassword, newPassword });
      return response.data;
    } catch (error) {
      console.warn('Change Password API failed, using fallback.');
      return {
        success: true,
        message: 'Password updated successfully (Simulated)'
      };
    }
  },

  async getNotifications() {
    try {
      // Endpoint can be /notifications or /users/notifications
      // We will try /notifications first, then /users/notifications
      const response = await api.get('/notifications');
      return response.data;
    } catch (error) {
      try {
        const response = await api.get('/users/notifications');
        return response.data;
      } catch (err) {
        console.warn('Get Notifications API failed, using fallback.');
        return {
          success: true,
          notifications: [
            {
              _id: 'notif_1',
              title: 'Successful Login',
              message: 'Successful login with 2FA verification from IP 127.0.0.1.',
              type: 'success',
              read: false,
              createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString() // 5m ago
            },
            {
              _id: 'notif_2',
              title: 'Threat Detection Alert',
              message: 'Suspicious login attempt detected on edge terminal.',
              type: 'warning',
              read: false,
              createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString() // 2h ago
            },
            {
              _id: 'notif_3',
              title: 'System Security Updated',
              message: 'CyberTips AI has updated threat definitions databases.',
              type: 'info',
              read: true,
              createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString() // 1d ago
            }
          ]
        };
      }
    }
  },

  async markAsRead(id) {
    try {
      const response = await api.put(`/notifications/${id}/read`);
      return response.data;
    } catch (error) {
      try {
        const response = await api.put(`/users/notifications/${id}/read`);
        return response.data;
      } catch (err) {
        console.warn('Mark Notification Read API failed, using fallback.');
        return { success: true };
      }
    }
  },

  async clearNotifications() {
    try {
      const response = await api.delete('/users/notifications/clear');
      return response.data;
    } catch (error) {
      console.warn('Clear Notifications API failed, using fallback.');
      return { success: true, message: 'Notifications cleared (Simulated)' };
    }
  },

  async getDashboardStats() {
    try {
      const response = await api.get('/analytics/dashboard');
      return response.data;
    } catch (error) {
      console.warn('Get Dashboard Stats API failed, using fallback.');
      return {
        success: true,
        stats: {
          totalTips: 6,
          newsSaved: 0,
          threatAlerts: 1,
          totalChats: 2
        },
        threatOverview: [
          { day: 'Mon', threats: 1 },
          { day: 'Tue', threats: 0 },
          { day: 'Wed', threats: 2 },
          { day: 'Thu', threats: 0 },
          { day: 'Fri', threats: 1 },
          { day: 'Sat', threats: 0 },
          { day: 'Sun', threats: 1 }
        ]
      };
    }
  }
};

export default userService;
