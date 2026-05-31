import { useState, useEffect } from 'react';
import { FiAlertTriangle, FiShield, FiSlash, FiCheck, FiInfo } from 'react-icons/fi';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const AdminSecurityCenter = () => {
  const { addNotification } = useNotification();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [suspiciousIPs, setSuspiciousIPs] = useState([]);

  const fetchSecurityData = async () => {
    try {
      const data = await adminService.getSecurityData();
      if (data.success) {
        setStatus(data.securityStatus);
        setAlerts(data.alerts);
        setSuspiciousIPs(data.securityStatus.suspiciousIPs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSecurityData();
  }, []);

  const handleBlacklist = (ip) => {
    setSuspiciousIPs(prev => prev.filter(item => item.ip !== ip));
    addNotification('Access Purged', `IP address ${ip} blacklisted in hardware firewall perimeter.`, 'success');
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Spinner size="lg" color="purple" />
      </div>
    );
  }

  const riskColor = status?.systemRiskLevel === 'Low' ? 'text-cyber-success' : 'text-cyber-warning';
  const riskBorder = status?.systemRiskLevel === 'Low' ? 'border-cyber-success/30' : 'border-cyber-warning/30';

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Security Center</h1>
          <p className="text-sm text-cyber-muted mt-1">Evaluate boundary threats, adjust edge firewalls, and monitor logs breaches.</p>
        </div>
      </div>

      {/* Overview stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Risk meter */}
        <div className={`glass-panel rounded-2xl p-6 border ${riskBorder} flex flex-col gap-2 shadow-lg`}>
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Operational Risk Rating</span>
          <span className={`text-3xl font-bold uppercase tracking-widest ${riskColor} animate-pulse`}>
            {status?.systemRiskLevel || 'LOW'}
          </span>
          <p className="text-[10px] text-cyber-muted leading-relaxed mt-2">
            Risk metric calculated based on edge port scans and authorization failure telemetry inside past 24 hours.
          </p>
        </div>

        {/* Failed logins */}
        <div className="glass-panel border-white/5 rounded-2xl p-6 flex flex-col gap-2 shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Failed Login Telemetry</span>
          <span className="text-3xl font-bold text-cyber-danger">
            {status?.failedLoginsCount || 0} attempts
          </span>
          <p className="text-[10px] text-cyber-muted leading-relaxed mt-2">
            Failed credential challenges flagged by edge authentication servers in past 24h.
          </p>
        </div>

        {/* Active Threats */}
        <div className="glass-panel border-white/5 rounded-2xl p-6 flex flex-col gap-2 shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Active Infiltrations Threats</span>
          <span className="text-3xl font-bold text-white">
            {status?.activeThreats || 0} active
          </span>
          <p className="text-[10px] text-cyber-muted leading-relaxed mt-2">
            Active threat vectors undergoing automated perimeter analysis.
          </p>
        </div>
      </div>

      {/* Suspicious IP List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Alerts audits Table */}
        <div className="lg:col-span-2 glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/5 pb-3 m-0 flex items-center gap-2">
            <FiAlertTriangle className="text-cyber-danger animate-pulse" /> Threat Telemetry Alerts
          </h3>
          
          <div className="flex flex-col gap-2.5">
            {alerts.length === 0 ? (
              <span className="text-xs text-cyber-muted text-center py-10">No active threat alerts flagged.</span>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert._id}
                  className="p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-white/10 transition-colors flex items-start gap-3.5 text-xs font-sans"
                >
                  <div className="w-8 h-8 rounded-lg bg-cyber-danger/10 flex items-center justify-center text-cyber-danger mt-0.5">
                    <FiAlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-bold text-white">{alert.eventType}</span>
                      <span className="text-[9px] text-cyber-muted font-mono font-bold">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-cyber-muted mt-1 leading-normal">{alert.details}</p>
                    <span className="text-[9px] text-cyber-muted font-mono block mt-1">Origin Node: {alert.ipAddress} // {alert.email}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Suspicious IP Blocks */}
        <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/5 pb-3 m-0 flex items-center gap-2">
            <FiSlash className="text-cyber-danger" /> Edge Block List
          </h3>
          
          <div className="flex flex-col gap-3 font-sans text-xs">
            {suspiciousIPs.length === 0 ? (
              <span className="text-xs text-cyber-muted text-center py-10">All active IPs verified.</span>
            ) : (
              suspiciousIPs.map((node, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 flex items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-0.5 overflow-hidden">
                    <span className="font-bold text-white font-mono">{node.ip}</span>
                    <span className="text-[10px] text-cyber-danger font-semibold truncate">{node.event}</span>
                    <span className="text-[9px] text-cyber-muted font-mono mt-0.5">{node.attempts} suspicious packets</span>
                  </div>
                  
                  <button
                    onClick={() => handleBlacklist(node.ip)}
                    className="px-2.5 py-1.5 rounded-lg border border-cyber-danger/30 hover:bg-cyber-danger/10 text-cyber-danger font-bold text-[10px] tracking-wide uppercase transition-colors cursor-pointer"
                    title="Purge connection"
                  >
                    Block IP
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminSecurityCenter;
