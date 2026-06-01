import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FiSearch, FiBookmark, FiRefreshCw, FiExternalLink, FiGlobe, FiRadio } from 'react-icons/fi';
import newsService from '../../services/news';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';
import { getArticleImage } from '../../utils/imageExtractor';

const DEFAULT_NEWS_IMAGE = '/images/news-placeholder.svg';

const News = () => {
  const { addNotification } = useNotification();

  const [news, setNews] = useState([]);
  const [newsImages, setNewsImages] = useState({});
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const [syncing, setSyncing] = useState(false);

  const fetchNewsData = async (query = '') => {
    setLoading(true);
    try {
      const data = await newsService.getNews(query);
      if (data.success) {
        setNews(data.news);
        prefetchNewsImages(data.news);
      }
      
      const bookmarked = await newsService.getBookmarkedNews();
      if (bookmarked.success) {
        setBookmarkedIds(bookmarked.news.map(n => n._id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const prefetchNewsImages = async (articles) => {
    if (!articles || articles.length === 0) return;

    const results = await Promise.all(
      articles.map(async (article) => {
        const imageUrl = await getArticleImage(article.url);
        return [article._id, imageUrl || DEFAULT_NEWS_IMAGE];
      })
    );

    setNewsImages((prev) => ({
      ...prev,
      ...Object.fromEntries(results),
    }));
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const query = params.get('search') || '';
    setSearchQuery(query);
    fetchNewsData(query);
  }, [location.search]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      navigate(`/dashboard/news?search=${encodeURIComponent(query)}`);
    } else {
      navigate('/dashboard/news');
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await newsService.syncNews();
      if (res.success) {
        addNotification('Feeds Synchronized', res.message, 'success');
        fetchNewsData(searchQuery);
      }
    } catch (err) {
      addNotification('Sync Error', err.message || 'Hacker News synchronization failed.', 'danger');
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleBookmark = async (id) => {
    try {
      const res = await newsService.toggleBookmark(id);
      if (res.success) {
        addNotification(res.bookmarked ? 'Advisory Bookmarked' : 'Advisory Removed', res.message, 'success');
        if (res.bookmarked) {
          setBookmarkedIds(prev => [...prev, id]);
        } else {
          setBookmarkedIds(prev => prev.filter(bid => bid !== id));
        }
      }
    } catch (err) {
      addNotification('Bookmark Error', err.message, 'danger');
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Cybersecurity News</h1>
          <p className="text-sm text-cyber-muted mt-1">Latest Hacker News security advisories with clean story summaries.</p>
        </div>
        
        {/* Sync News button */}
        <button
          onClick={handleSync}
          disabled={syncing}
          className="px-4 py-2.5 rounded-xl border border-white/10 hover:border-cyber-purple hover:bg-cyber-purple/5 text-cyber-text text-xs font-semibold tracking-wider uppercase flex items-center gap-2 cursor-pointer disabled:opacity-50 self-start"
        >
          <FiRefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Search form bar */}
      <form onSubmit={handleSearchSubmit} className="glass-panel border-white/5 p-4 rounded-2xl flex gap-3 shadow-md">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
          <input
            type="text"
            placeholder="Search news by keywords (e.g. ransomware, zero-day, apple, ssh)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-cyber-bg/50 border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple transition-all"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer"
        >
          Query
        </button>
      </form>

      {/* News list display */}
      {loading ? (
        <div className="py-20 flex justify-center"><Spinner size="lg" color="purple" /></div>
      ) : news.length === 0 ? (
        <div className="glass-panel border-white/5 py-16 rounded-2xl text-center shadow-lg">
          <FiRadio className="w-12 h-12 text-cyber-muted mx-auto mb-4 animate-pulse" />
          <h3 className="text-base font-bold text-white m-0">No active bulletins match query</h3>
          <p className="text-xs text-cyber-muted mt-1">Try other search keys or hit refresh to update the feed.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {news.map((item) => {
            const isBookmarked = bookmarkedIds.includes(item._id);
            const timeAgo = item.time ? new Date(item.time * 1000).toLocaleString() : new Date().toLocaleString();
            const imageUrl = newsImages[item._id] || DEFAULT_NEWS_IMAGE;

            return (
              <div
                key={item._id}
                className="glass-panel border-white/5 rounded-2xl overflow-hidden shadow-lg hover:border-cyber-purple/20 transition-all duration-300 relative group"
              >
                <div className="h-56 w-full overflow-hidden bg-slate-950">
                  <img
                    src={imageUrl}
                    alt={item.title || 'Cybersecurity news image'}
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => { e.currentTarget.src = DEFAULT_NEWS_IMAGE; }}
                  />
                </div>

                <div className="p-5 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center text-cyber-purple flex-shrink-0">
                      <FiGlobe className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 text-[10px] text-cyber-muted font-mono flex-wrap">
                        <span>Source: {item.source || 'Hacker News'}</span>
                        <span>•</span>
                        <span>{item.score || 0} pts</span>
                        <span>•</span>
                        <span>{item.by || 'anonymous'}</span>
                      </div>
                      <h4 className="text-base md:text-lg font-semibold text-white leading-snug mt-2 group-hover:text-cyber-blue transition-colors">
                        {item.title}
                      </h4>
                    </div>
                  </div>

                  <p className="text-sm text-cyber-muted leading-6 max-w-3xl">
                    {item.summary?.trim() || 'A Hacker News cybersecurity bulletin. Read more for the full advisory and incident details.'}
                  </p>

                  <div className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-cyber-blue text-white text-xs font-semibold tracking-wider uppercase transition-colors hover:bg-cyber-blue/90"
                    >
                      Read More
                      <FiExternalLink className="w-4 h-4" />
                    </a>
                    <div className="flex items-center gap-3 text-[11px] text-cyber-muted font-mono">
                      <span>{timeAgo}</span>
                      <button
                        onClick={() => handleToggleBookmark(item._id)}
                        className={`inline-flex items-center justify-center p-2 rounded-2xl transition-colors ${
                          isBookmarked ? 'bg-cyber-blue/10 text-cyber-blue' : 'bg-white/5 text-cyber-muted hover:bg-white/10 hover:text-cyber-text'
                        }`}
                        title={isBookmarked ? 'Remove Bookmark' : 'Save Bookmark'}
                      >
                        <FiBookmark className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleToggleBookmark(item._id)}
                  className={`absolute right-4 top-4 p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer ${
                    isBookmarked ? 'text-cyber-blue' : 'text-cyber-muted hover:text-cyber-text'
                  }`}
                  title={isBookmarked ? 'Remove Bookmark' : 'Save Bookmark'}
                >
                  <FiBookmark className={`w-4.5 h-4.5 ${isBookmarked ? 'fill-cyber-blue' : ''}`} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default News;
