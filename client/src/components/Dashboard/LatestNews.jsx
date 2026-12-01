import React from 'react';

const FALLBACK_NEWS_IMAGE = '/images/news-placeholder.svg';

const LatestNews = ({ items = [] }) => {
  return (
    <div>
      <h4 className="text-sm font-bold text-white mb-4">Latest Cybersecurity News</h4>
      <div className="grid grid-cols-1 gap-4">
        {items.map((n) => {
          const img = n.image || FALLBACK_NEWS_IMAGE;
          const date = n.createdAt ? new Date(n.createdAt) : (n.time ? new Date(n.time * 1000) : null);
          return (
            <article key={n._id} className="flex flex-col sm:flex-row gap-4 p-4 rounded-3xl glass-panel hover:shadow-2xl transition-all">
              <img src={img} alt={n.title} onError={(e) => { e.currentTarget.src = FALLBACK_NEWS_IMAGE; }} className="w-full sm:w-32 h-32 sm:h-24 rounded-3xl object-cover flex-shrink-0" />
              <div className="flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="text-[11px] uppercase tracking-widest bg-cyber-purple/10 text-cyber-purple px-2.5 py-1 rounded-full">{n.source || 'Hacker News'}</span>
                    <span className="text-[10px] text-cyber-muted">{date.toLocaleDateString()} • {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <h5 className="text-base font-semibold text-white leading-tight" title={n.title}>{n.title}</h5>
                  <p className="text-[12px] text-cyber-muted mt-2 line-clamp-3">{n.summary || n.description || 'Cyber security advisory and operator insights from Hacker News.'}</p>
                </div>
                <a href={n.url || '#'} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center w-max px-4 py-2 rounded-2xl bg-cyber-blue text-white text-xs font-semibold uppercase tracking-wider transition hover:bg-cyber-blue/90">Read Article</a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

export default LatestNews;
