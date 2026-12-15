import React, { useState, useEffect } from 'react';
import { apartmentAPI, alertAPI, notificationAPI } from '../services/api';

const Leakage = () => {
  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [sendingEmailAlertId, setSendingEmailAlertId] = useState(null);
  const [sendingAnomalyReport, setSendingAnomalyReport] = useState(false);

  const [settingsForm, setSettingsForm] = useState({
    dailyThresholdKl: 1.5,
    sigmaMultiplier: 2.0,
    emailNotificationsEnabled: true,
  });

  useEffect(() => {
    fetchApartments();
  }, []);

  const fetchApartments = async () => {
    try {
      setLoading(true);
      const res = await apartmentAPI.getAll();
      setApartments(res.data);
      if (res.data.length > 0) {
        setSelectedApartment(res.data[0].id.toString());
        loadAlertsAndSettings(res.data[0].id);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load properties.' });
    } finally {
      setLoading(false);
    }
  };

  const loadAlertsAndSettings = async (apartmentId) => {
    try {
      setLoading(true);
      const [alertsRes, settingsRes] = await Promise.all([
        alertAPI.getApartmentAlerts(apartmentId),
        alertAPI.getSettings(apartmentId),
      ]);
      setAlerts(alertsRes.data);
      setSettings(settingsRes.data);
      if (settingsRes.data) {
        setSettingsForm({
          dailyThresholdKl: settingsRes.data.dailyThresholdKl || 1.5,
          sigmaMultiplier: settingsRes.data.sigmaMultiplier || 2.0,
          emailNotificationsEnabled: settingsRes.data.emailNotificationsEnabled ?? true,
        });
      }
    } catch (err) {
      console.error('Failed to load alerts/settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApartmentChange = (e) => {
    const aptId = e.target.value;
    setSelectedApartment(aptId);
    setMessage({ type: '', text: '' });
    loadAlertsAndSettings(aptId);
  };

  const handleTriggerAudit = async () => {
    if (!selectedApartment) return;
    try {
      setActionLoading(true);
      setMessage({ type: '', text: '' });
      const res = await alertAPI.triggerAudit(selectedApartment);
      const count = res.data.length;
      setMessage({
        type: 'success',
        text: count > 0
          ? `Audit complete: ${count} statistical outlier(s) flagged!`
          : 'Audit complete: No unusual consumption anomalies detected. All households within normal limits.',
      });
      loadAlertsAndSettings(selectedApartment);
    } catch (err) {
      const errorMsg = typeof err.response?.data === 'string'
        ? err.response.data
        : (err.response?.data?.message || err.message || 'Audit execution failed.');
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcknowledge = async (alertId) => {
    try {
      await alertAPI.acknowledge(alertId);
      setMessage({ type: 'success', text: 'Alert acknowledged.' });
      loadAlertsAndSettings(selectedApartment);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to acknowledge alert.' });
    }
  };

  const handleResolve = async (alertId) => {
    try {
      await alertAPI.resolve(alertId);
      setMessage({ type: 'success', text: 'Alert marked as resolved.' });
      loadAlertsAndSettings(selectedApartment);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to resolve alert.' });
    }
  };

  const handleSendAlertEmail = async (alert) => {
    try {
      setSendingEmailAlertId(alert.id);
      setMessage({ type: '', text: '' });
      const res = await notificationAPI.sendAlertNotification(alert.id);
      setMessage({
        type: 'success',
        text: `Email alert successfully dispatched via Brevo to resident (${res.data?.recipient})! Status: ${res.data?.status || 'SENT'}`
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to dispatch email alert to resident.'
      });
    } finally {
      setSendingEmailAlertId(null);
    }
  };

  const handleSendAdminAnomalyReport = async () => {
    if (!selectedApartment) return;
    try {
      setSendingAnomalyReport(true);
      setMessage({ type: '', text: '' });
      const res = await notificationAPI.sendAdminAnomalyReport(selectedApartment);
      setMessage({
        type: 'success',
        text: `Executive Anomaly & Telemetry Report successfully emailed via Brevo to admin (${res.data?.recipient})!`
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to dispatch executive anomaly report.'
      });
    } finally {
      setSendingAnomalyReport(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await alertAPI.updateSettings(selectedApartment, {
        dailyThresholdKl: parseFloat(settingsForm.dailyThresholdKl),
        sigmaMultiplier: parseFloat(settingsForm.sigmaMultiplier),
        emailNotificationsEnabled: settingsForm.emailNotificationsEnabled,
      });
      setMessage({ type: 'success', text: 'Leak detection thresholds updated.' });
      setShowSettingsModal(false);
      loadAlertsAndSettings(selectedApartment);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to update alert settings.' });
    } finally {
      setActionLoading(false);
    }
  };

  const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE');
  const outlierAlerts = alerts.filter((a) => a.alertType === 'LEAK_SUSPECTED_OUTLIER');
  const resolvedAlerts = alerts.filter((a) => a.status === 'RESOLVED');

  const filteredAlerts = statusFilter === 'ALL'
    ? alerts
    : alerts.filter((a) => a.status === statusFilter);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <span>⚠️</span> Water Leakage & Anomaly Detection
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Statistical outlier engine: flags households consuming &gt; 2σ above historical mean or breaching daily thresholds.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {apartments.length > 0 && (
            <select
              value={selectedApartment}
              onChange={handleApartmentChange}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none"
            >
              {apartments.map((apt) => (
                <option key={apt.id} value={apt.id}>
                  {apt.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => setShowSettingsModal(true)}
            className="rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-black px-3.5 py-2 shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>⚙️</span> Thresholds
          </button>

          <button
            onClick={handleTriggerAudit}
            disabled={actionLoading}
            className="rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black px-4 py-2.5 shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
          >
            <span>🔍</span> {actionLoading ? 'Auditing...' : 'Run Statistical Leak Audit'}
          </button>

          <button
            onClick={handleSendAdminAnomalyReport}
            disabled={sendingAnomalyReport || !selectedApartment}
            className="rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black px-4 py-2.5 shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
            title="Dispatch executive anomaly report to apartment administrator email"
          >
            <span>📊</span> {sendingAnomalyReport ? 'Dispatching...' : 'Email Anomaly Report'}
          </button>
        </div>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between shadow-sm ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{message.text}</span>
          <button onClick={() => setMessage({ type: '', text: '' })} className="text-sm font-bold opacity-70 hover:opacity-100">
            ×
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Alerts</span>
          <div className="text-2xl font-black text-rose-600">{activeAlerts.length}</div>
          <span className="text-[10px] text-rose-600 font-semibold">Requires Inspection</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Statistical 2σ Outliers</span>
          <div className="text-2xl font-black text-amber-600">{outlierAlerts.length}</div>
          <span className="text-[10px] text-amber-600 font-semibold">High Probability Leak</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Resolved Anomalies</span>
          <div className="text-2xl font-black text-emerald-600">{resolvedAlerts.length}</div>
          <span className="text-[10px] text-slate-500 font-semibold">Repaired / Cleared</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Configured Threshold</span>
          <div className="text-2xl font-black text-blue-600">
            {settings?.dailyThresholdKl || 1.5} <span className="text-xs font-bold text-slate-400">kL/day</span>
          </div>
          <span className="text-[10px] text-slate-500 font-semibold">
            {settings?.sigmaMultiplier || 2.0}σ Anomaly Multiplier
          </span>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-black text-slate-800">Anomaly & Leak Inspection Register</h2>
            <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {filteredAlerts.length} items
            </span>
          </div>

          <div className="flex gap-1.5 text-xs font-bold">
            {['ALL', 'ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Flat</th>
                <th className="py-3 px-3">Anomaly Type</th>
                <th className="py-3 px-3">Severity</th>
                <th className="py-3 px-3 text-right">Logged (kL)</th>
                <th className="py-3 px-3 text-right">Historical (μ ± σ)</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-400">
                    No alerts found for this filter. Click "Run Statistical Leak Audit" to scan meter readings.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alt) => (
                  <tr key={alt.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-3 font-mono text-slate-800 font-bold">
                      {alt.createdAt ? alt.createdAt.split('T')[0] : '—'}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-slate-900">
                      Flat {alt.household?.flatNumber}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          alt.alertType === 'LEAK_SUSPECTED_OUTLIER'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {alt.alertType === 'LEAK_SUSPECTED_OUTLIER'
                          ? '🚨 2σ Statistical Outlier'
                          : '⚠️ Threshold Breach'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          alt.severity === 'CRITICAL'
                            ? 'bg-red-600 text-white'
                            : alt.severity === 'WARNING'
                            ? 'bg-amber-500 text-white'
                            : 'bg-blue-500 text-white'
                        }`}
                      >
                        {alt.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-rose-600">
                      {alt.consumption} kL
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-500 text-[11px]">
                      {alt.baselineMean != null
                        ? `μ=${alt.baselineMean}kL, σ=${alt.baselineStdDev}kL`
                        : `Limit: ${alt.thresholdValue}kL`}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          alt.status === 'ACTIVE'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : alt.status === 'ACKNOWLEDGED'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {alt.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right space-x-1.5">
                      <button
                        onClick={() => handleSendAlertEmail(alt)}
                        disabled={sendingEmailAlertId === alt.id}
                        className="text-[10px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-2 py-1 rounded-lg transition-all"
                        title="Dispatch email alert to resident"
                      >
                        📧 {sendingEmailAlertId === alt.id ? 'Sending...' : 'Email'}
                      </button>
                      {alt.status === 'ACTIVE' && (
                        <button
                          onClick={() => handleAcknowledge(alt.id)}
                          className="text-[10px] font-bold text-amber-600 hover:text-amber-800 bg-amber-50 px-2 py-1 rounded-lg"
                        >
                          Acknowledge
                        </button>
                      )}
                      {alt.status !== 'RESOLVED' && (
                        <button
                          onClick={() => handleResolve(alt.id)}
                          className="text-[10px] font-bold text-emerald-600 hover:text-emerald-800 bg-emerald-50 px-2 py-1 rounded-lg"
                        >
                          Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-800">Configure Leak Engine Thresholds</h3>
                <p className="text-xs text-slate-500">Tune statistical anomaly and daily limits.</p>
              </div>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="h-8 w-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Daily Usage Threshold (kL / day)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={settingsForm.dailyThresholdKl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, dailyThresholdKl: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                />
                <span className="text-[10px] text-slate-400">Normal 3BHK flat consumption is ~0.5 - 1.2 kL/day.</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Statistical Outlier Multiplier (σ)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="1.0"
                  max="5.0"
                  value={settingsForm.sigmaMultiplier}
                  onChange={(e) => setSettingsForm({ ...settingsForm, sigmaMultiplier: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                />
                <span className="text-[10px] text-slate-400">2.0σ flags values in the top 2.5% tail of household distribution.</span>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="emailNotify"
                  checked={settingsForm.emailNotificationsEnabled}
                  onChange={(e) => setSettingsForm({ ...settingsForm, emailNotificationsEnabled: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="emailNotify" className="text-xs font-bold text-slate-700">
                  Enable automatic email dispatch for flagged leaks
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 shadow-md disabled:opacity-50"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leakage;
