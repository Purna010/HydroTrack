import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const platformAdminLinks = [
    { path: '/platform-admin/dashboard', label: 'Platform Dashboard', icon: '🌐' },
    { path: '/platform-admin/community-admins', label: 'Community Admins', icon: '👥' },
    { path: '/platform-admin/communities', label: 'Communities', icon: '🏢' },
    { path: '/reports', label: 'Global Reports', icon: '📈' },
    { path: '/support', label: 'Support / Concerns', icon: '🛠️' },
    { path: '/announcements', label: 'Announcements', icon: '📢' },
    { path: '/notifications', label: 'Notifications & Emails', icon: '🔔' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ];

  const adminLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/households', label: 'Households Directory', icon: '🏠' },
    { path: '/tariffs', label: 'Tariff Plans', icon: '💰' },
    { path: '/billing', label: 'Billing Management', icon: '📅' },
    { path: '/readings', label: 'Meter Readings', icon: '⚡' },
    { path: '/purchases', label: 'Bulk Purchases', icon: '🚚' },
    { path: '/leakage', label: 'Water Leakage', icon: '⚠️' },
    { path: '/reports', label: 'Reports', icon: '📈' },
    { path: '/support', label: 'Support / Concerns', icon: '🛠️' },
    { path: '/announcements', label: 'Announcements', icon: '📢' },
    { path: '/notifications', label: 'Notifications & Emails', icon: '🔔' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ];

  const residentLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/history', label: 'Usage History', icon: '📉' },
    { path: '/bills', label: 'My Bills', icon: '🧾' },
    { path: '/reports', label: 'Reports', icon: '📈' },
    { path: '/support', label: 'Support / Concerns', icon: '🛠️' },
    { path: '/notifications', label: 'Notifications', icon: '🔔' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ];

  let links = residentLinks;
  if (user?.role === 'PLATFORM_ADMIN') {
    links = platformAdminLinks;
  } else if (user?.role === 'ADMIN') {
    links = adminLinks;
  }

  const brandHomeLink = user?.role === 'PLATFORM_ADMIN' ? '/platform-admin/dashboard' : '/dashboard';

  return (
    <aside className="w-64 bg-white rounded-3xl shadow-sm border border-slate-100 flex flex-col p-4 m-4 h-[calc(100vh-2rem)] sticky top-4">
      <Link to={brandHomeLink} className="flex items-center gap-3 px-2 py-4 mb-4 border-b border-slate-50 hover:opacity-85 transition-opacity">
        <svg className="w-10 h-10 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-13-7-13S5 10.7 5 15a7 7 0 0 0 7 7z" fill="currentColor" />
        </svg>
        <div>
          <h1 className="text-base font-black tracking-tight text-slate-800 uppercase leading-none">HydroTrack</h1>
          <span className="text-[9px] font-bold tracking-widest text-slate-400 uppercase">
            {user?.role === 'PLATFORM_ADMIN' ? 'Platform Control' : 'Smarter Bills'}
          </span>
        </div>
      </Link>

      <nav className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 text-xs font-semibold rounded-2xl transition-all duration-200 ${
                isActive
                  ? 'bg-blue-50/70 text-blue-700 border-l-4 border-blue-600'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`
            }
          >
            <span className="text-sm">{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="pt-4 border-t border-slate-50">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50 rounded-2xl transition-all duration-200"
        >
          <span className="text-sm">🚪</span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
