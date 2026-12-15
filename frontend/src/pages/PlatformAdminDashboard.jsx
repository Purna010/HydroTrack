import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { platformAdminAPI } from '../services/api';

const PlatformAdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboardStats();
  }, []);

  const loadDashboardStats = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await platformAdminAPI.getDashboardStats();
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load platform dashboard stats:', err);
      setError('Failed to load platform analytics. Please ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌐</span>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">
              Platform Administration & Communities Control
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Multi-community oversight, community admin provisioning, cross-society water loss audits, and revenue governance.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/platform-admin/community-admins')}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
          >
            <span>👥</span>
            <span>Manage Admins</span>
          </button>
          <button
            onClick={() => navigate('/platform-admin/community-admins?action=create')}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
          >
            <span>➕</span>
            <span>Onboard Community Admin</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl text-xs font-bold">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
        </div>
      ) : stats ? (
        <>
          {/* Top Platform KPI Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Communities */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Managed Societies</span>
                <span className="text-blue-500">🏢</span>
              </div>
              <div className="text-2xl font-black text-slate-900">{stats.totalApartments}</div>
              <p className="text-[11px] font-semibold text-slate-500">
                {stats.totalHouseholds} flats ({stats.totalActiveMeters} active meters)
              </p>
            </div>

            {/* Community Admins */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Community Admins</span>
                <span className="text-indigo-500">👥</span>
              </div>
              <div className="text-2xl font-black text-slate-900">{stats.totalCommunityAdmins}</div>
              <p className="text-[11px] font-semibold text-emerald-600 font-bold">
                🟢 All assigned and operational
              </p>
            </div>

            {/* Platform Water Sourced vs Billed */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Platform Water Flow</span>
                <span className="text-cyan-500">💧</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {stats.totalWaterBilledKl.toFixed(1)} <span className="text-xs text-slate-400 font-medium">kL</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                Sourced: {stats.totalWaterPurchasedKl.toFixed(1)} kL (Loss: {stats.overallDistributionLossPercent}%)
              </p>
            </div>

            {/* Total Platform Revenue */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Platform Revenue</span>
                <span className="text-emerald-500">💳</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                ₹{stats.totalRevenueCollected.toLocaleString()}
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Billed: ₹{stats.totalRevenueBilled.toLocaleString()}</span>
                <span className="text-emerald-600 font-bold">{stats.collectionRate}% Paid</span>
              </div>
            </div>
          </div>

          {/* Platform Water Flow Audit Reconciliation */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-2">
                <span>⚖️</span> System-Wide Water Balance & Network Efficiency
              </h3>
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                {stats.overallDistributionLossPercent <= 10 ? '🟢 Optimal Efficiency' : '⚠️ Moderate Network Loss'}
              </span>
            </div>

            {/* Visual Bar */}
            <div className="space-y-2 pt-2">
              <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      stats.totalWaterPurchasedKl > 0
                        ? (stats.totalWaterBilledKl / stats.totalWaterPurchasedKl) * 100
                        : 100
                    )}%`,
                  }}
                  className="bg-blue-600 h-full transition-all duration-500"
                  title="Metered Household Water"
                />
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      stats.totalWaterPurchasedKl > 0
                        ? (stats.overallDistributionLossKl / stats.totalWaterPurchasedKl) * 100
                        : 0
                    )}%`,
                  }}
                  className="bg-rose-500 h-full transition-all duration-500"
                  title="Unaccounted Network Loss"
                />
              </div>

              <div className="flex items-center gap-5 text-[11px] font-semibold text-slate-500 pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600 inline-block"></span>
                  Metered Billed Consumption: <strong>{stats.totalWaterBilledKl.toFixed(1)} kL</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block"></span>
                  Distribution Network Loss (NRW): <strong>{stats.overallDistributionLossKl.toFixed(1)} kL ({stats.overallDistributionLossPercent}%)</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Communities & Community Admins Table */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight">
                  Managed Communities & Assigned Administrators
                </h3>
                <p className="text-xs text-slate-400">
                  Performance metrics, active flat counts, and collection efficiency per apartment community.
                </p>
              </div>

              <button
                onClick={() => navigate('/platform-admin/community-admins')}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 self-start sm:self-auto"
              >
                <span>View Full Admin Roster</span>
                <span>›</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-3">Community / Property</th>
                    <th className="py-3 px-3">Community Admin</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right">Flats</th>
                    <th className="py-3 px-3 text-right">Active Meters</th>
                    <th className="py-3 px-3 text-right">Billed Water</th>
                    <th className="py-3 px-3 text-right">Revenue (Paid / Total)</th>
                    <th className="py-3 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {stats.communitySummaries.map((comm) => (
                    <tr key={comm.apartmentId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{comm.apartmentName}</div>
                        <div className="text-[10px] text-slate-400">{comm.apartmentAddress}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{comm.adminFullName}</div>
                        <div className="text-[10px] text-slate-400">{comm.adminEmail}</div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            comm.adminStatus === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : comm.adminStatus === 'SUSPENDED'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {comm.adminStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                        {comm.onboardedFlats} <span className="text-[10px] text-slate-400 font-normal">/ {comm.totalFlats}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600">
                        {comm.activeMeters}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                        {comm.billedVolumeKl.toFixed(1)} kL
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        <span className="font-bold text-emerald-600">₹{comm.collectedRevenue.toLocaleString()}</span>
                        <span className="text-[10px] text-slate-400"> / ₹{comm.billedRevenue.toLocaleString()}</span>
                        <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                          {comm.collectionRate}% collected
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => navigate('/platform-admin/community-admins')}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-2.5 py-1 rounded-xl text-[10px] transition-colors"
                            title="Manage Community Admin"
                          >
                            Admin
                          </button>
                          <button
                            onClick={() => navigate('/billing')}
                            className="bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-2.5 py-1 rounded-xl text-[10px] transition-colors"
                            title="Inspect Community Bills"
                          >
                            Bills
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default PlatformAdminDashboard;
