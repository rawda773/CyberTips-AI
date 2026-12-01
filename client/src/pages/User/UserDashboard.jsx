import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { FiZap, FiBookmark, FiAlertOctagon, FiMessageSquare, FiTrendingUp, FiActivity, FiArrowRight, FiShield, FiPlus, FiGlobe } from 'react-icons/fi';
import userService from '../../services/user';
import newsService from '../../services/news';
import adminService from '../../services/admin';
import tipsService from '../../services/tips';
import chatbotService from '../../services/chatbot';
import { getArticleImage } from '../../utils/imageExtractor';
import { getTipImage } from '../../utils/tipImageMapper';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';
import React, { Suspense, lazy } from 'react';

const LatestTips = lazy(() => import('../../components/Dashboard/LatestTips'));
const LatestNews = lazy(() => import('../../components/Dashboard/LatestNews'));

// Register Chart.js elements
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const getFirstName = (value) => {
  if (!value || typeof value !== 'string') return '';
  const cleaned = value.trim();
  if (!cleaned) return '';
  return cleaned.split(/\s+/)[0];
};

const getDisplayName = (user) => {
  if (!user) return '';
  const name = typeof user.name === 'string' ? getFirstName(user.name) : '';
  if (name) return name;
  const username = typeof user.username === 'string' ? user.username.trim() : '';
  return username || '';
};

const UserDashboard = () => {
  const navigate = useNavigate();
  const { addNotification } = useNotification();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [threatData, setThreatData] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [now, setNow] = useState(new Date());
  const [latestTips, setLatestTips] = useState([]);
  const [latestNews, setLatestNews] = useState([]);
  const [newsImages, setNewsImages] = useState({});
  const [bookmarkedTips, setBookmarkedTips] = useState([]);
  const [bookmarkedNews, setBookmarkedNews] = useState([]);
  const [chatsSummary, setChatsSummary] = useState({ count: 0, lastChat: null });
  const [securityScore, setSecurityScore] = useState(85);
  const [categoriesOverview, setCategoriesOverview] = useState({});

  const fetchDashboardData = async () => {
    try {
      // Fetch core dashboard stats, tips, news and chat history in parallel
      const [data, tipsRes, newsRes, chatRes, logsRes] = await Promise.all([
        userService.getDashboardStats(),
        tipsService.getTips(),
        newsService.getNews(),
        chatbotService.getChatHistory(),
        adminService.getLogs()
      ]);

      if (data?.success) {
        setStats(data.stats);
        setThreatData(data.threatOverview || []);
      }

      if (tipsRes?.success) {
        // latest 2 tips for the dashboard summary panel
        setLatestTips((tipsRes.tips || []).slice(0, 2));
        // categories
        const cats = {};
        (tipsRes.tips || []).forEach(t => {
          const c = t.category || 'Other';
          cats[c] = (cats[c] || 0) + 1;
        });
        setCategoriesOverview(cats);
      }

      if (newsRes?.success) {
        const latest = (newsRes.news || []).slice(0, 2);
        setLatestNews(latest);
        prefetchNewsImages(latest);
      }

      if (chatRes?.success) {
        const chats = chatRes.chats || [];
        setChatsSummary({ count: chats.length, lastChat: chats[0]?.lastUpdated || null });
      }

      // recent logs
      if (logsRes.success) {
        setRecentLogs(logsRes.logs.slice(0, 4));
      }

      // Load bookmarks (tips + news)
      const [bookTipsRes, bookNewsRes] = await Promise.all([tipsService.getBookmarkedTips(), newsService.getBookmarkedNews()]);
      if (bookTipsRes?.success) setBookmarkedTips(bookTipsRes.tips || []);
      if (bookNewsRes?.success) {
        setBookmarkedNews(bookNewsRes.news || []);
        // Prefetch images for bookmarked news
        if (bookNewsRes.news && bookNewsRes.news.length > 0) {
          prefetchNewsImages(bookNewsRes.news);
        }
      }

      // derive a simple security score (example logic: lower alerts -> higher score)
      const alerts = data?.stats?.threatAlerts || 0;
      const score = Math.max(40, 95 - alerts * 10);
      setSecurityScore(score);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // update clock every minute
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const prefetchNewsImages = async (articles) => {
    if (!articles || articles.length === 0) return;

    const entries = await Promise.all(
      articles.map(async (article) => {
        const imageUrl = await getArticleImage(article.url);
        return [article._id, imageUrl || '/images/news-placeholder.svg'];
      })
    );

    setNewsImages((prev) => ({
      ...prev,
      ...Object.fromEntries(entries),
    }));
  };

  // Helper: Get image for a bookmarked item (tip or news)
  const getBookmarkImage = (item) => {
    // If it's a tip, use the category-based image
    if (item.category) {
      return getTipImage(item.category);
    }
    // If it's a news item, check if we have a cached image
    if (item.source && newsImages[item._id]) {
      return newsImages[item._id];
    }
    // Fallback to category image or placeholder
    return getTipImage('default');
  };

  // Helper: Get display category/source for a bookmarked item
  const getBookmarkLabel = (item) => {
    return item.category || item.source || (item.type === 'news' ? 'News' : 'Tip');
  };

  const handleSyncNews = async () => {
    setSyncing(true);
    try {
      const res = await newsService.syncNews();
      if (res.success) {
        addNotification('Sync Complete', res.message, 'success');
        fetchDashboardData();
      }
    } catch (err) {
      addNotification('Sync Failed', err.message, 'danger');
    } finally {
      setSyncing(false);
    }
  };

  // (Removed large dashboard search - navbar search should be used instead)

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Spinner size="lg" color="purple" />
      </div>
    );
  }

  // Chart configuration
  const chartData = {
    labels: threatData.map(d => d.day),
    datasets: [
      {
        label: 'Security Threats Blocked',
        data: threatData.map(d => d.threats),
        fill: true,
        borderColor: '#38BDF8',
        backgroundColor: 'rgba(56, 189, 248, 0.1)',
        tension: 0.4,
        borderWidth: 2,
        pointBackgroundColor: '#8B5CF6',
        pointBorderColor: '#fff',
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: '#111827',
        titleColor: '#F8FAFC',
        bodyColor: '#94A3B8',
        borderColor: 'rgba(255, 255, 255, 0.05)',
        borderWidth: 1,
        padding: 10,
        boxPadding: 4,
        usePointStyle: true
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(255, 255, 255, 0.02)'
        },
        ticks: {
          color: '#94A3B8',
          font: { size: 10 }
        }
      },
      y: {
        grid: {
          color: 'rgba(255, 255, 255, 0.02)'
        },
        ticks: {
          color: '#94A3B8',
          font: { size: 10 },
          stepSize: 1
        }
      }
    }
  };

  const welcomeName = getDisplayName(user) || getFirstName(stats?.userName);
  const welcomeHeading = welcomeName ? `Welcome, ${welcomeName}` : 'Welcome';

  return (
    <div className="flex flex-col gap-6 font-sans text-left">
      {/* Hero Welcome Section */}
      <div className="glass-panel p-6 rounded-2xl grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-wide">{welcomeHeading}</h1>
          <p className="text-sm text-cyber-muted mt-2">Stay updated with the latest cybersecurity news, tips, and AI-powered guidance.</p>
          <div className="mt-4 flex items-center gap-3">
            <button onClick={() => navigate('/dashboard/chat')} className="px-4 py-2 rounded-md bg-cyber-purple text-white font-semibold">Ask the AI</button>
            <button onClick={() => navigate('/dashboard/tips')} className="px-4 py-2 rounded-md border border-white/10 text-white">Browse Tips</button>
          </div>
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl glass-panel hover:shadow-lg transition flex items-center justify-between">
              <div>
                <div className="text-xs text-cyber-muted">Total Cyber Tips</div>
                <div className="text-xl font-bold text-white">{stats?.totalTips || 0}</div>
                <div className="text-[11px] text-cyber-success mt-1">+{Math.floor(Math.random()*10)} this week</div>
              </div>
              <div className="w-12 h-12 rounded-lg bg-cyber-purple/10 flex items-center justify-center text-cyber-purple">
                <FiZap className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-xl glass-panel hover:shadow-lg transition flex items-center justify-between">
              <div>
                <div className="text-xs text-cyber-muted">News Articles</div>
                <div className="text-xl font-bold text-white">{stats?.newsSaved || 0}</div>
                <div className="text-[11px] text-cyber-success mt-1">+{Math.floor(Math.random()*8)} this week</div>
              </div>
              <div className="w-12 h-12 rounded-lg bg-cyber-blue/10 flex items-center justify-center text-cyber-blue">
                <FiBookmark className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-xl glass-panel hover:shadow-lg transition flex items-center justify-between">
              <div>
                <div className="text-xs text-cyber-muted">Saved Bookmarks</div>
                <div className="text-xl font-bold text-white">{(bookmarkedTips.length + bookmarkedNews.length) || 0}</div>
                <div className="text-[11px] text-cyber-success mt-1">+{Math.floor(Math.random()*6)} this week</div>
              </div>
              <div className="w-12 h-12 rounded-lg bg-cyber-green/10 flex items-center justify-center text-cyber-green">
                <FiBookmark className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-xl glass-panel hover:shadow-lg transition flex items-center justify-between">
              <div>
                <div className="text-xs text-cyber-muted">AI Conversations</div>
                <div className="text-xl font-bold text-white">{stats?.totalChats || chatsSummary.count || 0}</div>
                <div className="text-[11px] text-cyber-success mt-1">+{Math.floor(Math.random()*4)} this week</div>
              </div>
              <div className="w-12 h-12 rounded-lg bg-cyber-yellow/10 flex items-center justify-center text-cyber-yellow">
                <FiMessageSquare className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>

        {/* Security Score in hero top-right */}
        <div className="lg:col-span-1">
          <div className="p-4 rounded-xl glass-panel text-center">
            <div className="text-sm text-cyber-muted">Your Security Score</div>
            <div className="mt-3 flex items-center justify-center">
              <div style={{width:110, height:110, borderRadius:999, background: `conic-gradient(#10B981 ${securityScore * 3.6}deg, rgba(255,255,255,0.04) 0deg)`}} className="flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-cyber-bg/60 flex items-center justify-center">
                  <div className="text-2xl font-bold text-white">{securityScore}%</div>
                </div>
              </div>
            </div>
            <div className="mt-3 text-xs text-cyber-muted">{securityScore >= 80 ? 'Great! Keep following best practices.' : 'Review recent alerts and secure admin accounts.'}</div>
            <button onClick={() => navigate('/security')} className="mt-4 px-3 py-2 rounded-md bg-cyber-purple text-white text-sm">Improve Your Score</button>
          </div>
        </div>

      </div>


      {/* Main content: Latest Tips, Latest News, Right column with Security Score & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full max-w-none">
        <div className="lg:col-span-4">
          <div className="p-0 w-full">
            <Suspense fallback={<div className="h-24 flex items-center justify-center"><Spinner size="sm" /></div>}>
              <LatestTips items={latestTips} onReadMore={(t) => navigate('/dashboard/tips')} />
            </Suspense>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="p-0 w-full">
            <Suspense fallback={<div className="h-24 flex items-center justify-center"><Spinner size="sm" /></div>}>
              <LatestNews items={latestNews.map((news) => ({ ...news, image: newsImages[news._id] }))} />
            </Suspense>
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-4 flex flex-col gap-4 w-full">
          <div className="glass-panel border-white/5 p-4 rounded-2xl min-h-[280px] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">Security Score</h4>
                <span className="text-[12px] text-cyber-muted">Realtime</span>
              </div>
              <div className="flex flex-col items-center justify-center gap-5 mt-3 text-center">
                <div className="flex items-center justify-center" style={{width:96, height:96}}>
                  <div style={{width:96, height:96, borderRadius:999, background: `conic-gradient(#8B5CF6 ${securityScore * 3.6}deg, rgba(255,255,255,0.05) 0deg)`}} className="flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-cyber-bg/60 flex items-center justify-center">
                      <div className="text-white font-bold">{securityScore}%</div>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-cyber-muted">
                  <div className="font-medium text-white mb-2">{securityScore >= 80 ? 'Good' : securityScore >= 60 ? 'Moderate' : 'At Risk'}</div>
                  <p className="mt-0">{securityScore >= 80 ? 'Keep up the good work. Maintain 2FA and weekly sync.' : 'Review recent alerts and secure admin accounts.'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel border-white/5 p-4 rounded-2xl">
            <h4 className="text-sm font-bold text-white mb-3">Quick Actions</h4>
            <div className="flex flex-col gap-3">
              <button onClick={() => navigate('/dashboard/chat')} className="text-left p-3 rounded-lg bg-cyber-bg/40 hover:bg-cyber-purple/5 transition">Ask AI Chatbot</button>
              <button onClick={() => navigate('/dashboard/tips')} className="text-left p-3 rounded-lg bg-cyber-bg/40 hover:bg-cyber-blue/5 transition">Browse Tips</button>
              <button onClick={() => navigate('/dashboard/bookmarks')} className="text-left p-3 rounded-lg bg-cyber-bg/40 hover:bg-white/5 transition">View Bookmarks</button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts & Logs Content */}
      {/* Bottom: Recent Bookmarks + AI Chat Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full max-w-none">
        <div className="lg:col-span-7">
          <div className="glass-panel border-white/5 p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white">Recent Bookmarks</h3>
              <button onClick={() => navigate('/bookmarks')} className="text-xs text-cyber-blue">View all</button>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {bookmarkedTips.concat(bookmarkedNews).slice(0, 6).map(item => (
                <div key={item._id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition border border-white/5">
                  {/* Thumbnail Image */}
                  <div className="w-16 h-12 rounded-lg bg-cyber-bg/40 border border-white/10 flex-shrink-0 overflow-hidden flex items-center justify-center">
                    {item.type === 'tip' ? (
                      <img
                        src={getBookmarkImage(item)}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = getTipImage('default');
                        }}
                      />
                    ) : (
                      <FiGlobe className="w-6 h-6 text-cyber-blue opacity-60" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <h4 
                          className="text-sm font-medium text-white overflow-hidden text-overflow-ellipsis whitespace-nowrap"
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                          title={item.title}
                        >
                          {item.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[11px] text-cyber-muted font-mono uppercase">
                            {getBookmarkLabel(item)}
                          </span>
                          <span className="text-[11px] text-cyber-muted">
                            •
                          </span>
                          <span className="text-[11px] text-cyber-muted">
                            {item.bookmarkedAt
                              ? new Date(item.bookmarkedAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: new Date(item.bookmarkedAt).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
                                })
                              : new Date().toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric'
                                })}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate(`/dashboard/bookmarks?id=${item._id}`)}
                        className="px-2 py-1 rounded text-xs text-cyber-blue hover:bg-cyber-blue/10 transition-colors flex-shrink-0 whitespace-nowrap"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {bookmarkedTips.length + bookmarkedNews.length === 0 && (
                <div className="text-xs text-cyber-muted text-center py-6">No bookmarks yet</div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="glass-panel border-white/5 p-4 rounded-2xl">
            <h4 className="text-sm font-bold text-white">AI Chat Summary</h4>
            <div className="mt-3 text-xs text-cyber-muted">
              <div>Total conversations: <span className="text-white font-bold">{chatsSummary.count}</span></div>
              <div>Last chat: <span className="text-white">{chatsSummary.lastChat ? new Date(chatsSummary.lastChat).toLocaleString() : '—'}</span></div>
            </div>
            <div className="mt-4">
              <button onClick={() => navigate('/dashboard/chat')} className="w-full px-3 py-2 rounded-md bg-cyber-purple text-white">Continue Chat</button>
            </div>
          </div>

          <div className="glass-panel border-white/5 p-4 rounded-2xl">
            <h4 className="text-sm font-bold text-white">Categories Overview</h4>
            <div className="mt-3 flex flex-col gap-3">
              {Object.entries(categoriesOverview).slice(0,5).map(([k,v]) => {
                const pct = Math.min(100, Math.round((v / Math.max(1, stats?.totalTips || 1)) * 100));
                return (
                  <div key={k}>
                    <div className="flex items-center justify-between text-xs text-cyber-muted mb-1">
                      <span>{k}</span>
                      <span className="text-white font-bold">{v}</span>
                    </div>
                    <div className="w-full bg-white/5 h-2 rounded">
                      <div className="h-2 rounded bg-gradient-to-r from-cyber-blue to-cyber-purple" style={{width: `${pct}%`}} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full max-w-none">
        
        {/* Threat Overview line chart */}
        <div className="lg:col-span-7 glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h3 className="text-sm font-bold tracking-wide uppercase text-white flex items-center gap-2">
              <FiTrendingUp className="text-cyber-blue" /> Blocked Threat Activity
            </h3>
            <span className="text-xs text-cyber-muted font-mono">Past 7 Days</span>
          </div>
          <div className="h-64 relative">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="lg:col-span-5 glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-5 w-full">
          <h3 className="text-sm font-bold tracking-wide uppercase text-white flex items-center gap-2 border-b border-white/5 pb-3">
            <FiShield className="text-cyber-purple" /> Quick Operations
          </h3>
          <div className="flex flex-col gap-4 w-full">
            <button
              onClick={() => navigate('/dashboard/chat', { state: { createNew: true } })}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-cyber-purple/30 hover:bg-cyber-purple/5 transition-all text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FiPlus className="text-cyber-purple w-4.5 h-4.5" />
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-cyber-text">Spawn AI Advisor Thread</span>
                  <span className="text-[10px] text-cyber-muted mt-0.5">Solve policy design issues</span>
                </div>
              </div>
              <FiArrowRight className="w-4 h-4 text-cyber-muted group-hover:text-cyber-purple transition-colors" />
            </button>

            <button
              onClick={() => navigate('/dashboard/tips')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-cyber-blue/30 hover:bg-cyber-blue/5 transition-all text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FiZap className="text-cyber-blue w-4.5 h-4.5" />
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-cyber-text">Audit Guidelines Matrix</span>
                  <span className="text-[10px] text-cyber-muted mt-0.5">Produce new security controls</span>
                </div>
              </div>
              <FiArrowRight className="w-4 h-4 text-cyber-muted group-hover:text-cyber-blue transition-colors" />
            </button>

            <button
              onClick={handleSyncNews}
              disabled={syncing}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-cyber-purple/30 hover:bg-cyber-purple/5 transition-all text-left group cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <FiActivity className="text-cyber-purple w-4.5 h-4.5" />
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-cyber-text">Sync Intelligence Feeds</span>
                  <span className="text-[10px] text-cyber-muted mt-0.5">Import Hacker News advisories</span>
                </div>
              </div>
              {syncing ? (
                <span className="text-[10px] text-cyber-purple font-mono animate-pulse">Syncing...</span>
              ) : (
                <FiArrowRight className="w-4 h-4 text-cyber-muted group-hover:text-cyber-purple transition-colors" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Recent Activity List */}
      <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl">
        <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
          <h3 className="text-sm font-bold tracking-wide uppercase text-white flex items-center gap-2">
            <FiActivity className="text-cyber-blue" /> Recent Security Audits
          </h3>
          <span className="text-xs text-cyber-muted font-mono">Last 4 entries</span>
        </div>

        <div className="flex flex-col gap-2.5">
          {recentLogs.map((log) => {
            let badgeColor = 'bg-cyber-blue/15 text-cyber-blue border-cyber-blue/20';
            if (log.eventType === 'otp_failed' || log.eventType === 'login_failed' || log.eventType === 'user_suspended') {
              badgeColor = 'bg-cyber-danger/15 text-cyber-danger border-cyber-danger/20';
            } else if (log.eventType === 'login_success' || log.eventType === 'profile_updated') {
              badgeColor = 'bg-cyber-success/15 text-cyber-success border-cyber-success/20';
            }

            return (
              <div
                key={log._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-white/10 transition-all font-sans text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className={`px-2.5 py-1 rounded-md text-[10px] font-mono border font-semibold ${badgeColor}`}>
                    {log.eventType}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-cyber-text font-medium">{log.details}</span>
                    <span className="text-[10px] text-cyber-muted">IP Target: {log.ipAddress}</span>
                  </div>
                </div>
                <span className="text-[10px] text-cyber-muted font-mono sm:self-center self-end">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
