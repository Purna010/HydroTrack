import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleTranslator from '../components/GoogleTranslator';

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-cyan-500 selection:text-white flex flex-col antialiased">
      
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 py-3 shadow-md'
            : 'bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <svg
              className="w-8 h-8 text-cyan-400 group-hover:scale-105 transition-transform"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                d="M12 22a7 7 0 0 0 7-7c0-4.3-7-13-7-13S5 10.7 5 15a7 7 0 0 0 7 7z"
                fill="currentColor"
              />
            </svg>
            <span className="text-lg font-black tracking-wider text-white uppercase">
              Hydro<span className="text-cyan-400">Track</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold tracking-wide text-slate-200">
            <a href="#hero" className="hover:text-cyan-400 transition-colors">
              Home
            </a>
            <a href="#features" className="hover:text-cyan-400 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-cyan-400 transition-colors">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-cyan-400 transition-colors">
              Benefits
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-4">
            <GoogleTranslator />
            {user ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold px-5 py-2.5 rounded-lg shadow-sm transition-all hover:scale-105"
              >
                Go to Dashboard
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs font-bold text-white hover:text-cyan-400 px-3 py-2 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold px-5 py-2.5 rounded-lg shadow-sm transition-all hover:scale-105"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-white hover:text-cyan-400 focus:outline-none p-1"
              aria-label="Toggle Navigation"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-950/95 border-b border-slate-800 px-6 py-5 space-y-4 text-xs font-bold text-slate-200">
            <a
              href="#hero"
              onClick={() => setMobileMenuOpen(false)}
              className="block hover:text-cyan-400 py-1"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block hover:text-cyan-400 py-1"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block hover:text-cyan-400 py-1"
            >
              How It Works
            </a>
            <a
              href="#benefits"
              onClick={() => setMobileMenuOpen(false)}
              className="block hover:text-cyan-400 py-1"
            >
              Benefits
            </a>
            <div className="pt-3 border-t border-slate-800 flex flex-col gap-3">
              <div className="flex items-center justify-between pb-2">
                <span className="text-slate-400 text-xs">Language:</span>
                <GoogleTranslator />
              </div>
              {user ? (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/dashboard');
                  }}
                  className="w-full bg-cyan-500 text-slate-950 py-2.5 rounded-lg text-center font-bold"
                >
                  Go to Dashboard
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block text-center text-white py-2"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full bg-cyan-500 text-slate-950 py-2.5 rounded-lg text-center font-bold"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <section
        id="hero"
        className="relative min-h-[90vh] lg:min-h-screen flex items-center justify-center bg-slate-950 text-white overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(15, 23, 42, 0.88) 0%, rgba(15, 23, 42, 0.65) 55%, rgba(15, 23, 42, 0.35) 100%), url('/water.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 40%',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-28 lg:py-36 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-8 space-y-6">
              <div className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 px-3.5 py-1.5 rounded-md backdrop-blur-sm">
                SMART WATER MANAGEMENT
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.08]">
                Track Every Drop. <br className="hidden sm:block" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-white">
                  Manage Every Bill.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed font-normal">
                Monitor daily consumption, automatically allocate shared water costs, and detect unusual usage before it becomes an expensive problem.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-4">
                {user ? (
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-extrabold px-8 py-4 rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95"
                  >
                    Go to Dashboard →
                  </button>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-extrabold px-8 py-4 rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95"
                    >
                      Get Started
                    </Link>
                    <a
                      href="#features"
                      className="bg-transparent border border-white/60 hover:border-cyan-400 hover:text-cyan-400 text-white text-sm font-extrabold px-8 py-4 rounded-xl transition-all"
                    >
                      Explore HydroTrack
                    </a>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 hidden lg:flex flex-col gap-4 items-end justify-center">
              <div className="bg-slate-950/70 border border-slate-700/80 backdrop-blur-md rounded-2xl p-4 shadow-xl text-left space-y-1.5 w-64">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Telemetry Status</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Live
                  </span>
                </div>
                <div className="text-sm font-black text-white">Usage Normal</div>
                <div className="text-xs font-semibold text-cyan-400 font-mono">24.8 L / Day Avg</div>
              </div>

              <div className="bg-slate-950/70 border border-slate-700/80 backdrop-blur-md rounded-2xl p-4 shadow-xl text-left space-y-1.5 w-64">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cycle Efficiency</span>
                  <span className="text-xs font-bold text-cyan-400">August 2026</span>
                </div>
                <div className="text-sm font-black text-white">12% ↓ This Month</div>
                <div className="text-[10px] text-slate-400">Compared to building baseline</div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <div className="h-12 bg-gradient-to-b from-slate-950 to-white"></div>

      <section id="features" className="py-20 px-6 lg:px-12 max-w-7xl mx-auto w-full space-y-14">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Everything You Need to Manage Water
          </h2>
          <p className="text-sm sm:text-base text-slate-600 font-normal">
            Monitor consumption, simplify billing, and identify problems before they become costly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          <div className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm hover:shadow-md hover:border-cyan-500/50 transition-all space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black font-mono text-cyan-600 tracking-wider">01</span>
              <div className="h-9 w-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-base">
                💧
              </div>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                SMART CONSUMPTION TRACKING
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Track daily and monthly water consumption across apartments.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm hover:shadow-md hover:border-cyan-500/50 transition-all space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black font-mono text-cyan-600 tracking-wider">02</span>
              <div className="h-9 w-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-base">
                🧾
              </div>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                AUTOMATED BILLING
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Generate accurate consumption-based bills without manual calculations.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm hover:shadow-md hover:border-cyan-500/50 transition-all space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black font-mono text-cyan-600 tracking-wider">03</span>
              <div className="h-9 w-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-base">
                ⚖️
              </div>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                FAIR COST ALLOCATION
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Automatically distribute common-area water expenses fairly.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm hover:shadow-md hover:border-cyan-500/50 transition-all space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black font-mono text-cyan-600 tracking-wider">04</span>
              <div className="h-9 w-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-base">
                ⚠️
              </div>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                LEAK & ANOMALY DETECTION
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Identify unusual consumption patterns before they become costly.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm hover:shadow-md hover:border-cyan-500/50 transition-all space-y-4 md:col-span-2 lg:col-span-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black font-mono text-cyan-600 tracking-wider">05</span>
              <div className="h-9 w-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-base">
                📈
              </div>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                USAGE ANALYTICS
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Understand consumption trends and make better decisions.
              </p>
            </div>
          </div>

        </div>
      </section>

      <section className="py-16 bg-slate-50 border-y border-slate-200 px-6 lg:px-12">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Smart Water Management
            </h2>
            <span className="text-xs text-slate-500 hidden sm:inline-block">
              Explore capability highlights →
            </span>
          </div>

          <div className="flex gap-5 overflow-x-auto pb-4 pt-1 custom-scrollbar -mx-2 px-2">
            
            <div className="min-w-[240px] sm:min-w-[260px] flex-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-cyan-500 transition-all space-y-3 cursor-pointer">
              <span className="text-xl text-cyan-600">💧</span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Consumption Tracking</h3>
                <p className="text-xs text-slate-500 mt-1">Know where every litre goes.</p>
              </div>
            </div>

            <div className="min-w-[240px] sm:min-w-[260px] flex-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-cyan-500 transition-all space-y-3 cursor-pointer">
              <span className="text-xl text-cyan-600">⚡</span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Automated Billing</h3>
                <p className="text-xs text-slate-500 mt-1">Accurate bills. Zero manual work.</p>
              </div>
            </div>

            <div className="min-w-[240px] sm:min-w-[260px] flex-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-cyan-500 transition-all space-y-3 cursor-pointer">
              <span className="text-xl text-cyan-600">⚖️</span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Cost Allocation</h3>
                <p className="text-xs text-slate-500 mt-1">Fairly split shared expenses.</p>
              </div>
            </div>

            <div className="min-w-[240px] sm:min-w-[260px] flex-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-cyan-500 transition-all space-y-3 cursor-pointer">
              <span className="text-xl text-cyan-600">⚠️</span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Anomaly Detection</h3>
                <p className="text-xs text-slate-500 mt-1">Catch unusual usage early.</p>
              </div>
            </div>

            <div className="min-w-[240px] sm:min-w-[260px] flex-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-cyan-500 transition-all space-y-3 cursor-pointer">
              <span className="text-xl text-cyan-600">📊</span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Analytics</h3>
                <p className="text-xs text-slate-500 mt-1">Turn consumption into insights.</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 px-6 lg:px-12 max-w-7xl mx-auto w-full space-y-14">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            How HydroTrack Works
          </h2>
          <p className="text-sm text-slate-500">
            A simple and transparent process designed for community living.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 relative">
            <span className="text-3xl font-black font-mono text-cyan-500">01</span>
            <h3 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
              REGISTER
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Create your HydroTrack account.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 relative">
            <span className="text-3xl font-black font-mono text-cyan-500">02</span>
            <h3 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
              ADD PROPERTY
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Configure apartments and shared areas.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 relative">
            <span className="text-3xl font-black font-mono text-cyan-500">03</span>
            <h3 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
              MONITOR USAGE
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Track water consumption and identify anomalies.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 relative">
            <span className="text-3xl font-black font-mono text-cyan-500">04</span>
            <h3 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
              GENERATE BILLS
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Automatically calculate and distribute water costs.
            </p>
          </div>
        </div>
      </section>

      <section
        className="relative py-24 px-6 lg:px-12 text-white bg-slate-950 overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(15, 23, 42, 0.88), rgba(15, 23, 42, 0.85)), url('/water.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 60%',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="max-w-4xl mx-auto text-center space-y-6 relative z-10">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            Every Drop Tells a Story.
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Turn water consumption data into actionable insights, fair billing, and smarter conservation.
          </p>
          <div className="pt-2">
            {user ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs px-8 py-3.5 rounded-xl shadow-lg transition-all hover:scale-105"
              >
                Start Monitoring →
              </button>
            ) : (
              <Link
                to="/register"
                className="inline-block bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs px-8 py-3.5 rounded-xl shadow-lg transition-all hover:scale-105"
              >
                Start Monitoring
              </Link>
            )}
          </div>
        </div>
      </section>

      <section id="benefits" className="py-20 px-6 lg:px-12 max-w-7xl mx-auto w-full space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Key Product Benefits
          </h2>
          <p className="text-xs text-slate-500">
            Real outcomes delivered to residential apartment associations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 text-center">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2 shadow-sm hover:border-cyan-500 transition-colors">
            <span className="text-2xl text-cyan-600">💧</span>
            <h3 className="text-xs font-bold text-slate-900">Reduce Water Waste</h3>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2 shadow-sm hover:border-cyan-500 transition-colors">
            <span className="text-2xl text-cyan-600">⚡</span>
            <h3 className="text-xs font-bold text-slate-900">Automate Billing</h3>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2 shadow-sm hover:border-cyan-500 transition-colors">
            <span className="text-2xl text-cyan-600">🔍</span>
            <h3 className="text-xs font-bold text-slate-900">Detect Leaks Earlier</h3>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2 shadow-sm hover:border-cyan-500 transition-colors">
            <span className="text-2xl text-cyan-600">⚖️</span>
            <h3 className="text-xs font-bold text-slate-900">Improve Cost Transparency</h3>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2 shadow-sm hover:border-cyan-500 transition-colors">
            <span className="text-2xl text-cyan-600">📊</span>
            <h3 className="text-xs font-bold text-slate-900">Make Data-Driven Decisions</h3>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-12 px-6 lg:px-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <svg className="w-5 h-5 text-cyan-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-13-7-13S5 10.7 5 15a7 7 0 0 0 7 7z" fill="currentColor" />
              </svg>
              <span className="font-black text-slate-900 uppercase tracking-tight text-sm">HydroTrack</span>
            </div>
            <p className="text-[11px] text-slate-500">Smart water monitoring & automated billing.</p>
          </div>

          <div className="flex flex-wrap justify-center items-center gap-6 text-slate-600 font-medium">
            <a href="#hero" className="hover:text-cyan-600 transition-colors">Home</a>
            <a href="#features" className="hover:text-cyan-600 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-cyan-600 transition-colors">How It Works</a>
            <a href="#benefits" className="hover:text-cyan-600 transition-colors">About</a>
            <span className="text-slate-300">|</span>
            <Link to="/login" className="hover:text-cyan-600 transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-cyan-600 transition-colors">Register</Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-slate-100 text-center text-[10px] text-slate-400">
          © {new Date().getFullYear()} HydroTrack. All rights reserved.
        </div>
      </footer>

    </div>
  );
};

export default Home;
