import { useState, useEffect } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { FiTrendingUp, FiCpu, FiUsers, FiActivity, FiActivity as FiActivityIcon } from 'react-icons/fi';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const AdminAnalytics = () => {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [aiMetrics, setAiMetrics] = useState(null);

  const fetchAnalytics = async () => {
    try {
      const data = await adminService.getAnalytics();
      if (data.success) {
        setAnalytics(data);
      }
      const aiData = await adminService.getAIMonitoring();
      if (aiData.success) {
        setAiMetrics(aiData.metrics);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Spinner size="lg" color="blue" />
      </div>
    );
  }

  // Chart 1: Traffic requests (simulated API hits)
  const trafficChartData = {
    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
    datasets: [
      {
        label: 'API Request Load',
        data: [120, 85, 340, 510, 480, 290],
        fill: true,
        borderColor: '#38BDF8',
        backgroundColor: 'rgba(56, 189, 248, 0.05)',
        borderWidth: 2,
        tension: 0.3
      }
    ]
  };

  // Chart 2: User engagement stats (active nodes by hour)
  const userEngageData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Active IP Nodes',
        data: [42, 58, 65, 80, 72, 35, 40],
        backgroundColor: '#8B5CF6',
        borderRadius: 6
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#111827',
        titleColor: '#F8FAFC',
        bodyColor: '#94A3B8',
        borderColor: 'rgba(255, 255, 255, 0.05)',
        borderWidth: 1
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#94A3B8', font: { size: 10 } } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.02)' }, ticks: { color: '#94A3B8', font: { size: 10 } } }
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Traffic & User Analytics</h1>
          <p className="text-sm text-cyber-muted mt-1">Examine resource allocation, system traffic curves, and user patterns.</p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Avg API Request Speed</span>
            <span className="text-xl font-bold text-cyber-blue">{aiMetrics?.avgResponseTime || '1.45s'}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyber-blue/10 flex items-center justify-center text-cyber-blue">
            <FiActivityIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Total Cumulative Tokens</span>
            <span className="text-xl font-bold text-white">{aiMetrics?.totalTokens?.toLocaleString() || '14,502'}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyber-purple/10 flex items-center justify-center text-cyber-purple">
            <FiCpu className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel border-white/5 p-5 rounded-2xl flex items-center justify-between shadow">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">Weekly active IPs</span>
            <span className="text-xl font-bold text-white">80 unique nodes</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyber-purple/10 flex items-center justify-center text-cyber-purple">
            <FiUsers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Display grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* API Traffic Line Chart */}
        <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h3 className="text-xs font-bold tracking-wide uppercase text-white flex items-center gap-2">
              <FiTrendingUp className="text-cyber-blue" /> Server API load (24 Hours)
            </h3>
          </div>
          <div className="h-60 relative">
            <Line data={trafficChartData} options={chartOptions} />
          </div>
        </div>

        {/* User Engagement Bar Chart */}
        <div className="glass-panel border-white/5 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h3 className="text-xs font-bold tracking-wide uppercase text-white flex items-center gap-2">
              <FiUsers className="text-cyber-purple" /> Weekly User Active metrics
            </h3>
          </div>
          <div className="h-60 relative">
            <Bar data={userEngageData} options={chartOptions} />
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminAnalytics;
