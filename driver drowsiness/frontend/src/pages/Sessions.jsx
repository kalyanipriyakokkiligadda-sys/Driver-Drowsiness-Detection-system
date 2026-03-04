import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  MonitorPlay,
  Play,
  Square,
  Clock,
  AlertTriangle,
  Brain,
  User,
  Activity,
  CheckCircle2,
} from 'lucide-react';

export default function Sessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [driverName, setDriverName] = useState('');
  const [starting, setStarting] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionLogs, setSessionLogs] = useState([]);

  const fetchSessions = async () => {
    try {
      const res = await axios.get('/api/sessions');
      setSessions(res.data.sessions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSessions(); }, []);

  const startSession = async () => {
    if (!driverName.trim()) {
      toast.error('Enter a driver name');
      return;
    }
    setStarting(true);
    try {
      const res = await axios.post('/api/session/start', { driver_name: driverName.trim() });
      toast.success(`Session started for ${driverName}`);
      setDriverName('');
      fetchSessions();
    } catch (err) {
      toast.error('Failed to start session');
    } finally {
      setStarting(false);
    }
  };

  const endSession = async (sid) => {
    try {
      await axios.post('/api/session/end', { session_id: sid });
      toast.success('Session ended');
      fetchSessions();
    } catch (err) {
      toast.error('Failed to end session');
    }
  };

  const viewSession = async (session) => {
    setSelectedSession(session);
    try {
      const res = await axios.get('/api/logs', { params: { session_id: session.id, per_page: 50 } });
      setSessionLogs(res.data.logs);
    } catch (err) {
      console.error(err);
    }
  };

  const formatDuration = (mins) => {
    if (!mins) return 'Active';
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Monitoring Sessions</h1>
        <p className="text-gray-500 text-sm mt-1">Manage and review driver monitoring sessions</p>
      </div>

      {/* Start Session Card */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Play className="w-5 h-5 text-green-400" />
          <h2 className="text-lg font-semibold text-white">Start New Session</h2>
        </div>
        <div className="flex gap-3">
          <input
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
            placeholder="Enter driver name..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-gray-800/60 border border-gray-700/50
                       text-white placeholder-gray-500 text-sm focus:outline-none focus:border-blue-500/50
                       focus:ring-2 focus:ring-blue-500/20 transition-all"
            onKeyDown={(e) => e.key === 'Enter' && startSession()}
          />
          <button onClick={startSession} disabled={starting} className="btn-gradient-green flex items-center gap-2">
            <Play className="w-4 h-4" />
            Start Session
          </button>
        </div>
      </div>

      {/* Session Detail Modal */}
      {selectedSession && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-400" />
              <h2 className="text-lg font-semibold text-white">
                Session: {selectedSession.driver_name}
              </h2>
            </div>
            <button
              onClick={() => setSelectedSession(null)}
              className="text-gray-500 hover:text-gray-300 text-sm"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-5">
            <div className="p-3 rounded-xl bg-gray-800/40 border border-gray-700/30">
              <p className="text-xs text-gray-500">Detections</p>
              <p className="text-xl font-bold text-white">{selectedSession.total_detections}</p>
            </div>
            <div className="p-3 rounded-xl bg-gray-800/40 border border-gray-700/30">
              <p className="text-xs text-gray-500">Alerts</p>
              <p className="text-xl font-bold text-red-400">{selectedSession.alert_count}</p>
            </div>
            <div className="p-3 rounded-xl bg-gray-800/40 border border-gray-700/30">
              <p className="text-xs text-gray-500">Avg Drowsiness</p>
              <p className="text-xl font-bold text-orange-400">
                {(selectedSession.avg_drowsiness * 100).toFixed(1)}%
              </p>
            </div>
          </div>
          {sessionLogs.length > 0 && (
            <div className="overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-900">
                  <tr className="text-gray-500 text-xs uppercase tracking-wider border-b border-gray-800/50">
                    <th className="text-left py-2 px-3">Time</th>
                    <th className="text-left py-2 px-3">Drowsiness</th>
                    <th className="text-left py-2 px-3">EAR</th>
                    <th className="text-left py-2 px-3">Yawn</th>
                    <th className="text-left py-2 px-3">Pose</th>
                    <th className="text-left py-2 px-3">Alert</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionLogs.map((log, i) => (
                    <tr key={i} className="border-b border-gray-800/30">
                      <td className="py-2 px-3 text-gray-400">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <div className="progress-bar w-16">
                            <div
                              className={`progress-bar-fill ${
                                log.drowsiness_level > 0.55 ? 'bg-red-500' : 'bg-green-500'
                              }`}
                              style={{ width: `${log.drowsiness_level * 100}%` }}
                            />
                          </div>
                          <span className="text-gray-300 text-xs">{(log.drowsiness_level * 100).toFixed(0)}%</span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-gray-300">{log.eye_aspect_ratio.toFixed(3)}</td>
                      <td className="py-2 px-3">
                        <span className={log.yawn_detected ? 'text-red-400' : 'text-green-400'}>
                          {log.yawn_detected ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-400 capitalize">{log.head_pose}</td>
                      <td className="py-2 px-3">
                        {log.alert_triggered ? (
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Sessions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {sessions.map((s) => (
          <div key={s.id} className="glass-card-hover p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${
                  s.status === 'active'
                    ? 'bg-green-500/15 border border-green-500/20'
                    : 'bg-gray-700/30 border border-gray-700/30'
                }`}>
                  <User className={`w-4 h-4 ${s.status === 'active' ? 'text-green-400' : 'text-gray-500'}`} />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{s.driver_name}</p>
                  <p className="text-gray-500 text-xs">
                    {new Date(s.started_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                s.status === 'active'
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-gray-700/40 text-gray-400'
              }`}>
                {s.status === 'active' ? 'Active' : 'Completed'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1">
                  <Clock className="w-3 h-3 text-gray-500" />
                  <p className="text-xs text-gray-500">Duration</p>
                </div>
                <p className="text-sm font-semibold text-white mt-0.5">{formatDuration(s.duration_minutes)}</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-gray-500" />
                  <p className="text-xs text-gray-500">Alerts</p>
                </div>
                <p className="text-sm font-semibold text-red-400 mt-0.5">{s.alert_count}</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1">
                  <Brain className="w-3 h-3 text-gray-500" />
                  <p className="text-xs text-gray-500">Avg</p>
                </div>
                <p className="text-sm font-semibold text-orange-400 mt-0.5">
                  {(s.avg_drowsiness * 100).toFixed(0)}%
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => viewSession(s)}
                className="flex-1 px-3 py-2 rounded-xl text-xs font-medium text-gray-300
                           bg-gray-800/60 border border-gray-700/40 hover:bg-gray-700/60
                           transition-all duration-200"
              >
                View Details
              </button>
              {s.status === 'active' && (
                <button
                  onClick={() => endSession(s.id)}
                  className="btn-gradient-red text-xs px-3 py-2 flex items-center gap-1.5"
                >
                  <Square className="w-3 h-3" />
                  End
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {sessions.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-600">
          <MonitorPlay className="w-12 h-12 mb-3 opacity-30" />
          <p className="text-sm">No sessions yet. Start your first monitoring session above.</p>
        </div>
      )}
    </div>
  );
}
