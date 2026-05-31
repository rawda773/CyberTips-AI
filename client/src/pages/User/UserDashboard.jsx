import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { FiZap, FiBookmark, FiAlertOctagon, FiMessageSquare, FiTrendingUp, FiActivity, FiArrowRight, FiShield, FiPlus } from 'react-icons/fi';
import userService from '../../services/user';
import newsService from '../../services/news';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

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

const UserDashboard = () => {
  const navigate = useNavigate();
  const { addNotification } = useNotification();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [threatData, setThreatData] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [syncing, setSyncing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const data = await userService.getDashboardStats();
      if (data.success) {
        setStats(data.stats);
        setThreatData(data.threatOverview);
      }
      
      // Load recent logs
      const logsRes = await adminService.getLogs();
      if (logsRes.success) {
        // Filter user logs or just take first 4 logs
        setRecentLogs(logsRes.logs.slice(0, 4));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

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

  return (
    <div className="flex flex-col gap-6 font-sans text-left">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Operations Control</h1>
          <p className="text-sm text-cyber-muted mt-1">Real-time status overview and terminal actions portal.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-cyber-success/15 border border-cyber-success/20 text-cyber-success self-start">
          <span className="w-1.5 h-1.5 rounded-full bg-cyber-success animate-ping" />
          ALL CONTROL PERIMETERS SECURED
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Stat 1 */}
        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow shadow-black/10">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyber-muted">Vetted Security Tips</span>
            <span className="text-2xl font-bold text-white">{stats?.totalTips || 0}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center text-cyber-purple">
            <FiZap className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 2 */}
        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow shadow-black/10">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyber-muted">Saved Articles</span>
            <span className="text-2xl font-bold text-white">{stats?.newsSaved || 0}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyber-blue/10 border border-cyber-blue/20 flex items-center justify-center text-cyber-blue">
            <FiBookmark className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 3 */}
        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow shadow-black/10">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyber-muted">Incident Log Alerts</span>
            <span className={`text-2xl font-bold ${stats?.threatAlerts > 0 ? 'text-cyber-danger' : 'text-cyber-success'}`}>
              {stats?.threatAlerts || 0}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyber-danger/10 border border-cyber-danger/20 flex items-center justify-center text-cyber-danger">
            <FiAlertOctagon className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 4 */}
        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow shadow-black/10">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyber-muted">Active Chat Rooms</span>
            <span className="text-2xl font-bold text-white">{stats?.totalChats || 0}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center text-cyber-purple">
            <FiMessageSquare className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Charts & Logs Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Threat Overview line chart */}
        <div className="lg:col-span-2 glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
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
        <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <h3 className="text-sm font-bold tracking-wide uppercase text-white flex items-center gap-2 border-b border-white/5 pb-3">
            <FiShield className="text-cyber-purple" /> Quick Operations
          </h3>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => navigate('/dashboard/chat', { state: { createNew: true } })}
              className="flex items-center justify-between p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-cyber-purple/30 hover:bg-cyber-purple/5 transition-all text-left group cursor-pointer"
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
              className="flex items-center justify-between p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-cyber-blue/30 hover:bg-cyber-blue/5 transition-all text-left group cursor-pointer"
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
              className="flex items-center justify-between p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-cyber-purple/30 hover:bg-cyber-purple/5 transition-all text-left group cursor-pointer disabled:opacity-50"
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
