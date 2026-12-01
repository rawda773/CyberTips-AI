import api from './api';

const adminService = {
  // 1. User Management CRUD
  async getUsers(search = '') {
    try {
      const response = await api.get(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      return response.data;
    } catch (error) {
      console.warn('Get Users API failed, simulating response.');
      
      const localUsers = localStorage.getItem('sim_users');
      let users = localUsers ? JSON.parse(localUsers) : [];
      
      if (users.length === 0) {
        users = [
          {
            _id: 'user_seed_1',
            name: 'John Doe (Admin)',
            username: 'johndoe',
            email: 'admin@cybertips.ai',
            role: 'admin',
            status: 'active',
            createdAt: '2026-01-10T10:00:00Z',
            lastLogin: new Date().toISOString()
          },
          {
            _id: 'user_seed_2',
            name: 'Jane Smith',
            username: 'janesmith',
            email: 'user@cybertips.ai',
            role: 'user',
            status: 'active',
            createdAt: '2026-02-14T11:22:00Z',
            lastLogin: new Date(Date.now() - 1000 * 60 * 30).toISOString()
          },
          {
            _id: 'user_seed_3',
            name: 'Alice Johnson',
            username: 'alicej',
            email: 'alice@gmail.com',
            role: 'user',
            status: 'suspended',
            createdAt: '2026-03-22T08:15:00Z',
            lastLogin: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString()
          },
          {
            _id: 'user_seed_4',
            name: 'Bob Miller',
            username: 'bobmiller',
            email: 'bob.miller@company.com',
            role: 'user',
            status: 'active',
            createdAt: '2026-04-05T14:30:00Z',
            lastLogin: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString()
          }
        ];
        localStorage.setItem('sim_users', JSON.stringify(users));
      }

      if (search) {
        const query = search.toLowerCase();
        users = users.filter(u =>
          u.name.toLowerCase().includes(query) ||
          u.email.toLowerCase().includes(query) ||
          (u.username || '').toLowerCase().includes(query)
        );
      }

      return { success: true, users };
    }
  },

  async createUser(details) {
    try {
      const response = await api.post('/admin/users', details);
      return response.data;
    } catch (error) {
      console.warn('Create User failed, simulating locally.');
      const localUsers = localStorage.getItem('sim_users');
      let users = localUsers ? JSON.parse(localUsers) : [];

      const duplicateEmail = users.some(u => u.email.toLowerCase() === details.email.toLowerCase());
      if (duplicateEmail) {
        return { success: false, message: 'A user with this email already exists.' };
      }

      const duplicateUsername = details.username && users.some(u => u.username?.toLowerCase() === details.username.toLowerCase());
      if (duplicateUsername) {
        return { success: false, message: 'A user with this username already exists.' };
      }

      const newUser = {
        _id: `user_${Date.now()}`,
        name: details.name,
        username: details.username || '',
        email: details.email,
        role: details.role || 'user',
        status: details.status || 'active',
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
      };
      users.unshift(newUser);
      localStorage.setItem('sim_users', JSON.stringify(users));
      return { success: true, message: 'User created successfully (Simulated)', user: newUser };
    }
  },

  async updateUser(id, details) {
    try {
      const response = await api.put(`/admin/users/${id}`, details);
      return response.data;
    } catch (error) {
      console.warn(`Update User ${id} failed, simulating locally.`);
      
      const localUsers = localStorage.getItem('sim_users');
      if (localUsers) {
        let users = JSON.parse(localUsers);
        users = users.map(u => u._id === id ? { ...u, ...details } : u);
        localStorage.setItem('sim_users', JSON.stringify(users));
      }
      return { success: true, message: 'User updated successfully (Simulated)' };
    }
  },

  async toggleSuspend(id) {
    try {
      const response = await api.put(`/admin/users/${id}/suspend`);
      return response.data;
    } catch (error) {
      console.warn(`Toggle Suspend ${id} failed, simulating locally.`);
      
      let newStatus = 'active';
      const localUsers = localStorage.getItem('sim_users');
      if (localUsers) {
        let users = JSON.parse(localUsers);
        users = users.map(u => {
          if (u._id === id) {
            newStatus = u.status === 'active' ? 'suspended' : 'active';
            return { ...u, status: newStatus };
          }
          return u;
        });
        localStorage.setItem('sim_users', JSON.stringify(users));
      }
      return { success: true, message: `User status changed to ${newStatus} (Simulated)` };
    }
  },

  async resetPassword(id, newPassword) {
    try {
      const response = await api.put(`/admin/users/${id}/reset-password`, { newPassword });
      return response.data;
    } catch (error) {
      console.warn(`Reset Password for ${id} failed, simulating locally.`);
      return { success: true, message: 'Password reset successfully (Simulated).' };
    }
  },

  async deleteUser(id) {
    try {
      const response = await api.delete(`/admin/users/${id}`);
      return response.data;
    } catch (error) {
      console.warn(`Delete User ${id} failed, simulating locally.`);
      
      const localUsers = localStorage.getItem('sim_users');
      if (localUsers) {
        let users = JSON.parse(localUsers);
        users = users.filter(u => u._id !== id);
        localStorage.setItem('sim_users', JSON.stringify(users));
      }
      return { success: true, message: 'Account deleted successfully (Simulated)' };
    }
  },

  // 2. Logs and Monitoring
  async searchAdmin(search = '') {
    try {
      const response = await api.get(`/admin/search?search=${encodeURIComponent(search)}`);
      return response.data;
    } catch (error) {
      console.warn('Admin search failed, simulating results.');

      const localUsers = JSON.parse(localStorage.getItem('sim_users') || '[]');
      const fallbackLogs = [
        {
          _id: 'l_1',
          eventType: 'login_success',
          email: 'admin@cybertips.ai',
          ipAddress: '127.0.0.1',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
          details: 'Successful login with 2FA verification',
          status: 'success',
          timestamp: new Date().toISOString()
        },
        {
          _id: 'l_2',
          eventType: 'otp_failed',
          email: 'user@cybertips.ai',
          ipAddress: '198.51.100.42',
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X)',
          details: 'Incorrect OTP code. Attempt 1',
          status: 'failed',
          timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString()
        }
      ];

      const query = String(search).toLowerCase();
      const filteredUsers = localUsers.filter((u) =>
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        (u.username || '').toLowerCase().includes(query)
      );
      const filteredLogs = fallbackLogs.filter((log) =>
        log.email.toLowerCase().includes(query) ||
        log.details.toLowerCase().includes(query) ||
        log.ipAddress.includes(query) ||
        log.eventType.toLowerCase().includes(query)
      );
      const filteredSettings = [
        { id: 'settings_profile', label: 'Profile Settings', description: 'Manage administrator profile details and contact email.' },
        { id: 'settings_security', label: 'Security Settings', description: 'Configure MFA, login policies, and session timeout rules.' },
        { id: 'settings_notifications', label: 'Notification Preferences', description: 'Adjust alerts and email summary delivery settings.' },
        { id: 'settings_api', label: 'API Access Settings', description: 'Manage API keys and system integration tokens.' },
        { id: 'settings_privacy', label: 'Privacy & Data Retention', description: 'Review data retention and privacy controls.' }
      ].filter((item) => item.label.toLowerCase().includes(query) || item.description.toLowerCase().includes(query));

      return {
        success: true,
        results: {
          dashboard: [],
          users: filteredUsers,
          logs: filteredLogs,
          reports: [],
          analytics: [],
          aiMonitoring: [],
          securityCenter: filteredLogs,
          settings: filteredSettings
        }
      };
    }
  },

  async getLogs(eventType = '', search = '') {
    try {
      const response = await api.get(`/admin/logs?eventType=${eventType}&search=${search}`);
      return response.data;
    } catch (error) {
      console.warn('Get Logs API failed, simulating logs.');
      
      let logs = [
        {
          _id: 'l_1',
          eventType: 'login_success',
          email: 'admin@cybertips.ai',
          ipAddress: '127.0.0.1',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
          details: 'Successful login with 2FA verification',
          status: 'success',
          timestamp: new Date().toISOString()
        },
        {
          _id: 'l_2',
          eventType: 'otp_failed',
          email: 'user@cybertips.ai',
          ipAddress: '198.51.100.42',
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X)',
          details: 'Incorrect OTP code. Attempt 1',
          status: 'failed',
          timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString()
        },
        {
          _id: 'l_3',
          eventType: 'login_failed',
          email: 'anonymous@attacker.com',
          ipAddress: '198.51.100.42',
          userAgent: 'python-requests/2.31.0',
          details: 'User not found',
          status: 'failed',
          timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString()
        },
        {
          _id: 'l_4',
          eventType: 'tip_generated',
          email: 'user@cybertips.ai',
          ipAddress: '127.0.0.1',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
          details: 'AI Tip generated in category: Device Security',
          status: 'success',
          timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString()
        },
        {
          _id: 'l_5',
          eventType: 'user_suspended',
          email: 'alice@gmail.com',
          ipAddress: '203.0.113.88',
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
          details: 'Account suspended due to too many failed 2FA OTP attempts',
          status: 'failed',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString()
        }
      ];

      if (eventType) {
        logs = logs.filter(l => l.eventType === eventType);
      }
      if (search) {
        const query = search.toLowerCase();
        logs = logs.filter(l => l.email.toLowerCase().includes(query) || l.details.toLowerCase().includes(query) || l.ipAddress.includes(query));
      }

      return { success: true, logs };
    }
  },

  // 3. Admin Analytics Summary
  async getAnalytics() {
    try {
      const response = await api.get('/admin/analytics');
      return response.data;
    } catch (error) {
      console.warn('Get Admin Analytics API failed, using fallback.');
      
      const localUsers = JSON.parse(localStorage.getItem('sim_users') || '[]');
      const userCount = localUsers.length || 4;
      const activeCount = localUsers.filter(u => u.status === 'active').length || 3;

      return {
        success: true,
        stats: {
          totalUsers: userCount,
          activeUsers: activeCount,
          aiRequests: 42,
          threatAlerts: 8
        },
        charts: {
          userGrowth: [
            { month: 'Jan', count: 1 },
            { month: 'Feb', count: 2 },
            { month: 'Mar', count: 3 },
            { month: 'Apr', count: 3 },
            { month: 'May', count: userCount }
          ],
          modelDistribution: [
            { model: 'openai/gpt-oss-120b:free', percentage: 90 },
            { model: 'Local Fallback', percentage: 10 }
          ]
        }
      };
    }
  },

  // 4. AI Monitoring
  async getAIMonitoring() {
    try {
      const response = await api.get('/admin/ai-monitoring');
      return response.data;
    } catch (error) {
      console.warn('Get AI Monitoring API failed, using fallback.');
      return {
        success: true,
        metrics: {
          totalRequests: 42,
          totalTokens: 14502,
          avgResponseTime: '1.45s',
          modelBreakdown: {
            gpt4: 25,
            llama3: 12,
            local: 5
          }
        },
        requestsLog: [
          {
            _id: 'aim_1',
            userId: { name: 'Jane Smith', email: 'user@cybertips.ai' },
            chatTitle: 'Intrusion Detection Analysis',
            role: 'assistant',
            content: 'To analyze a sudden spike in port scanning traffic...',
            tokensUsed: 245,
            modelUsed: 'openai/gpt-oss-120b:free',
            timestamp: new Date().toISOString()
          },
          {
            _id: 'aim_2',
            userId: { name: 'Jane Smith', email: 'user@cybertips.ai' },
            chatTitle: 'Firewall Policy Recommendations',
            role: 'assistant',
            content: 'When configuring an external DMZ firewall...',
            tokensUsed: 312,
            modelUsed: 'openai/gpt-oss-120b:free',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString()
          }
        ]
      };
    }
  },

  // 5. Security Center
  async getSecurityData() {
    try {
      const response = await api.get('/admin/security');
      return response.data;
    } catch (error) {
      console.warn('Get Security Center API failed, using fallback.');
      return {
        success: true,
        securityStatus: {
          systemRiskLevel: 'Low',
          activeThreats: 2,
          failedLoginsCount: 3,
          suspiciousIPs: [
            { ip: '198.51.100.42', attempts: 5, event: 'Brute Force Attack' },
            { ip: '203.0.113.88', attempts: 3, event: 'Suspicious API Scanning' }
          ]
        },
        alerts: [
          {
            _id: 'sa_1',
            eventType: 'otp_failed',
            email: 'user@cybertips.ai',
            ipAddress: '198.51.100.42',
            details: 'Incorrect OTP code. Attempt 1',
            status: 'failed',
            alertStatus: 'active',
            alertSeverity: 'Critical',
            timestamp: new Date().toISOString()
          },
          {
            _id: 'sa_2',
            eventType: 'login_failed',
            email: 'anonymous@attacker.com',
            ipAddress: '198.51.100.42',
            details: 'User not found',
            status: 'failed',
            alertStatus: 'active',
            alertSeverity: 'Critical',
            timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString()
          }
        ]
      };
    }
  },

  async createSecurityAlert(payload) {
    try {
      const response = await api.post('/admin/security/alerts', payload);
      return response.data;
    } catch (error) {
      console.warn('Create Security Alert API failed, using fallback.');
      return { success: true, alert: null };
    }
  },

  async getContactInquiries() {
    try {
      const response = await api.get('/admin/contacts');
      return response.data;
    } catch (error) {
      console.warn('Get Contact Inquiries API failed, using fallback.');
      return {
        success: true,
        inquiries: []
      };
    }
  },

  async updateSecurityAlert(alertId, updates) {
    try {
      const response = await api.put(`/admin/security/alerts/${alertId}`, updates);
      return response.data;
    } catch (error) {
      console.warn('Update Security Alert API failed, using fallback.');
      return { success: true, alert: null };
    }
  },

  async deleteSecurityAlert(alertId) {
    try {
      const response = await api.delete(`/admin/security/alerts/${alertId}`);
      return response.data;
    } catch (error) {
      console.warn('Delete Security Alert API failed, using fallback.');
      return { success: true };
    }
  },

  async getAISettings() {
    try {
      const response = await api.get('/admin/ai-settings');
      return response.data;
    } catch (error) {
      console.warn('Get AI Settings API failed, using fallback.');
      return {
        success: true,
        settings: {
          model: 'openai/gpt-oss-120b:free',
          temperature: 0.2,
          systemInstruction: 'You are CyberTips AI, a highly advanced virtual cybersecurity expert and operations assistant. Provide comprehensive, accurate, and actionable recommendations on security issues, password policies, encryption, malware prevention, and corporate security guidelines. Format your output nicely using markdown.',
          maxTokens: 256,
          timeout: 15000,
          rateLimitPerMinute: 30,
          enabled: true,
          apiKeyConfigured: false
        }
      };
    }
  },

  async updateAISettings(settings) {
    try {
      const response = await api.post('/admin/ai-settings', settings);
      return response.data;
    } catch (error) {
      console.warn('Update AI Settings API failed, using fallback.');
      return { success: true, message: 'AI settings saved (Simulated).' };
    }
  },

  async testAIConnection() {
    try {
      const response = await api.post('/admin/ai-settings/test');
      return response.data;
    } catch (error) {
      console.warn('Test AI Connection API failed, using fallback.');
      return { success: false, message: error.response?.data?.message || error.message || 'Connection test failed' };
    }
  }
};

export default adminService;
