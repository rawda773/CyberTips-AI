import api from './api';

const tipsService = {
  async getTips() {
    try {
      const response = await api.get('/tips');
      return response.data;
    } catch (error) {
      console.warn('Get Tips API failed, using fallback.');
      const localTips = localStorage.getItem('sim_tips');
      if (localTips) {
        return { success: true, tips: JSON.parse(localTips) };
      }
      const defaultTips = [
        {
          _id: 't_def_1',
          title: 'Enforce Unique Credentials',
          description: 'Always utilize distinct passwords across all systems. Reusing credentials increases vulnerability exponentially; a single breach compromises your entire identity.',
          category: 'Password',
          isSystem: true,
          createdAt: new Date().toISOString()
        },
        {
          _id: 't_def_2',
          title: 'Identify Spear-Phishing Requests',
          description: 'Inspect emails carefully for domain alterations (e.g., paypa1.com vs paypal.com), urgent emotional appeal hooks, and requests for direct payments or MFA keys.',
          category: 'Phishing',
          isSystem: true,
          createdAt: new Date().toISOString()
        },
        {
          _id: 't_def_3',
          title: 'Minimize Digital Footprints',
          description: 'Audit app permissions regularly and disable location tracking, contact access, or analytics sharing on portable devices when not strictly necessary.',
          category: 'Privacy',
          isSystem: true,
          createdAt: new Date().toISOString()
        }
      ];
      localStorage.setItem('sim_tips', JSON.stringify(defaultTips));
      return { success: true, tips: defaultTips };
    }
  },

  async seedTips(category = 'Password Security') {
    try {
      const response = await api.post('/tips/seed', { category });
      return response.data;
    } catch (error) {
      console.warn('Seed Tips API failed, using fallback.');
      return { success: false, message: 'Unable to seed tips from server.' };
    }
  },

  async generateTip(category) {
    try {
      const response = await api.post('/tips/generate', { category });
      return response.data;
    } catch (error) {
      console.warn('Generate Tip API failed, using fallback.');
      
      const tipsList = {
        'Password Security': [
          { title: 'Implement Passkeys', description: 'Transition to biometric passkeys which eliminate credentials-based entry entirely and are highly resilient to standard phishing tactics.' },
          { title: 'Rotate API Secrets', description: 'Schedule automated rotations for database and integrations keys. Hardcoding access keys in scripts is a high risk vulnerability.' }
        ],
        'Phishing Awareness': [
          { title: 'Vaporize Fake Urgent Support Calls', description: 'Support desks will never contact you directly asking for session cookies or OTP confirmation values. Hang up and call direct internal channels.' },
          { title: 'Audit SPF Records', description: 'Ensure Sender Policy Framework records are set to hard fail (-all) to prevent unauthorized servers from dispatching emails on behalf of your domain.' }
        ],
        'Social Engineering': [
          { title: 'Confirm Unusual Requests', description: 'If a request for credentials or privileged access comes through an unexpected channel, verify the user with a known contact method before acting.' },
          { title: 'Avoid Authority-Based Pressure', description: 'Treat messages that invoke urgency or seniority to bypass process as potential social engineering and verify independently.' }
        ],
        'Malware Protection': [
          { title: 'Isolate Endpoint Downloads', description: 'Always execute downloaded software inside a sandboxed environment first to check for spyware, adware, or ransomware payloads prior to main execution.' },
          { title: 'Disable Office Macros', description: 'Keep auto-execution of VBA macros disabled by default inside enterprise office document platforms.' }
        ],
        'Safe Browsing': [
          { title: 'Look for HTTPS Certificates', description: 'Ensure sites use secure encryption TLS channels before inputting critical credit card details or credentials. Look for the padlock sign in your browser address bar.' },
          { title: 'Enable Secure DNS', description: 'Configure browsers to route queries via DNS-over-HTTPS (DoH) utilizing Cloudflare or Quad9 resolvers to prevent local snooping.' }
        ],
        'Email Security': [
          { title: 'Authenticate Email Senders', description: 'Implement SPF, DKIM, and DMARC for your domain so spoofed email is blocked before it reaches users.' },
          { title: 'Monitor Forwarding Rules', description: 'Review automatic email forwarding rules regularly and disable suspicious or unauthorized forwards to prevent data leakage.' }
        ]
      };

      const selectedCategory = category || 'Password Security';
      const possibleTips = tipsList[selectedCategory] || tipsList['Password Security'];
      const chosen = possibleTips[Math.floor(Math.random() * possibleTips.length)];

      const newTip = {
        _id: 't_gen_' + Date.now(),
        title: chosen.title,
        description: chosen.description,
        category: selectedCategory,
        isSystem: false,
        createdAt: new Date().toISOString()
      };

      // Add to local tips
      const localTips = localStorage.getItem('sim_tips');
      let tips = localTips ? JSON.parse(localTips) : [];
      tips.unshift(newTip);
      localStorage.setItem('sim_tips', JSON.stringify(tips));

      return { success: true, tip: newTip };
    }
  },

  async toggleBookmark(id) {
    try {
      const response = await api.post(`/tips/bookmarks/toggle/${id}`);
      return response.data;
    } catch (error) {
      console.warn(`Toggle Tip Bookmark ${id} failed, using local fallback.`);
      
      const bookmarksKey = 'sim_bookmarked_tip_ids';
      let bookmarkedIds = JSON.parse(localStorage.getItem(bookmarksKey) || '[]');
      
      const index = bookmarkedIds.indexOf(id);
      let bookmarked = false;
      let message = '';
      
      if (index >= 0) {
        bookmarkedIds.splice(index, 1);
        bookmarked = false;
        message = 'Bookmark removed';
      } else {
        bookmarkedIds.push(id);
        bookmarked = true;
        message = 'Bookmark saved';
      }
      
      localStorage.setItem(bookmarksKey, JSON.stringify(bookmarkedIds));
      return { success: true, bookmarked, message };
    }
  },

  async getBookmarkedTips() {
    try {
      const response = await api.get('/tips/bookmarks');
      return response.data;
    } catch (error) {
      console.warn('Get Bookmarked Tips API failed, using fallback.');
      
      const bookmarkedIds = JSON.parse(localStorage.getItem('sim_bookmarked_tip_ids') || '[]');
      const localTips = JSON.parse(localStorage.getItem('sim_tips') || '[]');
      
      const tips = localTips
        .filter(t => bookmarkedIds.includes(t._id))
        .map(t => ({
          ...t,
          type: 'tip',
          bookmarkedAt: new Date().toISOString()
        }));
      return { success: true, tips };
    }
  },

  async deleteTip(id) {
    try {
      const response = await api.delete(`/tips/${id}`);
      return response.data;
    } catch (error) {
      console.warn(`Delete Tip ${id} failed, simulating locally.`);
      
      const localTips = localStorage.getItem('sim_tips');
      if (localTips) {
        let tips = JSON.parse(localTips);
        tips = tips.filter(t => t._id !== id);
        localStorage.setItem('sim_tips', JSON.stringify(tips));
      }
      
      // Also clean up bookmarks
      const bookmarkedIds = JSON.parse(localStorage.getItem('sim_bookmarked_tip_ids') || '[]');
      const filteredBookmarks = bookmarkedIds.filter(bid => bid !== id);
      localStorage.setItem('sim_bookmarked_tip_ids', JSON.stringify(filteredBookmarks));

      return { success: true, message: 'Tip deleted successfully (Simulated)' };
    }
  }
};

export default tipsService;
