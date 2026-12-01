import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { FiBookmark, FiZap, FiGlobe, FiTrash2, FiExternalLink, FiAward } from 'react-icons/fi';
import tipsService from '../../services/tips';
import newsService from '../../services/news';
import { getTipImage } from '../../utils/tipImageMapper';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const Bookmarks = () => {
  const { addNotification } = useNotification();
  const [activeTab, setActiveTab] = useState('tips');
  const [bookmarkedTips, setBookmarkedTips] = useState([]);
  const [bookmarkedNews, setBookmarkedNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(null);
  const [highlightedBookmarkId, setHighlightedBookmarkId] = useState(null);
  const [bookmarkNotFound, setBookmarkNotFound] = useState(false);
  const bookmarkRefs = useRef({});
  const location = useLocation();

  const query = new URLSearchParams(location.search);
  const deepLinkBookmarkId = query.get('id');

  const clearHighlight = () => {
    window.setTimeout(() => setHighlightedBookmarkId(null), 4000);
  };

  const scrollToBookmark = (bookmarkId) => {
    const element = bookmarkRefs.current[bookmarkId];
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedBookmarkId(bookmarkId);
      clearHighlight();
    }
  };

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const tipsRes = await tipsService.getBookmarkedTips();
      if (tipsRes.success) setBookmarkedTips(tipsRes.tips || []);

      const newsRes = await newsService.getBookmarkedNews();
      if (newsRes.success) setBookmarkedNews(newsRes.news || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      fetchBookmarks();
      setNow(Date.now());
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!deepLinkBookmarkId || loading) return;

    const foundTip = bookmarkedTips.find((t) => t._id === deepLinkBookmarkId);
    const foundNews = bookmarkedNews.find((n) => n._id === deepLinkBookmarkId);

    if (foundTip) {
      setActiveTab('tips');
      setBookmarkNotFound(false);
      scrollToBookmark(deepLinkBookmarkId);
      return;
    }

    if (foundNews) {
      setActiveTab('news');
      setBookmarkNotFound(false);
      scrollToBookmark(deepLinkBookmarkId);
      return;
    }

    if (deepLinkBookmarkId) {
      setBookmarkNotFound(true);
      addNotification('Bookmark not found', 'This bookmark could not be found.', 'warning');
    }
  }, [deepLinkBookmarkId, bookmarkedTips, bookmarkedNews, loading, addNotification]);

  const handleRemoveTip = async (id, e) => {
    e.stopPropagation();
    try {
      const res = await tipsService.toggleBookmark(id);
      if (res.success) {
        addNotification('Bookmark Removed', 'Vetted tip removed from bookmarks.', 'success');
        setBookmarkedTips((prev) => prev.filter((t) => t._id !== id));
      }
    } catch (err) {
      addNotification('Error', err.message, 'danger');
    }
  };

  const handleRemoveNews = async (id, e) => {
    e.stopPropagation();
    try {
      const res = await newsService.toggleBookmark(id);
      if (res.success) {
        addNotification('Bookmark Removed', 'News article removed from bookmarks.', 'success');
        setBookmarkedNews((prev) => prev.filter((n) => n._id !== id));
      }
    } catch (err) {
      addNotification('Error', err.message, 'danger');
    }
  };

  // Build content separately to avoid complex nested JSX parsing
  let content;
  if (loading) {
    content = <div className="py-20 flex justify-center"><Spinner size="lg" color="purple" /></div>;
  } else {
    const tipsContent = bookmarkedTips.length === 0 ? (
      <div className="glass-panel border-white/5 py-16 rounded-2xl text-center shadow-lg">
        <FiZap className="w-12 h-12 text-cyber-muted mx-auto mb-4 opacity-50" />
        <h3 className="text-base font-bold text-white m-0">No bookmarked tips found</h3>
        <p className="text-xs text-cyber-muted mt-1">Bookmark guidelines inside the Cybersecurity Tips terminal panel.</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bookmarkedTips.map((tip) => (
          <div
            ref={(el) => { bookmarkRefs.current[tip._id] = el; }}
            key={tip._id}
            className={`glass-panel border-white/5 p-6 rounded-2xl flex flex-col justify-between shadow-lg relative transition-all ${highlightedBookmarkId === tip._id ? 'ring-2 ring-cyber-purple/60 ring-offset-2 ring-offset-cyber-bg' : ''}`}
          >
            <div className="absolute left-0 top-6 bottom-6 w-[3px] bg-cyber-purple rounded-r-md" />

            <img
              src={getTipImage(tip.category)}
              alt={tip.category || 'Cyber Tip'}
              className="w-full h-40 rounded-2xl object-cover border border-white/10 mb-4"
              onError={(e) => { e.currentTarget.src = '/images/tips/default-tip.svg'; }}
            />

            <div className="pl-2.5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[9px] font-mono font-bold tracking-widest text-cyber-blue uppercase">[{tip.category || 'TIP'}]</span>
                <button
                  onClick={(e) => handleRemoveTip(tip._id, e)}
                  className="p-1.5 rounded hover:bg-cyber-danger/10 text-cyber-muted hover:text-cyber-danger transition-colors cursor-pointer"
                  title="Remove Bookmark"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>

              <h4 className="text-base font-bold text-white leading-snug m-0" title={tip.title}>{tip.title}</h4>
              <p className="text-xs text-cyber-muted leading-relaxed">{tip.description}</p>
            </div>

            <div className="pl-2.5 border-t border-white/5 pt-3 mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[9px] text-cyber-muted font-mono">
              <span>Saved on: {tip.bookmarkedAt ? new Date(tip.bookmarkedAt).toLocaleDateString() : tip.createdAt ? new Date(tip.createdAt).toLocaleDateString() : (now ? new Date(now).toLocaleDateString() : '')}</span>
              <span>KEY: {String(tip._id).substring(0, 10).toUpperCase()}</span>
            </div>
          </div>
        ))}
      </div>
    );

    const newsContent = bookmarkedNews.length === 0 ? (
      <div className="glass-panel border-white/5 py-16 rounded-2xl text-center shadow-lg">
        <FiGlobe className="w-12 h-12 text-cyber-muted mx-auto mb-4 opacity-50" />
        <h3 className="text-base font-bold text-white m-0">No bookmarked news articles found</h3>
        <p className="text-xs text-cyber-muted mt-1">Bookmark incident reports inside the Threat Advisories news page.</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bookmarkedNews.map((item) => (
          <div
            ref={(el) => { bookmarkRefs.current[item._id] = el; }}
            key={item._id}
            className={`glass-panel border-white/5 p-5 rounded-2xl flex flex-col gap-4 shadow-lg relative group transition-all ${highlightedBookmarkId === item._id ? 'ring-2 ring-cyber-blue/60 ring-offset-2 ring-offset-cyber-bg' : ''}`}
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-cyber-blue/10 border border-cyber-blue/20 flex items-center justify-center text-cyber-blue flex-shrink-0 mt-0.5 animate-pulse-slow">
                <FiGlobe className="w-6 h-6" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3 text-[10px] text-cyber-muted font-mono mb-2">
                  <span>Source: {item.source || 'Hacker News'}</span>
                  <span>•</span>
                  <span>Score: {item.score || 0} pts</span>
                  <span>•</span>
                  <span>By: {item.by || 'anonymous'}</span>
                </div>

                <h4 className="text-base font-semibold text-white leading-snug m-0 group-hover:text-cyber-blue transition-colors" title={item.title}>
                  {item.title}
                </h4>

                <p className="mt-3 text-sm text-cyber-muted leading-6 max-w-full">
                  {item.summary?.trim() || `Saved Hacker News advisory for quick review.`}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-cyber-blue text-white text-xs font-semibold tracking-wider uppercase transition-colors hover:bg-cyber-blue/90"
              >
                Read Full Article
                <FiExternalLink className="w-4 h-4" />
              </a>
              <span className="text-[11px] text-cyber-muted font-mono">
                Saved on {item.bookmarkedAt ? new Date(item.bookmarkedAt).toLocaleDateString() : item.time ? new Date(item.time * 1000).toLocaleDateString() : (now ? new Date(now).toLocaleDateString() : '')}
              </span>
            </div>

            <button
              onClick={(e) => handleRemoveNews(item._id, e)}
              className="absolute right-4 top-4 p-2 rounded-lg hover:bg-cyber-danger/10 text-cyber-muted hover:text-cyber-danger transition-colors cursor-pointer"
              title="Remove Bookmark"
            >
              <FiTrash2 className="w-4.5 h-4.5" />
            </button>
          </div>
        ))}
      </div>
    );

    content = (
      <div>
        {bookmarkNotFound && (
          <div className="glass-panel border-cyber-danger/20 bg-cyber-danger/5 text-cyber-danger p-4 rounded-2xl mb-4">
            This bookmark could not be found.
          </div>
        )}
        {activeTab === 'tips' ? tipsContent : newsContent}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Bookmarks Hub</h1>
          <p className="text-sm text-cyber-muted mt-1">Saved intelligence logs and AI cybersecurity guidelines.</p>
        </div>
      </div>

      {/* Tabs Selector */}
      <div className="flex border-b border-white/5 gap-6">
        <button
          onClick={() => setActiveTab('tips')}
          className={`pb-3 font-bold text-sm tracking-wider uppercase transition-all relative cursor-pointer ${
            activeTab === 'tips' ? 'text-cyber-purple' : 'text-cyber-muted hover:text-cyber-text'
          }`}
        >
          <span className="flex items-center gap-2">
            <FiZap className="w-4 h-4" />
            <span>Saved Tips ({bookmarkedTips.length})</span>
          </span>
          {activeTab === 'tips' && (
            <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyber-purple" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('news')}
          className={`pb-3 font-bold text-sm tracking-wider uppercase transition-all relative cursor-pointer ${
            activeTab === 'news' ? 'text-cyber-blue' : 'text-cyber-muted hover:text-cyber-text'
          }`}
        >
          <span className="flex items-center gap-2">
            <FiGlobe className="w-4 h-4" />
            <span>Saved News ({bookmarkedNews.length})</span>
          </span>
          {activeTab === 'news' && (
            <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyber-blue" />
          )}
        </button>
      </div>

      {/* Content panes */}
      {content}
    </div>
  );
};

export default Bookmarks;
