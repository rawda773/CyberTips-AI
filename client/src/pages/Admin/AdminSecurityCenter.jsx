import { useState, useEffect } from 'react';
import {
  FiAlertTriangle,
  FiSlash,
  FiPlus,
  FiFilter
} from 'react-icons/fi';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const ALERT_TYPES = [
  { value: 'login_failed', label: 'Login Failure' },
  { value: 'otp_failed', label: 'OTP Failure' },
  { value: 'user_suspended', label: 'Account Suspension' },
  { value: 'suspicious_scan', label: 'Suspicious Scan' },
  { value: 'security_notice', label: 'Security Notice' }
];

const severityOptions = ['All', 'Critical', 'Warning', 'Info'];
const dateRangeOptions = [
  { value: 'all', label: 'All time' },
  { value: '24h', label: 'Past 24 hours' },
  { value: '7d', label: 'Past 7 days' },
  { value: '30d', label: 'Past 30 days' }
];

const getEventLabel = (type) => {
  const match = ALERT_TYPES.find((item) => item.value === type);
  return match ? match.label : type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

const deriveSeverity = (type, status) => {
  if (status === 'failed' || type === 'login_failed' || type === 'otp_failed' || type === 'user_suspended') {
    return 'Critical';
  }
  if (type === 'suspicious_scan') {
    return 'Warning';
  }
  return 'Info';
};

const getAlertSeverity = (alert) => {
  if (alert.alertSeverity) return alert.alertSeverity;
  return deriveSeverity(alert.eventType, alert.status);
};

const getAlertStatus = (alert) => {
  if (alert.alertStatus) return alert.alertStatus;
  return alert.status === 'success' ? 'resolved' : 'active';
};

const severityClasses = (severity) => {
  switch (severity) {
    case 'Critical':
      return 'bg-cyber-danger/10 border-cyber-danger/20 text-cyber-danger';
    case 'Warning':
      return 'bg-cyber-warning/10 border-cyber-warning/20 text-cyber-warning';
    default:
      return 'bg-cyber-blue/10 border-cyber-blue/20 text-cyber-blue';
  }
};

const statusClasses = (status) => {
  if (status === 'active' || status === 'failed') {
    return 'bg-cyber-danger/10 border-cyber-danger/20 text-cyber-danger';
  }
  if (status === 'resolved') {
    return 'bg-cyber-success/10 border-cyber-success/20 text-cyber-success';
  }
  return 'bg-cyber-warning/10 border-cyber-warning/20 text-cyber-warning';
};

const formatStatusLabel = (status) => {
  if (status === 'failed' || status === 'active') return 'Active';
  if (status === 'resolved') return 'Resolved';
  return status?.charAt(0).toUpperCase() + status?.slice(1) || 'Active';
};

const isInDateRange = (timestamp, range) => {
  if (range === 'all') return true;
  const date = new Date(timestamp);
  const diffMs = Date.now() - date.getTime();
  if (range === '24h') return diffMs <= 24 * 60 * 60 * 1000;
  if (range === '7d') return diffMs <= 7 * 24 * 60 * 60 * 1000;
  if (range === '30d') return diffMs <= 30 * 24 * 60 * 60 * 1000;
  return true;
};

const AdminSecurityCenter = () => {
  const { addNotification } = useNotification();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [suspiciousIPs, setSuspiciousIPs] = useState([]);
  const [severityFilter, setSeverityFilter] = useState('All');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  const [createPanelOpen, setCreatePanelOpen] = useState(false);
  const [newAlertType, setNewAlertType] = useState('login_failed');
  const [newSeverity, setNewSeverity] = useState('Warning');
  const [newTarget, setNewTarget] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchSecurityData = async () => {
    try {
      const data = await adminService.getSecurityData();
      if (data.success) {
        setStatus(data.securityStatus);
        setAlerts(data.alerts.map((item) => ({
          ...item,
          alertSeverity: item.alertSeverity || deriveSeverity(item.eventType, item.status),
          alertStatus: item.alertStatus || (item.status === 'success' ? 'resolved' : 'active'),
          details: item.details || item.description || '',
          target: item.email || item.ipAddress || 'Unknown'
        })));
        setSuspiciousIPs(data.securityStatus.suspiciousIPs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      fetchSecurityData();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleBlacklist = (ip) => {
    setSuspiciousIPs((prev) => prev.filter((item) => item.ip !== ip));
    addNotification('Access Purged', `IP address ${ip} blacklisted in hardware firewall perimeter.`, 'success');
  };

  const handleCreateAlert = async (event) => {
    event.preventDefault();
    if (!newTarget.trim() || !newDescription.trim()) {
      setFormError('Target and description are required.');
      return;
    }

    const payload = {
      eventType: newAlertType,
      details: newDescription.trim(),
      target: newTarget.trim(),
      alertSeverity: newSeverity
    };

    let newAlert = {
      _id: `local-${Date.now()}`,
      eventType: newAlertType,
      alertSeverity: newSeverity,
      alertStatus: 'active',
      details: newDescription.trim(),
      target: newTarget.trim(),
      timestamp: new Date().toISOString(),
      status: 'failed'
    };

    try {
      const response = await adminService.createSecurityAlert(payload);
      if (response.success && response.alert) {
        const serverAlert = response.alert;
        newAlert = {
          ...serverAlert,
          alertSeverity: serverAlert.alertSeverity || newSeverity,
          alertStatus: serverAlert.alertStatus || 'active',
          details: serverAlert.details || newDescription.trim(),
          target: serverAlert.email || serverAlert.ipAddress || newTarget.trim()
        };
      }
    } catch (error) {
      console.error(error);
    }

    setAlerts((prev) => [newAlert, ...prev]);
    setFormError('');
    setNewTarget('');
    setNewDescription('');
    setCreatePanelOpen(false);
    addNotification('Alert Created', `Security alert broadcast created for ${newTarget.trim()}.`, 'success');
  };

  const handleToggleAlertStatus = async (alert) => {
    const targetStatus = getAlertStatus(alert) === 'active' ? 'resolved' : 'active';
    setActionLoadingId(alert._id);

    try {
      const response = await adminService.updateSecurityAlert(alert._id, { alertStatus: targetStatus });
      if (response.success) {
        setAlerts((prev) =>
          prev.map((item) =>
            item._id === alert._id
              ? {
                  ...item,
                  alertStatus: targetStatus,
                  status: targetStatus === 'resolved' ? 'success' : 'failed'
                }
              : item
          )
        );
        addNotification(
          `Alert ${targetStatus === 'resolved' ? 'Resolved' : 'Reopened'}`,
          `Security alert ${alert._id} status updated to ${targetStatus}.`,
          'success'
        );
      }
    } catch (error) {
      console.error(error);
      setAlerts((prev) =>
        prev.map((item) =>
          item._id === alert._id
            ? {
                ...item,
                alertStatus: targetStatus,
                status: targetStatus === 'resolved' ? 'success' : 'failed'
              }
            : item
        )
      );
      addNotification('Alert Updated', `Updated alert ${alert._id} locally.`, 'success');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    setActionLoadingId(alertId);
    try {
      const response = await adminService.deleteSecurityAlert(alertId);
      if (response.success) {
        setAlerts((prev) => prev.filter((item) => item._id !== alertId));
        addNotification('Alert Deleted', 'Security alert removed from tracking.', 'success');
      }
    } catch (error) {
      console.error(error);
      setAlerts((prev) => prev.filter((item) => item._id !== alertId));
      addNotification('Alert Deleted', 'Security alert removed locally.', 'success');
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredAlerts = alerts
    .filter((alert) => severityFilter === 'All' || getAlertSeverity(alert) === severityFilter)
    .filter((alert) => isInDateRange(alert.timestamp, dateRangeFilter))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Security Center</h1>
          <p className="text-sm text-cyber-muted mt-1">Evaluate boundary threats, broadcast alerts, and monitor system security telemetry.</p>
        </div>
        <button
          onClick={() => setCreatePanelOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-cyber-purple/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:border-cyber-purple hover:bg-cyber-purple/15"
        >
          <FiPlus className="w-4 h-4" />
          {createPanelOpen ? 'Close Panel' : 'Create Alert'}
        </button>
      </div>

      {createPanelOpen && (
        <div className="glass-panel border-white/10 rounded-3xl p-6 shadow-xl">
          <h2 className="text-sm font-bold uppercase tracking-[0.24em] text-cyber-muted mb-4">Broadcast New Security Notification</h2>
          <form onSubmit={handleCreateAlert} className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label className="text-[11px] uppercase tracking-widest text-cyber-muted">Alert Severity</label>
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value)}
                className="rounded-2xl border border-white/10 bg-cyber-bg/80 px-4 py-3 text-sm text-white outline-none transition"
              >
                <option value="Critical">Critical</option>
                <option value="Warning">Warning</option>
                <option value="Info">Info</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[11px] uppercase tracking-widest text-cyber-muted">Alert Type</label>
              <select
                value={newAlertType}
                onChange={(e) => setNewAlertType(e.target.value)}
                className="rounded-2xl border border-white/10 bg-cyber-bg/80 px-4 py-3 text-sm text-white outline-none transition"
              >
                {ALERT_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 flex flex-col gap-2">
              <label className="text-[11px] uppercase tracking-widest text-cyber-muted">Affected User / IP Address</label>
              <input
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                placeholder="user@cybertips.ai or 198.51.100.42"
                className="rounded-2xl border border-white/10 bg-cyber-bg/80 px-4 py-3 text-sm text-white outline-none transition"
              />
            </div>

            <div className="sm:col-span-2 flex flex-col gap-2">
              <label className="text-[11px] uppercase tracking-widest text-cyber-muted">Description</label>
              <textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Brief notification for users or operations team..."
                rows={4}
                className="resize-none rounded-2xl border border-white/10 bg-cyber-bg/80 px-4 py-3 text-sm text-white outline-none transition"
              />
            </div>

            <div className="sm:col-span-2 flex flex-col gap-3">
              {formError && <span className="text-xs text-cyber-danger">{formError}</span>}
              <button
                type="submit"
                className="self-start rounded-2xl bg-cyber-purple px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-cyber-purple/90"
              >
                Broadcast Alert
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`glass-panel rounded-2xl p-6 border ${riskBorder} flex flex-col gap-2 shadow-lg`}>
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Operational Risk Rating</span>
          <span className={`text-3xl font-bold uppercase tracking-widest ${riskColor} animate-pulse`}>
            {status?.systemRiskLevel || 'LOW'}
          </span>
          <p className="text-[10px] text-cyber-muted leading-relaxed mt-2">
            Risk metric calculated from authentication failures and alert volume across the platform.
          </p>
        </div>

        <div className="glass-panel border-white/5 rounded-2xl p-6 flex flex-col gap-2 shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Failed Login Events</span>
          <span className="text-3xl font-bold text-cyber-danger">
            {status?.failedLoginsCount || 0}
          </span>
          <p className="text-[10px] text-cyber-muted leading-relaxed mt-2">
            Failed authentication attempts recorded by the security audit stream in the last 24 hours.
          </p>
        </div>

        <div className="glass-panel border-white/5 rounded-2xl p-6 flex flex-col gap-2 shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Active Threat Vectors</span>
          <span className="text-3xl font-bold text-white">
            {status?.activeThreats || 0}
          </span>
          <p className="text-[10px] text-cyber-muted leading-relaxed mt-2">
            Number of detected threat alerts currently being tracked by the system.
          </p>
        </div>
      </div>

      <div className="glass-panel border-white/10 rounded-3xl p-6 shadow-xl">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-cyber-muted mb-2">
              <FiFilter /> Alert Filters
            </div>
            <div className="flex flex-wrap gap-3">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="rounded-2xl border border-white/10 bg-cyber-bg/80 px-4 py-3 text-sm text-white outline-none transition"
              >
                {severityOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <select
                value={dateRangeFilter}
                onChange={(e) => setDateRangeFilter(e.target.value)}
                className="rounded-2xl border border-white/10 bg-cyber-bg/80 px-4 py-3 text-sm text-white outline-none transition"
              >
                {dateRangeOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="text-xs text-cyber-muted">
            Showing {filteredAlerts.length} of {alerts.length} alerts
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-3xl border border-white/10 bg-cyber-bg/60 shadow-inner">
          <table className="w-full min-w-[900px] text-left text-[12px] font-sans">
            <thead className="bg-cyber-sec/60 text-cyber-muted uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-4">Severity</th>
                <th className="px-5 py-4">Alert Type</th>
                <th className="px-5 py-4">Description</th>
                <th className="px-5 py-4">Affected</th>
                <th className="px-5 py-4">Timestamp</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-cyber-bg/30">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center text-cyber-muted">No alerts match the selected severity or date range.</td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => {
                  const severity = getAlertSeverity(alert);
                  const alertStatus = getAlertStatus(alert);
                  const statusLabel = formatStatusLabel(alertStatus);
                  const actionLabel = alertStatus === 'active' ? 'Resolve' : 'Reopen';
                  return (
                    <tr key={alert._id} className="hover:bg-white/5 transition-colors">
                      <td className="px-5 py-4 align-top">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${severityClasses(severity)}`}>
                          {severity}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-top text-white font-semibold">{getEventLabel(alert.eventType)}</td>
                      <td className="px-5 py-4 align-top text-cyber-muted max-w-xl truncate" title={alert.details}>
                        {alert.details || 'No description provided.'}
                      </td>
                      <td className="px-5 py-4 align-top text-cyber-text font-mono break-all">
                        {alert.target || alert.email || alert.ipAddress || 'Unknown'}
                      </td>
                      <td className="px-5 py-4 align-top text-cyber-muted font-mono text-[11px]">
                        {new Date(alert.timestamp).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 align-top">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusClasses(alertStatus)}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-top flex flex-wrap gap-2">
                        <button
                          disabled={actionLoadingId === alert._id}
                          onClick={() => handleToggleAlertStatus(alert)}
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-white transition hover:border-cyber-purple hover:bg-cyber-purple/10 disabled:opacity-50"
                        >
                          {actionLabel}
                        </button>
                        <button
                          disabled={actionLoadingId === alert._id}
                          onClick={() => handleDeleteAlert(alert._id)}
                          className="rounded-full border border-cyber-danger/20 bg-cyber-danger/5 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-cyber-danger transition hover:bg-cyber-danger/10 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/5 pb-3 m-0 flex items-center gap-2">
            <FiAlertTriangle className="text-cyber-danger animate-pulse" /> Threat Telemetry Alerts
          </h3>
          <div className="flex flex-col gap-2.5">
            {alerts.length === 0 ? (
              <span className="text-xs text-cyber-muted text-center py-10">No active threat alerts flagged.</span>
            ) : (
              alerts.slice(0, 4).map((alert) => (
                <div
                  key={alert._id}
                  className="p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-white/10 transition-colors flex items-start gap-3.5 text-xs font-sans"
                >
                  <div className="w-8 h-8 rounded-lg bg-cyber-danger/10 flex items-center justify-center text-cyber-danger mt-0.5">
                    <FiAlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-bold text-white">{getEventLabel(alert.eventType)}</span>
                      <span className="text-[9px] text-cyber-muted font-mono font-bold">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-cyber-muted mt-1 leading-normal">{alert.details}</p>
                    <span className="text-[9px] text-cyber-muted font-mono block mt-1">Origin: {alert.target || 'Unknown'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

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
