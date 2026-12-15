import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import AdminChatbot from './AdminChatbot';
import ResidentChatbot from './ResidentChatbot';
import GoogleTranslator from './GoogleTranslator';
import InstallPwaPrompt from './InstallPwaPrompt';
import { useAuth } from '../context/AuthContext';

const Layout = () => {
  const { user } = useAuth();
  const location = useLocation();

  const getHeaderTitle = () => {
    if (user?.role === 'PLATFORM_ADMIN') {
      return 'Platform Admin (Global Control)';
    }
    if (user?.role === 'ADMIN') {
      return 'Community Admin';
    }
    return 'Resident';
  };

  const isPendingAdmin = user?.role === 'ADMIN' && (user?.status === 'PENDING_VERIFICATION' || user?.status === 'UNVERIFIED');
  const isRejectedAdmin = user?.role === 'ADMIN' && user?.status === 'REJECTED';

  return (
    <div className="min-h-screen text-slate-800 flex overflow-x-hidden w-full">
      <Sidebar />

      <div className="flex-1 flex flex-col p-4 pl-0 min-w-0">
        <header className="relative z-50 flex h-16 items-center justify-between bg-white/90 backdrop-blur-md rounded-3xl px-6 mb-4 shadow-sm border border-slate-100/50">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            {user?.role === 'PLATFORM_ADMIN' && <span className="text-base">🌐</span>}
            <span>{getHeaderTitle()}</span>
          </div>
          
          <div className="flex items-center gap-4">
            <InstallPwaPrompt />

            <GoogleTranslator />

            <Link
              to="/notifications"
              title="Notifications & Emails"
              className="text-base text-slate-500 hover:text-blue-600 transition-colors"
            >
              🔔
            </Link>

            <button className="text-sm text-slate-400 hover:text-slate-600 transition-colors">
              🌙
            </button>

            <div className="flex items-center gap-2.5 pl-4 border-l border-slate-100">
              <div className="text-right">
                <div className="text-xs font-bold text-slate-900 leading-none">
                  {user?.fullName || user?.username}
                </div>
                <span className={`text-[9px] font-bold uppercase tracking-wider ${user?.role === 'PLATFORM_ADMIN' ? 'text-indigo-600 font-extrabold' : 'text-slate-400'}`}>
                  {user?.role}
                </span>
              </div>
              <div className={`h-8.5 w-8.5 rounded-full ${user?.role === 'PLATFORM_ADMIN' ? 'bg-indigo-600' : 'bg-blue-500'} text-white font-bold flex items-center justify-center text-xs shadow-sm`}>
                {user?.fullName ? user.fullName.charAt(0).toUpperCase() : user?.username?.charAt(0).toUpperCase() || 'U'}
              </div>
            </div>
          </div>
        </header>

        {isRejectedAdmin && (
          <div className="mb-4 rounded-3xl bg-rose-500/10 border border-rose-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-900 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="text-2xl">❌</span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900">
                  Verification Application Rejected - Action Required
                </h4>
                <p className="text-xs text-rose-800 mt-0.5 leading-relaxed">
                  The platform administrator has reviewed your application and requested updates. Please review the reviewer comments and re-upload your Government ID and Property Documents.
                </p>
              </div>
            </div>
            <Link
              to="/verify-admin"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-bold transition-all shadow-xs shrink-0 text-center"
            >
              Review & Fix Documents →
            </Link>
          </div>
        )}

        {isPendingAdmin && (
          <div className="mb-4 rounded-3xl bg-amber-500/10 border border-amber-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  Community Administrator Verification Required
                </h4>
                <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                  Your administrator account requires document verification (Government ID & House Bond / Certificate) before you can provision apartments, households, or onboard residents.
                </p>
              </div>
            </div>
            <Link
              to="/verify-admin"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl text-xs font-bold transition-all shadow-xs shrink-0 text-center"
            >
              Submit Documents →
            </Link>
          </div>
        )}

        <main className="flex-1 overflow-y-auto pr-1 relative z-10">
          <Outlet />
        </main>
      </div>

      {user?.role === 'ADMIN' && <AdminChatbot />}
      {user?.role === 'RESIDENT' && <ResidentChatbot />}
    </div>
  );
};

export default Layout;
