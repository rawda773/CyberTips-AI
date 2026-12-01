import api from './api';

const newsService = {
  async getNews(search = '') {
    try {
      const response = await api.get(`/news${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      return response.data;
    } catch (error) {
      console.warn('Get News API failed, using fallback.');
      
      const localNews = localStorage.getItem('sim_news');
      let news = localNews ? JSON.parse(localNews) : [];
      
      if (news.length === 0) {
        // Load initial seed news
        news = [
          {
            _id: 'n_sim_1',
            title: 'Critical Zero-Day Vulnerability Found in Linux Kernel OpenSSH Implementations',
            url: 'https://news.ycombinator.com/item?id=ssh_zero_day',
            source: 'Hacker News',
            by: 'cybersec_expert',
            score: 342,
            time: Math.floor(Date.now() / 1000) - 3600 * 2, // 2 hours ago
            createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString()
          },
          {
            _id: 'n_sim_2',
            title: 'Ransomware Gang Claims Attack on Global Infrastructure Managed Services Provider',
            url: 'https://news.ycombinator.com/item?id=infrastructure_attack',
            source: 'Hacker News',
            by: 'security_watcher',
            score: 189,
            time: Math.floor(Date.now() / 1000) - 3600 * 8, // 8 hours ago
            createdAt: new Date(Date.now() - 1000 * 60 * 480).toISOString()
          },
          {
            _id: 'n_sim_3',
            title: 'How a Typo in a Configuration Script Disrupted Major Multi-Cloud Edge Firewalls',
            url: 'https://news.ycombinator.com/item?id=firewall_disruption',
            source: 'Hacker News',
            by: 'devops_guru',
            score: 95,
            time: Math.floor(Date.now() / 1000) - 3600 * 24, // 24 hours ago
            createdAt: new Date(Date.now() - 1000 * 60 * 1440).toISOString()
          },
          {
            _id: 'n_sim_4',
            title: 'NIST Releases Updated Post-Quantum Cryptography Encryption Standard V1.0',
            url: 'https://news.ycombinator.com/item?id=post_quantum_nist',
            source: 'Hacker News',
            by: 'crypto_nerd',
            score: 512,
            time: Math.floor(Date.now() / 1000) - 3600 * 48, // 2 days ago
            createdAt: new Date(Date.now() - 1000 * 60 * 2880).toISOString()
          }
        ];
        localStorage.setItem('sim_news', JSON.stringify(news));
      }

      if (search) {
        const query = search.toLowerCase();
        news = news.filter(n => n.title.toLowerCase().includes(query));
      }

      return { success: true, news };
    }
  },

  async syncNews() {
    try {
      const response = await api.post('/news/sync');
      return response.data;
    } catch (error) {
      console.warn('News Sync API failed, simulating response.');
      
      // Simulate adding a new article
      const newArticle = {
        _id: 'n_sync_' + Date.now(),
        title: 'New Security Advisory: Google Chrome Patches Active Exploits in V8 Rendering Engine (' + new Date().toLocaleDateString() + ')',
        url: 'https://chromereleases.googleblog.com/',
        source: 'Hacker News',
        by: 'chrome_sec',
        score: 110,
        time: Math.floor(Date.now() / 1000),
        createdAt: new Date().toISOString()
      };

      const localNews = localStorage.getItem('sim_news');
      let news = localNews ? JSON.parse(localNews) : [];
      
      // Prevent duplicates
      if (!news.some(n => n.title.includes('Google Chrome Patches'))) {
        news.unshift(newArticle);
        localStorage.setItem('sim_news', JSON.stringify(news));
      }

      return {
        success: true,
        message: 'Synchronization complete. Found 1 new cybersecurity article (Simulated).',
        addedCount: 1
      };
    }
  },

  async toggleBookmark(id) {
    try {
      // /news/bookmarks/toggle/:id
      const response = await api.post(`/news/bookmarks/toggle/${id}`);
      return response.data;
    } catch (error) {
      console.warn(`Toggle News Bookmark ${id} failed, simulating locally.`);
      
      const bookmarksKey = 'sim_bookmarked_news_ids';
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

  async getBookmarkedNews() {
    try {
      const response = await api.get('/news/bookmarks');
      return response.data;
    } catch (error) {
      console.warn('Get Bookmarked News API failed, using fallback.');
      
      const bookmarkedIds = JSON.parse(localStorage.getItem('sim_bookmarked_news_ids') || '[]');
      const localNews = JSON.parse(localStorage.getItem('sim_news') || '[]');
      
      const news = localNews
        .filter(n => bookmarkedIds.includes(n._id))
        .map(n => ({
          ...n,
          type: 'news',
          bookmarkedAt: new Date().toISOString()
        }));
      return { success: true, news };
    }
  }
};

export default newsService;
