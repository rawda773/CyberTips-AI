import React from 'react';
import { getTipImage } from '../../utils/tipImageMapper';

const LatestTips = ({ items = [], onReadMore }) => {
  return (
    <div>
      <h4 className="text-sm font-bold text-white mb-4">Latest Cybersecurity Tips</h4>
      <div className="grid grid-cols-1 gap-4">
        {items.map((t) => {
          const img = getTipImage(t.category);
          const date = t.createdAt ? new Date(t.createdAt) : null;
          return (
            <article key={t._id} className="flex flex-col sm:flex-row gap-4 p-4 rounded-3xl glass-panel hover:shadow-2xl transition-all">
              <img src={img} alt={t.title} className="w-full sm:w-32 h-32 sm:h-24 rounded-3xl object-cover flex-shrink-0" />
              <div className="flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="text-[11px] uppercase tracking-widest bg-cyber-purple/10 text-cyber-purple px-2.5 py-1 rounded-full">{t.category || 'General'}</span>
                    <span className="text-[10px] text-cyber-muted">{date.toLocaleDateString()} • {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <h5 className="text-base font-semibold text-white leading-tight" title={t.title}>{t.title}</h5>
                  <p className="text-[12px] text-cyber-muted mt-2 line-clamp-3">{t.description || t.summary || 'A practical cybersecurity tip you can use today.'}</p>
                </div>
                <button onClick={() => onReadMore?.(t)} className="inline-flex items-center justify-center w-max px-4 py-2 rounded-2xl bg-cyber-blue text-white text-xs font-semibold uppercase tracking-wide hover:bg-cyber-blue/90 transition">Read Tip</button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

export default LatestTips;
