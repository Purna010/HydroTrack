import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(username, password);
      if (loggedUser?.role === 'PLATFORM_ADMIN') {
        navigate('/platform-admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Login failed. Please check your username and password.'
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
            <span>✨</span>
            <span>Smart Water Intelligence & Automated Governance</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-white">
            Monitor. Conserve. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
              Automate Utility Billing.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            A comprehensive full-stack platform enabling residential apartments to track sub-metered water consumption, distribute bulk tanker purchases, and automate multi-tier tariff invoices.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-start gap-3">
              <span className="text-2xl">💧</span>
              <div>
                <h4 className="text-xs font-bold text-white">Smart Sub-metering</h4>
                <p className="text-[11px] text-slate-400">High-precision daily IoT telemetry in kL</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-start gap-3">
              <span className="text-2xl">📊</span>
              <div>
                <h4 className="text-xs font-bold text-white">Tariff Plans & Slabs</h4>
                <p className="text-[11px] text-slate-400">Base & Excess Slab volumetric pricing</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h4 className="text-xs font-bold text-white">Flow Leak Alarms</h4>
                <p className="text-[11px] text-slate-400">24/7 continuous flow anomaly detection</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-start gap-3">
              <span className="text-2xl">💳</span>
              <div>
                <h4 className="text-xs font-bold text-white">Digital Settlements</h4>
                <p className="text-[11px] text-slate-400">Razorpay UPI checkout & PDF invoices</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span>🌐 100+ Languages</span>
            <span>•</span>
            <span>🎯 99.8% Precision</span>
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
              <span>HydroTrack Portal</span>
            </div>
          </div>

          <div>
            <span className="text-4xl">💧</span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Welcome Back
            </h2>
            <p className="mt-1 text-xs text-slate-500 font-medium">
              Sign in to manage water consumption, tariffs, and invoices.
            </p>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 p-3.5 text-xs font-semibold text-red-600 border border-red-100 flex items-center gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="username" className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 block w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50/50 focus:bg-white transition-all"
                placeholder="Enter your username"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50/50 focus:bg-white transition-all"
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
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Platform</span>
                    <span>➔</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="text-center text-xs text-slate-500 pt-2">
            Are you a community admin without an account?{' '}
            <Link to="/register" className="font-bold text-blue-600 hover:text-blue-500">
              Register as Admin
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
