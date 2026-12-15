import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { readingsAPI } from '../services/api';

const UsageHistory = () => {
  const { user } = useAuth();
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Manual log state for residents
  const [showLogModal, setShowLogModal] = useState(false);
  const [readingDate, setReadingDate] = useState(new Date().toISOString().split('T')[0]);
  const [meterReading, setMeterReading] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    if (user?.householdId) {
      fetchHistory(user.householdId);
    }
  }, [user]);

  const fetchHistory = async (hhId) => {
    setLoading(true);
    setError('');
    try {
      const res = await readingsAPI.getHistory(hhId);
      setReadings(res.data);
    } catch (err) {
      setError('Failed to load consumption history.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    setFormSuccess('');

    try {
      await readingsAPI.addManual(user.householdId, {
        readingDate,
        meterReading: parseFloat(meterReading)
      });
      setFormSuccess('Meter reading logged successfully!');
      setMeterReading('');
      fetchHistory(user.householdId);
      setTimeout(() => {
        setShowLogModal(false);
        setFormSuccess('');
      }, 1500);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to log meter reading.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user?.householdId) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center shadow-sm max-w-2xl mx-auto">
        <div className="text-4xl">⚠️</div>
        <h2 className="mt-4 text-base font-bold text-amber-800">No Household Associated</h2>
        <p className="mt-2 text-xs text-amber-700 leading-relaxed">
          Your account is currently not assigned to any apartment household. 
          Please contact your Community Administrator and share your username: <strong>{user?.username}</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Metadata Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Apartment Name */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg">
            🏢
          </div>
          <div>
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Community</div>
            <div className="text-xs font-bold text-slate-800 mt-0.5">{user.apartmentName}</div>
          </div>
        </div>

        {/* Flat Number */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg">
            🔑
          </div>
          <div>
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Flat / House Number</div>
            <div className="text-xs font-bold text-slate-800 mt-0.5">Flat {user.flatNumber}</div>
          </div>
        </div>

        {/* Meter Number */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg">
            ⚡
          </div>
          <div>
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Water Meter</div>
            <div className="text-xs font-bold text-slate-800 mt-0.5">
              {user.meterNumber ? (
                <span className="font-mono">{user.meterNumber}</span>
              ) : (
                <span className="text-slate-400 italic">Not Assigned</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold rounded-2xl">
          ❌ {error}
        </div>
      )}

      {/* Readings Table */}
      <div className="rounded-3xl bg-white border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-sm font-bold text-slate-800">Water Consumption Log History</h2>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowLogModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-md hover:shadow-blue-100 flex items-center gap-1.5"
            >
              <span>💧</span> Log Manual Reading
            </button>
            <button
              onClick={() => fetchHistory(user.householdId)}
              className="text-xs font-bold text-slate-500 hover:text-slate-700 transition-colors bg-slate-50 hover:bg-slate-100 border border-slate-200/60 px-3 py-2 rounded-xl"
            >
              Refresh 🔄
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 font-bold">Loading historical data...</div>
        ) : readings.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 font-bold">No water meter readings logged yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Reading Date</th>
                  <th className="px-6 py-3.5">Meter Reading</th>
                  <th className="px-6 py-3.5">Monthly Consumption</th>
                  <th className="px-6 py-3.5">Logged By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-semibold">
                {readings.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-6 py-4 text-slate-900 font-bold">{log.readingDate}</td>
                    <td className="px-6 py-4 font-mono">{log.meterReading} kL</td>
                    <td className="px-6 py-4 text-blue-600 font-bold font-mono">+{log.consumption} kL</td>
                    <td className="px-6 py-4 text-slate-400">{log.loggedBy?.fullName || log.loggedBy?.username}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Entry Modal for Residents */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-100 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <span>💧</span> Log Meter Reading
              </h2>
              <button
                onClick={() => {
                  setShowLogModal(false);
                  setFormError('');
                  setFormSuccess('');
                }}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleLogSubmit} className="space-y-4 text-left">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold rounded-xl">
                  ❌ {formError}
                </div>
              )}
              {formSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl">
                  ✅ {formSuccess}
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-500">Reading Date</label>
                <input
                  type="date"
                  required
                  value={readingDate}
                  onChange={(e) => setReadingDate(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500">Current Meter Reading (kL)</label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. 154.2"
                  value={meterReading}
                  onChange={(e) => setMeterReading(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowLogModal(false);
                    setFormError('');
                    setFormSuccess('');
                  }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-xs font-bold transition-colors shadow-md shadow-blue-200"
                >
                  {submitting ? 'Saving...' : 'Save Reading'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsageHistory;
