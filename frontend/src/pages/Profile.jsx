import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

const Profile = () => {
  const { user, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isPlatformAdmin = user?.role === 'PLATFORM_ADMIN';
  const isCommunityAdmin = user?.role === 'ADMIN';

  const openEditModal = () => {
    setFormData({
      fullName: user?.fullName || '',
      email: user?.email || '',
      password: '',
    });
    setErrorMsg('');
    setSuccessMsg('');
    setIsEditing(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const payload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
      };
      if (formData.password.trim()) {
        payload.password = formData.password.trim();
      }

      await authAPI.updateProfile(payload);
      if (refreshProfile) {
        await refreshProfile();
      }
      setSuccessMsg('Profile updated successfully!');
      setTimeout(() => {
        setIsEditing(false);
        setSuccessMsg('');
      }, 1200);
    } catch (err) {
      console.error('Failed to update profile:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const profileFields = [
    { label: 'Full Name', value: user?.fullName || user?.username || 'Not provided', icon: '👤' },
    { label: 'Username', value: user?.username || 'Not provided', icon: '🏷️' },
    { label: 'Email Address', value: user?.email || 'Not provided', icon: '✉️' },
    { 
      label: 'Role Scope', 
      value: isPlatformAdmin ? 'Global Platform Oversight (All Communities)' : (isCommunityAdmin ? 'Community Administrator' : 'Apartment Resident'), 
      icon: isPlatformAdmin ? '🌐' : (isCommunityAdmin ? '🏢' : '🏠') 
    },
    { label: 'Account Status', value: user?.status || 'ACTIVE', icon: '🛡️' },
    { label: 'Assigned Household', value: user?.householdFlatNumber ? `Flat #${user.householdFlatNumber}` : (isPlatformAdmin ? 'Global Scope (All Flats)' : 'Not Assigned'), icon: '🔑' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white border border-slate-100 p-6 shadow-sm space-y-6">
        {/* Banner & Avatar Row */}
        <div className={`relative rounded-2xl ${isPlatformAdmin ? 'bg-gradient-to-r from-indigo-700 via-blue-700 to-cyan-600' : 'bg-blue-600'} h-32 md:h-40 overflow-visible`}>
          {/* Rounded Avatar with Status Badge */}
          <div className="absolute left-6 -bottom-10 flex items-end">
            <div className={`relative h-24 w-24 rounded-full border-4 border-white ${isPlatformAdmin ? 'bg-indigo-600' : 'bg-blue-500'} text-white text-3xl font-bold flex items-center justify-center shadow-md overflow-hidden`}>
              {user?.fullName ? user.fullName.charAt(0).toUpperCase() : user?.username?.charAt(0).toUpperCase() || 'U'}
            </div>
          </div>

          {/* Edit Button in Header */}
          <div className="absolute right-6 -bottom-12">
            <button 
              onClick={openEditModal}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
            >
              <span>✏️</span>
              <span>Edit Profile</span>
            </button>
          </div>
        </div>

        {/* User Title Information */}
        <div className="pt-10 pl-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-black text-slate-900">{user?.fullName || user?.username}</h2>
              {isPlatformAdmin && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black tracking-wide uppercase bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-sm">
                  <span>🌐</span>
                  <span>Platform Admin</span>
                </span>
              )}
              {isCommunityAdmin && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                  <span>🏢</span> Community Admin
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500"></span>
              <span>Status: {user?.status || 'ACTIVE'}</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-400">Username: @{user?.username}</span>
            </div>
          </div>
        </div>

        {/* Metadata Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          {profileFields.map((field, idx) => (
            <div key={idx} className="flex items-center gap-3.5 p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg shadow-xs">
                {field.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                  {field.label}
                </div>
                <div className="text-xs font-bold text-slate-800 mt-0.5 truncate">
                  {field.value}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Platform Administrator Governance & Privileges Card */}
      {isPlatformAdmin && (
        <div className="rounded-3xl bg-gradient-to-br from-indigo-50/60 via-white to-blue-50/40 border border-indigo-100/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-lg font-bold shadow-md shadow-indigo-200">
              👑
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800">Platform Super Administrator Privileges</h3>
              <p className="text-xs text-slate-500">Full system governance across all societies, community admins, and water balance audits.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white border border-indigo-50 shadow-xs space-y-1.5">
              <div className="text-lg">👥</div>
              <div className="text-xs font-bold text-slate-800">Community Admin Control</div>
              <div className="text-[11px] text-slate-500">Onboard, edit credentials, reassign apartments, and toggle active/suspended status.</div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-indigo-50 shadow-xs space-y-1.5">
              <div className="text-lg">🏢</div>
              <div className="text-xs font-bold text-slate-800">Multi-Tenant Oversight</div>
              <div className="text-[11px] text-slate-500">Access all apartment complexes, households, and meters without residency boundaries.</div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-indigo-50 shadow-xs space-y-1.5">
              <div className="text-lg">⚖️</div>
              <div className="text-xs font-bold text-slate-800">Water Balance & Loss Audit</div>
              <div className="text-[11px] text-slate-500">Evaluate bulk tanker inputs versus aggregate household consumption across societies.</div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-indigo-50 shadow-xs space-y-1.5">
              <div className="text-lg">💰</div>
              <div className="text-xs font-bold text-slate-800">Cross-Society Financials</div>
              <div className="text-[11px] text-slate-500">Global billing cycle audits, revenue realization tracking, and tariff benchmarking.</div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xl">✏️</span>
                <h3 className="text-lg font-black text-slate-800">Edit Profile</h3>
              </div>
              <button
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter full name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Password <span className="text-slate-400 font-normal">(Leave blank to keep unchanged)</span>
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter new password (optional)"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors shadow-sm"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
