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

  async generateTip(category) {
    try {
      const response = await api.post('/tips/generate', { category });
      return response.data;
    } catch (error) {
      console.warn('Generate Tip API failed, using fallback.');
      
      const tipsList = {
        'Password': [
          { title: 'Implement Passkeys', description: 'Transition to biometric passkeys which eliminate credentials-based entry entirely and are highly resilient to standard phishing tactics.' },
          { title: 'Rotate API Secrets', description: 'Schedule automated rotations for database and integrations keys. Hardcoding access keys in scripts is a high risk vulnerability.' }
        ],
        'Phishing': [
          { title: 'Vaporize Fake Urgent Support Calls', description: 'Support desks will never contact you directly asking for session cookies or OTP confirmation values. Hang up and call direct internal channels.' },
          { title: 'Audit SPF Records', description: 'Ensure Sender Policy Framework records are set to hard fail (-all) to prevent unauthorized servers from dispatching emails on behalf of your domain.' }
        ],
        'Privacy': [
          { title: 'Compartmentalize Browser Profiles', description: 'Keep professional activities, financial accounts, and personal entertainment profiles separated across sandbox containers or distinct browsers.' },
          { title: 'Sanitize Document EXIF Metadata', description: 'Remove geolocation and camera device tags from photos and PDFs before publishing public attachments online.' }
        ],
        'Malware': [
          { title: 'Isolate Endpoint Downloads', description: 'Always execute downloaded software inside a sandboxed environment first to check for spyware, adware, or ransomware payloads prior to main execution.' },
          { title: 'Disable Office Macros', description: 'Keep auto-execution of VBA macros disabled by default inside enterprise office document platforms.' }
        ],
        'Safe Browsing': [
          { title: 'Look for HTTPS Certificates', description: 'Ensure sites use secure encryption TLS channels before inputting critical credit card details or credentials. Look for the padlock sign in your browser address bar.' },
          { title: 'Enable Secure DNS', description: 'Configure browsers to route queries via DNS-over-HTTPS (DoH) utilizing cloudflare or quad9 resolvers to prevent local snooping.' }
        ],
        'Device Security': [
          { title: 'Patch Hardware Firewalls', description: 'Keep local home routers, access points, and hardware firewalls updated with the latest manufacturer firmware to mitigate edge network compromises.' },
          { title: 'Encrypt Device Storage', description: 'Ensure BitLocker, FileVault, or mobile-device-level AES hardware-encryption is active to block physical extraction threats if devices are lost.' }
        ]
      };

      const selectedCategory = category || 'Password';
      const possibleTips = tipsList[selectedCategory] || tipsList['Password'];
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
      
      const tips = localTips.filter(t => bookmarkedIds.includes(t._id));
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
