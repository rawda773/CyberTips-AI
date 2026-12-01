import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { FiUsers, FiCpu, FiAlertTriangle, FiActivity, FiFileText, FiShield, FiSliders, FiArrowRight } from 'react-icons/fi';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

// Register Chart.js elements
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { addNotification } = useNotification();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [growthData, setGrowthData] = useState([]);
  const [modelDistribution, setModelDistribution] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [recentContacts, setRecentContacts] = useState([]);

  const fetchAdminStats = async () => {
    try {
      const data = await adminService.getAnalytics();
      if (data.success) {
        setStats(data.stats);
        setGrowthData(data.charts.userGrowth);
        setModelDistribution(data.charts.modelDistribution);
      }
      
      const logsRes = await adminService.getLogs();
      if (logsRes.success) {
        setRecentLogs(logsRes.logs.slice(0, 4));
      }

      const contactsRes = await adminService.getContactInquiries();
      if (contactsRes.success) {
        setRecentContacts(contactsRes.inquiries.slice(0, 4));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminStats();
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Spinner size="lg" color="blue" />
      </div>
    );
  }

  // Growth Chart configurations
  const growthChartData = {
    labels: growthData.map(d => d.month),
    datasets: [
      {
        label: 'Total Registered Nodes',
        data: growthData.map(d => d.count),
        fill: true,
        borderColor: '#8B5CF6',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        tension: 0.3,
        borderWidth: 2,
        pointBackgroundColor: '#38BDF8',
        pointBorderColor: '#fff',
      }
    ]
  };

  // Model shares configurations
  const modelChartData = {
    labels: modelDistribution.map(d => d.model),
    datasets: [
      {
        data: modelDistribution.map(d => d.percentage),
        backgroundColor: [
          '#8B5CF6', // Purple
          '#38BDF8', // Blue
          '#EF4444'  // Danger/Red
        ],
        borderWidth: 1,
        borderColor: '#1F2937'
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
        borderColor: 'rgba(255, 255, 255, 0.05)',
        borderWidth: 1,
        titleColor: '#F8FAFC',
        bodyColor: '#94A3B8',
        padding: 10
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(255, 255, 255, 0.01)' },
        ticks: { color: '#94A3B8', font: { size: 10 } }
      },
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.01)' },
        ticks: { color: '#94A3B8', font: { size: 10 }, stepSize: 1 }
      }
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Admin Control Center</h1>
          <p className="text-sm text-cyber-muted mt-1">Manage users, audit log telemetry, and evaluate model operations.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-cyber-purple/15 border border-cyber-purple/20 text-cyber-purple self-start">
          <span className="w-1.5 h-1.5 rounded-full bg-cyber-purple animate-ping" />
          PRIVILEGED ACCESS SESSION ACTIVE
        </div>
      </div>

      {/* Stats Counter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Stat 1 */}
        <div className="glass-panel border-cyber-purple/15 p-5 rounded-2xl flex items-center justify-between shadow shadow-cyber-purple/5 relative overflow-hidden">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Total User Nodes</span>
            <span className="text-2xl font-bold text-white">{stats?.totalUsers || 0}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center text-cyber-purple">
            <FiUsers className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 2 */}
        <div className="glass-panel border-cyber-purple/15 p-5 rounded-2xl flex items-center justify-between shadow shadow-cyber-purple/5 relative overflow-hidden">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Active Sessions</span>
            <span className="text-2xl font-bold text-white">{stats?.activeUsers || 0}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyber-blue/10 border border-cyber-blue/20 flex items-center justify-center text-cyber-blue">
            <FiActivity className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 3 */}
        <div className="glass-panel border-cyber-purple/15 p-5 rounded-2xl flex items-center justify-between shadow shadow-cyber-purple/5 relative overflow-hidden">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Cumulative AI Requests</span>
            <span className="text-2xl font-bold text-white">{stats?.aiRequests || 0}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center text-cyber-purple">
            <FiCpu className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 4 */}
        <div className="glass-panel border-cyber-purple/15 p-5 rounded-2xl flex items-center justify-between shadow shadow-cyber-purple/5 relative overflow-hidden">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Threat Alerts Blocked</span>
            <span className={`text-2xl font-bold ${stats?.threatAlerts > 0 ? 'text-cyber-danger' : 'text-cyber-success'}`}>
              {stats?.threatAlerts || 0}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyber-danger/10 border border-cyber-danger/20 flex items-center justify-center text-cyber-danger">
            <FiAlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Recent Contact Inquiries */}
      <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl">
        <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
          <h3 className="text-xs font-bold tracking-wide uppercase text-white flex items-center gap-2">
            <FiFileText className="text-cyber-purple" /> Recent Contact Inquiries
          </h3>
          <span className="text-xs text-cyber-muted font-mono">Latest from landing page</span>
        </div>

        {recentContacts.length === 0 ? (
          <p className="text-sm text-cyber-muted">No new inquiries in the last 10 hours.</p>
        ) : (
          <div className="space-y-4">
            {recentContacts.map((item) => (
              <div key={item._id} className="p-4 rounded-2xl bg-cyber-bg/70 border border-white/5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-white">{item.name}</p>
                    <p className="text-xs text-cyber-muted">{item.email}</p>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.24em] text-cyber-purple font-semibold">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-3 text-cyber-text break-words">{item.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* User Growth Line Chart */}
        <div className="lg:col-span-2 glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h3 className="text-xs font-bold tracking-wide uppercase text-white flex items-center gap-2">
              <FiActivity className="text-cyber-purple" /> User Registration Metrics
            </h3>
            <span className="text-[10px] text-cyber-muted font-mono">Growth Timeline</span>
          </div>
          <div className="h-60 relative">
            <Line data={growthChartData} options={chartOptions} />
          </div>
        </div>

        {/* AI Model shares doughnut chart */}
        <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h3 className="text-xs font-bold tracking-wide uppercase text-white flex items-center gap-2">
              <FiCpu className="text-cyber-blue" /> AI Model Workload Share
            </h3>
          </div>
          <div className="h-44 relative flex items-center justify-center">
            <Doughnut data={modelChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
          </div>
          
          {/* Legend indicator */}
          <div className="flex flex-col gap-1.5 text-[10px] text-cyber-muted font-mono mt-2">
            {modelDistribution.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ['#8B5CF6', '#38BDF8', '#EF4444'][idx] }} />
                  <span>{item.model}</span>
                </div>
                <span className="text-cyber-text font-bold">{item.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Action Panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button
          onClick={() => navigate('/admin/users')}
          className="glass-panel border-white/5 p-5 rounded-2xl shadow hover:border-cyber-purple/30 text-left transition-all flex items-center justify-between group cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyber-purple/10 flex items-center justify-center text-cyber-purple">
              <FiUsers className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-cyber-text uppercase tracking-wider">User Nodes Grid</h4>
              <p className="text-[10px] text-cyber-muted mt-0.5">Edit, suspend, delete systems nodes.</p>
            </div>
          </div>
          <FiArrowRight className="w-4 h-4 text-cyber-muted group-hover:text-cyber-purple transition-transform group-hover:translate-x-1" />
        </button>

        <button
          onClick={() => navigate('/admin/logs')}
          className="glass-panel border-white/5 p-5 rounded-2xl shadow hover:border-cyber-blue/30 text-left transition-all flex items-center justify-between group cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyber-blue/10 flex items-center justify-center text-cyber-blue">
              <FiActivity className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-cyber-text uppercase tracking-wider">Security Audits Feed</h4>
              <p className="text-[10px] text-cyber-muted mt-0.5">Inspect real-time authentication logs.</p>
            </div>
          </div>
          <FiArrowRight className="w-4 h-4 text-cyber-muted group-hover:text-cyber-blue transition-transform group-hover:translate-x-1" />
        </button>

        <button
          onClick={() => navigate('/admin/reports')}
          className="glass-panel border-white/5 p-5 rounded-2xl shadow hover:border-cyber-purple/30 text-left transition-all flex items-center justify-between group cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyber-purple/10 flex items-center justify-center text-cyber-purple">
              <FiFileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-cyber-text uppercase tracking-wider">Compile Reports</h4>
              <p className="text-[10px] text-cyber-muted mt-0.5">Export custom PDF security records.</p>
            </div>
          </div>
          <FiArrowRight className="w-4 h-4 text-cyber-muted group-hover:text-cyber-purple transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      {/* Recent Security Logs Feed */}
      <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl">
        <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
          <h3 className="text-xs font-bold tracking-wide uppercase text-white flex items-center gap-2">
            <FiShield className="text-cyber-purple" /> Active Incident Monitor
          </h3>
          <span className="text-xs text-cyber-muted font-mono">Last 4 entries</span>
        </div>

        <div className="flex flex-col gap-2.5">
          {recentLogs.map((log) => {
            const isDanger = log.status === 'failed';
            return (
              <div
                key={log._id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-cyber-bg/40 border border-white/5 hover:border-white/10 transition-all font-sans text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className={`px-2.5 py-1 rounded-md text-[9px] font-mono border font-semibold ${
                    isDanger ? 'bg-cyber-danger/15 border-cyber-danger/25 text-cyber-danger' : 'bg-cyber-success/15 border-cyber-success/25 text-cyber-success'
                  }`}>
                    {log.eventType}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-cyber-text font-medium">{log.details}</span>
                    <span className="text-[9px] text-cyber-muted font-mono">Origin: {log.ipAddress} // {log.email}</span>
                  </div>
                </div>
                <span className="text-[10px] text-cyber-muted font-mono">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
