import { useState, useEffect } from 'react';
import { NavLink, Navigate, useParams } from 'react-router-dom';
import { FiBookmark, FiTrash2, FiShield, FiLock, FiAlertTriangle, FiZap } from 'react-icons/fi';
import tipsService from '../../services/tips';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';
import { getTipImage } from '../../utils/tipImageMapper';

const categoryTabs = [
  { label: 'Password', slug: 'password' },
  { label: 'Phishing', slug: 'phishing' },
  { label: 'Privacy', slug: 'privacy' },
  { label: 'Malware', slug: 'malware' },
  { label: 'Safe Browsing', slug: 'safe-browsing' },
  { label: 'Device Security', slug: 'device-security' },
];

const iconMap = {
  Password: <FiLock className="w-5 h-5" />,
  Phishing: <FiAlertTriangle className="w-5 h-5" />,
  Privacy: <FiShield className="w-5 h-5" />,
  Malware: <FiAlertTriangle className="w-5 h-5" />,
  'Safe Browsing': <FiShield className="w-5 h-5" />,
  'Device Security': <FiLock className="w-5 h-5" />,
};

const Tips = () => {
  const { category: categoryParam } = useParams();
  const { addNotification } = useNotification();
  const [tips, setTips] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const activeTab = categoryTabs.find((tab) => tab.slug === categoryParam) || categoryTabs[0];
  const activeCategory = activeTab.label;

  if (categoryParam && !categoryTabs.some((tab) => tab.slug === categoryParam)) {
    return <Navigate to="/dashboard/tips/password" replace />;
  }

  const fetchTipsData = async () => {
    try {
      const data = await tipsService.getTips();
      if (data.success) {
        setTips(data.tips);
      }

      const bookmarked = await tipsService.getBookmarkedTips();
      if (bookmarked.success) {
        setBookmarkedIds(bookmarked.tips.map(t => t._id));
      }
    } catch (err) {
      console.error(err);
      addNotification('Fetch Error', 'Unable to load cybersecurity tips right now.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTipsData();
  }, []);

  const filteredTips = tips.filter((tip) => tip.category === activeCategory);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const data = await tipsService.generateTip(activeCategory);
      if (data.success) {
        addNotification('Tip Compiled', `AI generated a new tip in category: ${activeCategory}`, 'success');
        setTips(prev => [data.tip, ...prev]);
      }
    } catch (err) {
      addNotification('API Error', err.message || 'Failed to generate cybersecurity tip.', 'danger');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleBookmark = async (id) => {
    try {
      const data = await tipsService.toggleBookmark(id);
      if (data.success) {
        addNotification(data.bookmarked ? 'Bookmark Saved' : 'Bookmark Removed', data.message, 'success');
        if (data.bookmarked) {
          setBookmarkedIds(prev => [...prev, id]);
        } else {
          setBookmarkedIds(prev => prev.filter(bid => bid !== id));
        }
      }
    } catch (err) {
      addNotification('Error', err.message, 'danger');
    }
  };

  const handleDeleteTip = async (id) => {
    if (!window.confirm('Confirm permanent deletion of this custom tip?')) return;
    try {
      const data = await tipsService.deleteTip(id);
      if (data.success) {
        addNotification('Deleted', data.message, 'success');
        setTips(prev => prev.filter(t => t._id !== id));
        setBookmarkedIds(prev => prev.filter(bid => bid !== id));
      }
    } catch (err) {
      addNotification('Error', err.message, 'danger');
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Cybersecurity Tips</h1>
          <p className="text-sm text-cyber-muted mt-1">Generate real-time security tips and save the ones you want to keep.</p>
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all border border-cyber-blue/20 bg-cyber-blue/10 text-white shadow-[0_0_30px_-14px_rgba(56,189,248,0.8)] hover:bg-cyber-blue/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>⚡</span>
          <span>Generate Tip</span>
        </button>
      </div>

      <div className="glass-panel border-white/5 p-5 rounded-3xl shadow-xl">
        <div className="flex flex-col gap-4">
          <div className="overflow-x-auto pb-2">
            <nav className="flex gap-2 md:gap-3">
              {categoryTabs.map((tab) => (
                <NavLink
                  key={tab.slug}
                  to={`/dashboard/tips/${tab.slug}`}
                  className={({ isActive }) =>
                    `min-w-max px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wide transition-all duration-200 ${
                      isActive
                        ? 'bg-cyber-blue text-white shadow-[0_0_20px_-10px_rgba(56,189,248,0.85)]'
                        : 'bg-cyber-bg/70 text-cyber-muted hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  {tab.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><Spinner size="lg" color="purple" /></div>
      ) : filteredTips.length === 0 ? (
        <div className="glass-panel border-white/5 p-10 rounded-3xl shadow-xl text-center">
          <p className="text-lg font-semibold text-white">No tips found for {activeCategory}</p>
          <p className="mt-2 text-sm text-cyber-muted">Try generating a new tip or switch to another category tab.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTips.map((tip) => {
            const isBookmarked = bookmarkedIds.includes(tip._id);
            const icon = iconMap[tip.category] || <FiZap className="w-5 h-5" />;
            const tipImage = getTipImage(tip.category);

            return (
              <article
                key={tip._id}
                className="glass-panel border-white/5 rounded-3xl shadow-xl overflow-hidden transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="h-56 w-full overflow-hidden bg-slate-950">
                  <img
                    src={tipImage}
                    alt={`${tip.category || 'Cybersecurity'} tip image`}
                    className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
                    onError={(e) => { e.currentTarget.src = '/images/tips/default-tip.svg'; }}
                  />
                </div>

                <div className="p-5 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-3xl bg-cyber-blue/10 border border-cyber-blue/20 p-3 text-cyber-blue">
                        {icon}
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-widest text-cyber-blue">{tip.category}</span>
                        <h2 className="mt-2 text-lg font-semibold text-white leading-snug">{tip.title}</h2>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleBookmark(tip._id)}
                        className={`inline-flex items-center justify-center rounded-full p-2 transition-colors ${
                          isBookmarked ? 'bg-cyber-blue/10 text-cyber-blue' : 'bg-white/5 text-cyber-muted hover:bg-white/10 hover:text-cyber-text'
                        }`}
                        title={isBookmarked ? 'Remove Bookmark' : 'Save Bookmark'}
                      >
                        <FiBookmark className="w-4 h-4" />
                      </button>
                      {!tip.isSystem && (
                        <button
                          onClick={() => handleDeleteTip(tip._id)}
                          className="inline-flex items-center justify-center rounded-full p-2 text-cyber-muted hover:bg-white/10 hover:text-cyber-danger transition-colors"
                          title="Delete tip"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-cyber-muted leading-7 line-clamp-3">{tip.description}</p>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-cyber-muted font-mono">
                    <span>{tip.isSystem ? 'System tip' : 'Generated tip'}</span>
                    <span>{new Date(tip.createdAt || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Tips;
