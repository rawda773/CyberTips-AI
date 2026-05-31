import { useState, useEffect } from 'react';
import { FiSearch, FiRefreshCw, FiAlertOctagon, FiCheckCircle, FiActivity, FiTerminal } from 'react-icons/fi';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const AdminLogs = () => {
  const { addNotification } = useNotification();
  const [logs, setLogs] = useState([]);
  const [eventType, setEventType] = useState('');
  const [searchVal, setSearchVal] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLogsData = async (cat = eventType, query = searchVal) => {
    try {
      const data = await adminService.getLogs(cat, query);
      if (data.success) {
        setLogs(data.logs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogsData();
  }, [eventType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLogsData(eventType, searchVal);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchLogsData(eventType, searchVal);
    addNotification('Telemetry Refreshed', 'System logs synchronized with DB logs buffer.', 'success');
  };

  const eventCategories = [
    { label: 'All Telemetry', val: '' },
    { label: 'Login Logs', val: 'login_success' },
    { label: 'Security Alerts', val: 'otp_failed' },
    { label: 'Profile Changes', val: 'profile_updated' },
    { label: 'AI Metrics', val: 'tip_generated' }
  ];

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Logs & Monitoring</h1>
          <p className="text-sm text-cyber-muted mt-1">Audit platform logs, examine authorization failure packets, and monitor API calls.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-4 py-2.5 rounded-xl border border-white/10 hover:border-cyber-purple hover:bg-cyber-purple/5 text-cyber-text text-xs font-semibold tracking-wider uppercase flex items-center gap-2 cursor-pointer disabled:opacity-50 self-start"
        >
          <FiRefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Sync telemetry</span>
        </button>
      </div>

      {/* Categories Selection */}
      <div className="flex flex-wrap gap-2.5">
        {eventCategories.map((cat) => (
          <button
            key={cat.val}
            onClick={() => {
              setLoading(true);
              setEventType(cat.val);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide border cursor-pointer transition-all ${
              eventType === cat.val
                ? 'bg-cyber-purple/15 text-cyber-purple border-cyber-purple/35 shadow shadow-cyber-purple/10'
                : 'bg-cyber-bg/40 text-cyber-muted border-transparent hover:bg-white/5 hover:text-cyber-text'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Query Search Form */}
      <form onSubmit={handleSearchSubmit} className="glass-panel border-white/5 p-4 rounded-2xl flex gap-3 shadow">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
          <input
            type="text"
            placeholder="Filter logs by serial email, details content, or IP target..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-cyber-bg/50 border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer"
        >
          Query Logs
        </button>
      </form>

      {/* Logs Table */}
      {loading ? (
        <div className="py-20 flex justify-center"><Spinner size="lg" color="blue" /></div>
      ) : (
        <div className="glass-panel border-white/5 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-sans">
              <thead className="bg-cyber-sec/45 border-b border-white/5 text-cyber-muted uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Event Signal</th>
                  <th className="px-6 py-4 text-left font-semibold">Origin Details</th>
                  <th className="px-6 py-4 text-left font-semibold">Terminal Description</th>
                  <th className="px-6 py-4 text-center font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">Audit Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 bg-cyber-sec/15">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-cyber-muted">No telemetry logs matches query.</td>
                  </tr>
                ) : (
                  logs.map((l) => {
                    const isSuccess = l.status === 'success';
                    return (
                      <tr key={l._id} className="hover:bg-white/5 transition-colors font-mono text-[11px]">
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                            isSuccess ? 'bg-cyber-success/10 border-cyber-success/20 text-cyber-success' : 'bg-cyber-danger/10 border-cyber-danger/20 text-cyber-danger'
                          }`}>
                            {l.eventType}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-cyber-text font-bold">{l.email || 'anonymous'}</span>
                            <span className="text-cyber-muted">IP: {l.ipAddress}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-cyber-muted max-w-sm truncate" title={l.details}>
                          {l.details}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center gap-1">
                            {isSuccess ? (
                              <FiCheckCircle className="text-cyber-success w-4.5 h-4.5" />
                            ) : (
                              <FiAlertOctagon className="text-cyber-danger w-4.5 h-4.5" />
                            )}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-cyber-muted font-bold text-[10px]">
                          {new Date(l.timestamp).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLogs;
