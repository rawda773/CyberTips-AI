import { useState, useEffect } from 'react';
import { FiCpu, FiClock, FiActivity, FiUser, FiInfo } from 'react-icons/fi';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';

const AdminAIMonitoring = () => {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    const fetchAIMetrics = async () => {
      try {
        const data = await adminService.getAIMonitoring();
        if (data.success) {
          setMetrics(data.metrics);
          setRequests(data.requestsLog);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAIMetrics();
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Spinner size="lg" color="purple" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">AI Monitoring</h1>
          <p className="text-sm text-cyber-muted mt-1">Examine model usage rates, token metrics, and API latency speeds.</p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">AI Requests Count</span>
            <span className="text-xl font-bold text-white">{metrics?.totalRequests || 0}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyber-purple/10 flex items-center justify-center text-cyber-purple">
            <FiActivity className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Total Tokens Consumed</span>
            <span className="text-xl font-bold text-white">{metrics?.totalTokens?.toLocaleString() || 0}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyber-blue/10 flex items-center justify-center text-cyber-blue">
            <FiCpu className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Average Latency Speed</span>
            <span className="text-xl font-bold text-cyber-blue">{metrics?.avgResponseTime || '1.45s'}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyber-blue/10 flex items-center justify-center text-cyber-blue">
            <FiClock className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Est. Operations Cost</span>
            <span className="text-xl font-bold text-cyber-success">${((metrics?.totalTokens || 0) * 0.000002).toFixed(4)}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyber-success/10 flex items-center justify-center text-cyber-success">
            <span className="text-sm font-bold">$</span>
          </div>
        </div>
      </div>

      {/* Model Breakdown cards */}
      <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/5 pb-3 m-0">
          Model Request Distribution
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="p-4 rounded-xl bg-cyber-bg/40 border border-white/5 text-center flex flex-col gap-1">
            <span className="text-cyber-purple font-bold text-sm">openai/gpt-oss-120b:free</span>
            <span className="text-lg font-bold text-white mt-1">{metrics?.modelBreakdown?.gpt4 || 0} hits</span>
            <span className="text-[10px] text-cyber-muted">Performs security guidelines</span>
          </div>
          <div className="p-4 rounded-xl bg-cyber-bg/40 border border-white/5 text-center flex flex-col gap-1">
            <span className="text-cyber-blue font-bold text-sm">Llama-3-8b</span>
            <span className="text-lg font-bold text-white mt-1">{metrics?.modelBreakdown?.llama3 || 0} hits</span>
            <span className="text-[10px] text-cyber-muted">Performs complex SSH policies</span>
          </div>
          <div className="p-4 rounded-xl bg-cyber-bg/40 border border-white/5 text-center flex flex-col gap-1">
            <span className="text-cyber-muted font-bold text-sm">Local Fallback</span>
            <span className="text-lg font-bold text-white mt-1">{metrics?.modelBreakdown?.local || 0} hits</span>
            <span className="text-[10px] text-cyber-muted">Triggered on network offline</span>
          </div>
        </div>
      </div>

      {/* Prompt Logs Table */}
      <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/5 pb-3 mb-4 m-0 flex items-center gap-2">
          <FiInfo className="text-cyber-blue" /> AI Prompt Registry log
        </h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-sans">
            <thead className="bg-cyber-sec/45 border-b border-white/5 text-cyber-muted uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4 text-left font-semibold">User Node</th>
                <th className="px-6 py-4 text-left font-semibold">Prompt Thread Title</th>
                <th className="px-6 py-4 text-left font-semibold">Model Used</th>
                <th className="px-6 py-4 text-center font-semibold">Tokens</th>
                <th className="px-6 py-4 text-right font-semibold">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-cyber-sec/15">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-cyber-muted">No prompt logs found.</td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req._id} className="hover:bg-white/5 transition-colors font-mono text-[11px]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <FiUser className="text-cyber-muted w-3.5 h-3.5" />
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-white">{req.userId?.name || 'Jane Smith'}</span>
                          <span className="text-cyber-muted text-[10px]">{req.userId?.email || 'user@cybertips.ai'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-cyber-text max-w-xs truncate" title={req.chatTitle}>
                      {req.chatTitle}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 rounded text-[9px] font-bold border border-cyber-purple/20 bg-cyber-purple/10 text-cyber-purple uppercase">
                          {req.modelUsed || 'openai/gpt-oss-120b:free'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center text-white font-bold">
                      {req.tokensUsed || 0}
                    </td>
                    <td className="px-6 py-4 text-right text-cyber-muted font-bold text-[10px]">
                      {new Date(req.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default AdminAIMonitoring;
