import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  BarChart3,
  TrendingUp,
  Users,
  PieChart as PieIcon,
  Compass,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts';

const DIST_COLORS = ['#22c55e', '#f59e0b', '#f97316', '#ef4444'];
const POSE_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#22c55e'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get('/api/analytics');
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!data) return null;

  const hourlyData = data.hourly_pattern.map((h) => ({
    hour: `${String(h.hour).padStart(2, '0')}:00`,
    drowsiness: +(h.avg_drowsiness * 100).toFixed(1),
    alerts: h.alerts || 0,
    count: h.count,
  }));

  const dailyData = data.daily_trend.map((d) => ({
    date: new Date(d.date).toLocaleDateString([], { month: 'short', day: 'numeric' }),
    drowsiness: +(d.avg_drowsiness * 100).toFixed(1),
    detections: d.detections,
    alerts: d.alerts || 0,
  }));

  const distData = [
    { name: 'Normal (<30%)', value: data.drowsiness_distribution.normal },
    { name: 'Moderate (30-55%)', value: data.drowsiness_distribution.moderate },
    { name: 'Warning (55-75%)', value: data.drowsiness_distribution.warning },
    { name: 'Critical (>75%)', value: data.drowsiness_distribution.critical },
  ];

  const driverData = data.driver_stats.map((d) => ({
    name: d.driver_name.split(' ')[0],
    drowsiness: +(d.avg_drowsiness * 100).toFixed(1),
    alerts: d.alerts || 0,
    total: d.total,
    alertRate: d.total > 0 ? +((d.alerts / d.total) * 100).toFixed(1) : 0,
  }));

  const tooltipStyle = {
    backgroundColor: 'rgba(17,24,39,0.95)',
    border: '1px solid rgba(55,65,81,0.5)',
    borderRadius: '12px',
    backdropFilter: 'blur(8px)',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-gray-500 text-sm mt-1">In-depth drowsiness patterns and driver fatigue analysis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Drowsiness Pattern */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-white">Hourly Drowsiness Pattern</h2>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={hourlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="hour" stroke="#6b7280" tick={{ fontSize: 10 }} interval={2} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#9ca3af' }} />
              <Bar dataKey="drowsiness" name="Avg Drowsiness %" radius={[6, 6, 0, 0]}>
                {hourlyData.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.drowsiness > 55 ? '#ef4444' : entry.drowsiness > 35 ? '#f59e0b' : '#3b82f6'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Weekly Trend */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">Daily Trend (14 Days)</h2>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={dailyData}>
              <defs>
                <linearGradient id="gradDaily" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradAlerts" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 10 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#9ca3af' }} />
              <Area
                type="monotone" dataKey="drowsiness" name="Avg Drowsiness %"
                stroke="#06b6d4" fill="url(#gradDaily)" strokeWidth={2}
              />
              <Area
                type="monotone" dataKey="alerts" name="Alerts"
                stroke="#ef4444" fill="url(#gradAlerts)" strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Alert Severity Distribution */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <PieIcon className="w-5 h-5 text-orange-400" />
            <h2 className="text-lg font-semibold text-white">Alert Severity Distribution</h2>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={distData} cx="50%" cy="45%" innerRadius={60} outerRadius={95}
                dataKey="value" paddingAngle={3} stroke="none"
              >
                {distData.map((_, i) => (
                  <Cell key={i} fill={DIST_COLORS[i]} />
                ))}
              </Pie>
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                formatter={(val) => <span className="text-xs text-gray-400">{val}</span>}
              />
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Driver Fatigue Correlation */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <Users className="w-5 h-5 text-purple-400" />
            <h2 className="text-lg font-semibold text-white">Driver Fatigue Comparison</h2>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={driverData} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="#1f2937" />
              <PolarAngleAxis dataKey="name" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis stroke="#374151" tick={{ fontSize: 10 }} />
              <Radar
                name="Avg Drowsiness %" dataKey="drowsiness"
                stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.25} strokeWidth={2}
              />
              <Radar
                name="Alert Rate %" dataKey="alertRate"
                stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} strokeWidth={2}
              />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                formatter={(val) => <span className="text-xs text-gray-400">{val}</span>}
              />
              <Tooltip contentStyle={tooltipStyle} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Head Pose Distribution */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <Compass className="w-5 h-5 text-green-400" />
          <h2 className="text-lg font-semibold text-white">Head Pose Distribution</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {data.head_pose_distribution.map((p, i) => {
            const total = data.head_pose_distribution.reduce((s, x) => s + x.count, 0);
            const pct = ((p.count / total) * 100).toFixed(1);
            return (
              <div key={p.head_pose} className="p-4 rounded-xl bg-gray-800/40 border border-gray-700/30 text-center">
                <div
                  className="w-10 h-10 mx-auto rounded-xl flex items-center justify-center mb-2"
                  style={{ backgroundColor: POSE_COLORS[i % POSE_COLORS.length] + '22' }}
                >
                  <span className="text-lg capitalize" style={{ color: POSE_COLORS[i % POSE_COLORS.length] }}>
                    {p.head_pose.charAt(0).toUpperCase()}
                  </span>
                </div>
                <p className="text-white font-bold text-lg">{pct}%</p>
                <p className="text-gray-500 text-xs capitalize">{p.head_pose}</p>
                <p className="text-gray-600 text-xs">{p.count} readings</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Driver Stats Table */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <Users className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-semibold text-white">Driver Performance Summary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-xs uppercase tracking-wider border-b border-gray-800/50">
                <th className="text-left py-3 px-4">Driver</th>
                <th className="text-left py-3 px-4">Total Detections</th>
                <th className="text-left py-3 px-4">Alerts</th>
                <th className="text-left py-3 px-4">Alert Rate</th>
                <th className="text-left py-3 px-4">Avg Drowsiness</th>
                <th className="text-left py-3 px-4">Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {driverData.map((d, i) => {
                const risk = d.alertRate > 50 ? 'High' : d.alertRate > 25 ? 'Medium' : 'Low';
                const riskCls = risk === 'High' ? 'bg-red-500/20 text-red-400'
                  : risk === 'Medium' ? 'bg-orange-500/20 text-orange-400'
                  : 'bg-green-500/20 text-green-400';
                return (
                  <tr key={i} className="border-b border-gray-800/30 hover:bg-gray-800/30 transition-colors">
                    <td className="py-3 px-4 text-gray-200 font-medium">{data.driver_stats[i].driver_name}</td>
                    <td className="py-3 px-4 text-gray-300">{d.total}</td>
                    <td className="py-3 px-4 text-red-400 font-medium">{d.alerts}</td>
                    <td className="py-3 px-4 text-gray-300">{d.alertRate}%</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="progress-bar w-20">
                          <div
                            className={`progress-bar-fill ${
                              d.drowsiness > 55 ? 'bg-red-500' : d.drowsiness > 35 ? 'bg-orange-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${d.drowsiness}%` }}
                          />
                        </div>
                        <span className="text-gray-300">{d.drowsiness}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${riskCls}`}>
                        {risk}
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