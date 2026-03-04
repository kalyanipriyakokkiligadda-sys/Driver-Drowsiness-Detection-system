import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Activity,
  AlertTriangle,
  Brain,
  MonitorPlay,
  TrendingUp,
  Eye,
  Clock,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#dc2626'];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [dashRes, analyticsRes] = await Promise.all([
          axios.get('/api/dashboard'),
          axios.get('/api/analytics'),
        ]);
        setData(dashRes.data);
        setAnalytics(analyticsRes.data);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const stats = [
    {
      label: 'Total Sessions',
      value: data.total_sessions,
      icon: MonitorPlay,
      color: 'blue',
      glow: 'glow-blue',
    },
    {
      label: 'Alerts Triggered',
      value: data.total_alerts,
      icon: AlertTriangle,
      color: 'red',
      glow: 'glow-red',
    },
    {
      label: 'Avg Drowsiness',
      value: (data.avg_drowsiness * 100).toFixed(1) + '%',
      icon: Brain,
      color: 'orange',
      glow: 'glow-orange',
    },
    {
      label: 'Alert Rate',
      value: (data.alert_rate * 100).toFixed(1) + '%',
      icon: TrendingUp,
      color: 'green',
      glow: 'glow-green',
    },
  ];

  const colorMap = {
    blue: { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/20' },
    red: { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/20' },
    orange: { bg: 'bg-orange-500/15', text: 'text-orange-400', border: 'border-orange-500/20' },
    green: { bg: 'bg-green-500/15', text: 'text-green-400', border: 'border-green-500/20' },
  };

  // Build alert timeline from recent detections
  const alertTimeline = data.recent_detections
    .slice()
    .reverse()
    .map((d, i) => ({
      time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      drowsiness: +(d.drowsiness_level * 100).toFixed(1),
      ear: +(d.eye_aspect_ratio * 100).toFixed(1),
    }));

  // Pie data
  const pieData = analytics
    ? [
        { name: 'Normal', value: analytics.drowsiness_distribution.normal },
        { name: 'Moderate', value: analytics.drowsiness_distribution.moderate },
        { name: 'Warning', value: analytics.drowsiness_distribution.warning },
        { name: 'Critical', value: analytics.drowsiness_distribution.critical },
      ]
    : [];

  const getAlertBadge = (level) => {
    if (level > 0.75) return { label: 'Critical', cls: 'bg-red-500/20 text-red-400' };
    if (level > 0.55) return { label: 'Warning', cls: 'bg-orange-500/20 text-orange-400' };
    if (level > 0.35) return { label: 'Caution', cls: 'bg-yellow-500/20 text-yellow-400' };
    return { label: 'Normal', cls: 'bg-green-500/20 text-green-400' };
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Real-time drowsiness monitoring overview</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 glass-card">
          <div className="pulse-dot">
            <span className="bg-green-400"></span>
            <span className="bg-green-500"></span>
          </div>
          <span className="text-sm text-green-400 font-medium">System Online</span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const cm = colorMap[s.color];
          return (
            <div key={s.label} className="glass-card-hover p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-xl ${cm.bg} ${cm.border} border`}>
                  <s.icon className={`w-5 h-5 ${cm.text}`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-white">{s.value}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alert Timeline */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <Activity className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-white">Alert Timeline</h2>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={alertTimeline}>
              <defs>
                <linearGradient id="gradDrowsiness" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradEAR" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="time" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(17,24,39,0.95)',
                  border: '1px solid rgba(55,65,81,0.5)',
                  borderRadius: '12px',
                  backdropFilter: 'blur(8px)',
                }}
                labelStyle={{ color: '#9ca3af' }}
              />
              <Area
                type="monotone" dataKey="drowsiness" name="Drowsiness %"
                stroke="#ef4444" fill="url(#gradDrowsiness)" strokeWidth={2}
              />
              <Area
                type="monotone" dataKey="ear" name="EAR %"
                stroke="#3b82f6" fill="url(#gradEAR)" strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Drowsiness Distribution Pie */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <Eye className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">Distribution</h2>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={pieData} cx="50%" cy="45%" innerRadius={55} outerRadius={85}
                dataKey="value" paddingAngle={4} stroke="none"
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i]} />
                ))}
              </Pie>
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                formatter={(val) => <span className="text-xs text-gray-400">{val}</span>}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(17,24,39,0.95)',
                  border: '1px solid rgba(55,65,81,0.5)',
                  borderRadius: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Alerts Table */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <Clock className="w-5 h-5 text-orange-400" />
          <h2 className="text-lg font-semibold text-white">Recent Detections</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-xs uppercase tracking-wider border-b border-gray-800/50">
                <th className="text-left py-3 px-3">Time</th>
                <th className="text-left py-3 px-3">Driver</th>
                <th className="text-left py-3 px-3">Drowsiness</th>
                <th className="text-left py-3 px-3">EAR</th>
                <th className="text-left py-3 px-3">Head Pose</th>
                <th className="text-left py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_detections.slice(0, 10).map((d, i) => {
                const badge = getAlertBadge(d.drowsiness_level);
                return (
                  <tr key={i} className="border-b border-gray-800/30 hover:bg-gray-800/30 transition-colors">
                    <td className="py-3 px-3 text-gray-400">
                      {new Date(d.timestamp).toLocaleString([], {
                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-3 text-gray-200 font-medium">{d.driver_name}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="progress-bar w-20">
                          <div
                            className={`progress-bar-fill ${
                              d.drowsiness_level > 0.75 ? 'bg-red-500' :
                              d.drowsiness_level > 0.55 ? 'bg-orange-500' :
                              d.drowsiness_level > 0.35 ? 'bg-yellow-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${d.drowsiness_level * 100}%` }}
                          />
                        </div>
                        <span className="text-gray-300">{(d.drowsiness_level * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-gray-300">{d.eye_aspect_ratio.toFixed(3)}</td>
                    <td className="py-3 px-3 text-gray-400 capitalize">{d.head_pose}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
