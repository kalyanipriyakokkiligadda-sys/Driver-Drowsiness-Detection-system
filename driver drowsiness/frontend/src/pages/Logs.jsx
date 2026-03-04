import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import {
  ScrollText,
  ChevronLeft,
  ChevronRight,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Search,
  X,
} from 'lucide-react';

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [perPage] = useState(15);
  const [driver, setDriver] = useState('');
  const [alertOnly, setAlertOnly] = useState(false);
  const [driverInput, setDriverInput] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, per_page: perPage };
      if (driver) params.driver = driver;
      if (alertOnly) params.alert_only = 'true';
      const res = await axios.get('/api/logs', { params });
      setLogs(res.data.logs);
      setTotalPages(res.data.total_pages);
      setTotal(res.data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, perPage, driver, alertOnly]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const applyDriverFilter = () => {
    setDriver(driverInput.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setDriver('');
    setDriverInput('');
    setAlertOnly(false);
    setPage(1);
  };

  const getAlertBadge = (level) => {
    if (level > 0.75) return { label: 'Critical', cls: 'bg-red-500/20 text-red-400' };
    if (level > 0.55) return { label: 'Warning', cls: 'bg-orange-500/20 text-orange-400' };
    if (level > 0.35) return { label: 'Caution', cls: 'bg-yellow-500/20 text-yellow-400' };
    return { label: 'Normal', cls: 'bg-green-500/20 text-green-400' };
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Detection Logs</h1>
          <p className="text-gray-500 text-sm mt-1">
            Complete detection history &middot; {total.toLocaleString()} records
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <Filter className="w-4 h-4 text-gray-500" />
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                value={driverInput}
                onChange={(e) => setDriverInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyDriverFilter()}
                placeholder="Filter by driver name..."
                className="pl-9 pr-3 py-2 rounded-xl bg-gray-800/60 border border-gray-700/50
                           text-white placeholder-gray-500 text-sm focus:outline-none
                           focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all w-56"
              />
            </div>
            <button
              onClick={applyDriverFilter}
              className="px-3 py-2 rounded-xl text-xs font-medium bg-blue-600/20 text-blue-400
                         border border-blue-500/20 hover:bg-blue-600/30 transition-all"
            >
              Search
            </button>
          </div>

          <button
            onClick={() => { setAlertOnly(!alertOnly); setPage(1); }}
            className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all flex items-center gap-1.5 ${
              alertOnly
                ? 'bg-red-500/20 text-red-400 border-red-500/30'
                : 'bg-gray-800/60 text-gray-400 border-gray-700/50 hover:bg-gray-700/60'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Alerts Only
          </button>

          {(driver || alertOnly) && (
            <button
              onClick={clearFilters}
              className="px-3 py-2 rounded-xl text-xs font-medium text-gray-400
                         bg-gray-800/60 border border-gray-700/50 hover:bg-gray-700/60
                         transition-all flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs uppercase tracking-wider border-b border-gray-800/50 bg-gray-900/40">
                  <th className="text-left py-3 px-4">ID</th>
                  <th className="text-left py-3 px-4">Timestamp</th>
                  <th className="text-left py-3 px-4">Driver</th>
                  <th className="text-left py-3 px-4">Drowsiness</th>
                  <th className="text-left py-3 px-4">EAR</th>
                  <th className="text-left py-3 px-4">Yawn</th>
                  <th className="text-left py-3 px-4">Head Pose</th>
                  <th className="text-left py-3 px-4">Alert</th>
                  <th className="text-left py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const badge = getAlertBadge(log.drowsiness_level);
                  return (
                    <tr
                      key={log.id}
                      className="border-b border-gray-800/30 hover:bg-gray-800/30 transition-colors"
                    >
                      <td className="py-3 px-4 text-gray-600 font-mono text-xs">#{log.id}</td>
                      <td className="py-3 px-4 text-gray-400 text-xs">
                        {new Date(log.timestamp).toLocaleString([], {
                          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4 text-gray-200 font-medium">{log.driver_name}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="progress-bar w-16">
                            <div
                              className={`progress-bar-fill ${
                                log.drowsiness_level > 0.75 ? 'bg-red-500'
                                : log.drowsiness_level > 0.55 ? 'bg-orange-500'
                                : log.drowsiness_level > 0.35 ? 'bg-yellow-500'
                                : 'bg-green-500'
                              }`}
                              style={{ width: `${log.drowsiness_level * 100}%` }}
                            />
                          </div>
                          <span className="text-gray-300 text-xs">
                            {(log.drowsiness_level * 100).toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-300 font-mono text-xs">
                        {log.eye_aspect_ratio.toFixed(3)}
                      </td>
                      <td className="py-3 px-4">
                        {log.yawn_detected ? (
                          <span className="text-red-400 text-xs font-medium">Yes</span>
                        ) : (
                          <span className="text-gray-500 text-xs">No</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-400 capitalize text-xs">{log.head_pose}</td>
                      <td className="py-3 px-4">
                        {log.alert_triggered ? (
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-green-500/60" />
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-lg text-xs font-medium ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-16 text-center text-gray-600">
                      <ScrollText className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No logs found matching filters</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800/50">
            <p className="text-xs text-gray-500">
              Page {page} of {totalPages} &middot; {total.toLocaleString()} records
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/60
                           disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let p;
                if (totalPages <= 5) {
                  p = i + 1;
                } else if (page <= 3) {
                  p = i + 1;
                } else if (page >= totalPages - 2) {
                  p = totalPages - 4 + i;
                } else {
                  p = page - 2 + i;
                }
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                      p === page
                        ? 'bg-blue-600/30 text-blue-400 border border-blue-500/30'
                        : 'text-gray-400 hover:bg-gray-800/60'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/60
                           disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
