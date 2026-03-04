import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ScanEye,
  MonitorPlay,
  BarChart3,
  ScrollText,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';

import Dashboard from './pages/Dashboard';
import Detection from './pages/Detection';
import Sessions from './pages/Sessions';
import Analytics from './pages/Analytics';
import Logs from './pages/Logs';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/detection', label: 'Detection', icon: ScanEye },
  { path: '/sessions', label: 'Sessions', icon: MonitorPlay },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/logs', label: 'Logs', icon: ScrollText },
];

export default function App() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen">
      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside
        className={`fixed top-0 left-0 h-screen z-40 flex flex-col
                     bg-gray-950/80 backdrop-blur-2xl border-r border-gray-800/50
                     transition-all duration-300 ${collapsed ? 'w-[72px]' : 'w-60'}`}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-800/50">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl
                          bg-gradient-to-br from-blue-600 to-cyan-500 shadow-lg shadow-blue-500/30">
            <Eye className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <div className="animate-fade-in">
              <h1 className="text-base font-bold gradient-text leading-tight">DrowseGuard</h1>
              <p className="text-[10px] text-gray-500 font-medium tracking-wider uppercase">AI System</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 flex flex-col gap-1 px-3 py-4">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                 transition-all duration-200 group
                 ${isActive
                    ? 'bg-blue-600/15 text-blue-400 shadow-sm shadow-blue-500/10'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
                 }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span className="animate-fade-in">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center m-3 p-2 rounded-xl
                     text-gray-500 hover:text-gray-300 hover:bg-gray-800/50
                     transition-all duration-200"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </aside>

      {/* ── Main Content ────────────────────────────────────────── */}
      <main
        className={`flex-1 transition-all duration-300 ${collapsed ? 'ml-[72px]' : 'ml-60'}`}
      >
        <div className="p-6 lg:p-8 max-w-[1440px] mx-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/detection" element={<Detection />} />
            <Route path="/sessions" element={<Sessions />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/logs" element={<Logs />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
