import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await authAPI.register({
        username,
        email,
        password,
        fullName,
        role: 'ADMIN',
      });
      setSuccess('Admin account created! Redirecting to email verification...');
      setTimeout(() => {
        navigate(`/verify-admin?email=${encodeURIComponent(email)}&username=${encodeURIComponent(username)}`);
      }, 1200);
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Registration failed. Please check your information and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-50 font-sans">
      <div className="w-full lg:w-1/2 min-h-[420px] lg:min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16">
        <div className="w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl absolute -top-20 -left-20 pointer-events-none animate-pulse" />
        <div className="w-80 h-80 bg-blue-600/15 rounded-full blur-3xl absolute -bottom-10 -right-10 pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md px-4 py-2 text-xs font-bold text-slate-200 border border-white/15 transition-all group active:scale-95"
          >
            <span className="transition-transform group-hover:-translate-x-1">←</span>
            <span>Return to Home</span>
          </Link>
          <div className="flex items-center gap-2 font-black text-sm uppercase tracking-wider text-cyan-400">
            <span className="text-xl">💧</span>
            <span>HydroTrack</span>
          </div>
        </div>

        <div className="relative z-10 my-10 lg:my-auto space-y-6 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-bold">
            <span>🛡️</span>
            <span>Community Administrator Onboarding</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-white">
            Lead Your Society's <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
              Water Governance.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Register your community administration portal to provision flats, upload telemetry readings, configure fair tariff plans, and manage automated monthly billing cycles.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-start gap-3">
              <span className="text-2xl">🏢</span>
              <div>
                <h4 className="text-xs font-bold text-white">Household Management</h4>
                <p className="text-[11px] text-slate-400">Manage flats, occupants & digital meter IDs</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-start gap-3">
              <span className="text-2xl">🚛</span>
              <div>
                <h4 className="text-xs font-bold text-white">Tanker Deliveries</h4>
                <p className="text-[11px] text-slate-400">Log bulk purchases & shared cost allocation</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-start gap-3">
              <span className="text-2xl">📄</span>
              <div>
                <h4 className="text-xs font-bold text-white">PDF Invoicing</h4>
                <p className="text-[11px] text-slate-400">Automated Apache PDFBox invoice generation</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-start gap-3">
              <span className="text-2xl">📢</span>
              <div>
                <h4 className="text-xs font-bold text-white">Society Bulletins</h4>
                <p className="text-[11px] text-slate-400">Broadcast maintenance & cleaning alerts</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span>🛡️ Enterprise Security</span>
            <span>•</span>
            <span>🌐 100+ Languages</span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Platform Systems Operational</span>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-16 bg-slate-50/70">
        <div className="w-full max-w-md space-y-6 bg-white p-8 sm:p-10 rounded-3xl shadow-xl border border-slate-200/80">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors group"
            >
              <span className="transition-transform group-hover:-translate-x-1">←</span>
              <span>Home</span>
            </Link>
            <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-slate-400">
              <span>💧</span>
              <span>HydroTrack Admin</span>
            </div>
          </div>

          <div>
            <span className="text-4xl">💧</span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Create Admin Account
            </h2>
            <p className="mt-1 text-xs text-slate-500 font-medium">
              Register as a Community / Apartment Administrator
            </p>
          </div>

          <div className="rounded-2xl bg-blue-50/80 border border-blue-100 p-3.5 text-xs text-blue-900 flex items-start gap-2.5 shadow-xs">
            <span className="text-base leading-none mt-0.5">ℹ️</span>
            <div className="space-y-0.5">
              <span className="font-bold text-blue-900">Resident Notice:</span>
              <p className="text-[11px] text-blue-700 leading-relaxed">
                Residents do not self-register. Your community administrator creates your household account and provides your credentials.
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 p-3.5 text-xs font-semibold text-red-600 border border-red-100 flex items-center gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="rounded-2xl bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-600 border border-emerald-100 flex items-center gap-2">
              <span>✅</span>
              <span>{success}</span>
            </div>
          )}

          <form className="space-y-3.5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="fullName" className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 block w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50/50 focus:bg-white transition-all"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label htmlFor="username" className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Username
              </label>
              <input
                id="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 block w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50/50 focus:bg-white transition-all"
                placeholder="johndoe"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50/50 focus:bg-white transition-all"
                placeholder="john@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50/50 focus:bg-white transition-all"
                placeholder="••••••••"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex w-full justify-center items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 transition-all active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Creating Admin Account...</span>
                  </>
                ) : (
                  <>
                    <span>Register as Administrator</span>
                    <span>➔</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="text-center text-xs text-slate-500 pt-1">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-blue-600 hover:text-blue-500">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
