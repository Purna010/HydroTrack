import React, { useState, useEffect } from 'react';
import { alertAPI, authAPI, notificationAPI } from '../services/api';

const Notifications = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [emailLogs, setEmailLogs] = useState([]);
  const [emailConfig, setEmailConfig] = useState(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('BILL_GENERATED');
  const [showLogs, setShowLogs] = useState(true);

  useEffect(() => {
    fetchProfileAndAlerts();
    fetchEmailData();
  }, []);

  const fetchProfileAndAlerts = async () => {
    try {
      setLoading(true);
      const profRes = await authAPI.getProfile();
      setProfile(profRes.data);

      if (profRes.data.householdId) {
        const alertsRes = await alertAPI.getHouseholdAlerts(profRes.data.householdId);
        setAlerts(alertsRes.data);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledge = async (alertId) => {
    try {
      await alertAPI.acknowledge(alertId);
      setMessage({ type: 'success', text: 'Alert acknowledged.' });
      if (profile?.householdId) {
        const res = await alertAPI.getHouseholdAlerts(profile.householdId);
        setAlerts(res.data);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to update alert.' });
    }
  };

  const fetchEmailData = async () => {
    try {
      const [logsRes, configRes] = await Promise.allSettled([
        notificationAPI.getEmailLogs(),
        notificationAPI.getEmailConfig(),
      ]);
      if (logsRes.status === 'fulfilled') setEmailLogs(logsRes.value.data || []);
      if (configRes.status === 'fulfilled') setEmailConfig(configRes.value.data || null);
    } catch (err) {
      console.error('Failed to load email data:', err);
    }
  };

  const handleSendTestEmail = async () => {
    try {
      setSendingTest(true);
      setMessage({ type: '', text: '' });
      const target = customEmail.trim() || profile?.email || 'resident@hydrotrack.com';
      const res = await notificationAPI.sendTestEmail({ email: target, type: selectedTemplate });
      setMessage({
        type: 'success',
        text: `Template [${selectedTemplate}] dispatched via Brevo to ${target}! Status: ${res.data?.status || 'SENT'}`,
      });
      fetchEmailData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to dispatch test email.',
      });
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
          <span>🔔</span> Notifications & Household Alerts
        </h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Automated leak warnings, high consumption notices, and utility alerts for your household.
        </p>
      </div>

      {message.text && (
        <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold">
          {message.text}
        </div>
      )}

      <div className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center text-lg shadow-sm">
              ✉️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-slate-800 tracking-tight">Brevo Transactional Email Service</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {emailConfig?.configured ? '🟢 Live Brevo Relay (smtp-relay.brevo.com)' : '⚡ Active (Port 587)'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Automated email delivery for bills, leak warnings, and payment receipts via Brevo.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowLogs(!showLogs)}
              className="text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-all"
            >
              {showLogs ? 'Hide Email Logs' : `View Email Logs (${emailLogs.length})`}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Recipient Address</span>
            <div className="font-bold text-slate-800 truncate">{profile?.email || 'resident@hydrotrack.com'}</div>
            <div className="text-[10px] text-slate-400">Linked to Flat {profile?.flatNumber || 'Your Flat'}</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mail Relay Channel</span>
            <div className="font-bold text-slate-800">Brevo SMTP Relay (Port 587)</div>
            <div className="text-[10px] text-emerald-600 font-semibold">STARTTLS Encryption • Active</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-100 flex flex-col justify-between space-y-2">
            <div>
              <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Test Email Dispatch</span>
              <div className="text-[11px] text-slate-500 mt-0.5">Select template & send test</div>
            </div>
            <div className="space-y-1.5">
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="w-full text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500 font-bold text-slate-700"
              >
                <option value="BILL_GENERATED">💧 Monthly Utility Bill Invoice</option>
                <option value="WATER_LEAK_ALERT">🚨 Water Leak Alert</option>
                <option value="OVERUSE_ALERT">📈 Overuse Alert + Reduction Tips</option>
                <option value="ADMIN_ANOMALY_REPORT">📑 Admin Anomaly Report</option>
                <option value="TEST_EMAIL">🧪 Gateway Connectivity Test</option>
              </select>
              <div className="flex items-center gap-1.5">
                <input
                  type="email"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder={profile?.email || 'Enter recipient email...'}
                  className="w-full text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500 font-medium"
                />
                <button
                  onClick={handleSendTestEmail}
                  disabled={sendingTest}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs whitespace-nowrap shadow-sm transition-all active:scale-95"
                >
                  {sendingTest ? 'Sending...' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {showLogs && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                Email Dispatch Audit History ({emailLogs.length})
              </h3>
              <button
                onClick={fetchEmailData}
                className="text-[10px] font-bold text-blue-600 hover:underline"
              >
                🔄 Refresh Logs
              </button>
            </div>

            {emailLogs.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No email dispatches recorded in this session. Click "Send" above to test.
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/50 p-2 custom-scrollbar">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-[10px] font-bold text-slate-400 uppercase border-b border-slate-200/60">
                      <th className="p-2">ID</th>
                      <th className="p-2">Recipient</th>
                      <th className="p-2">Subject / Template</th>
                      <th className="p-2">Status</th>
                      <th className="p-2 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {emailLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-white/80 transition-colors">
                        <td className="p-2 font-mono text-[10px] text-slate-500">{log.id}</td>
                        <td className="p-2 text-slate-700 font-bold">{log.recipient}</td>
                        <td className="p-2 text-slate-600 truncate max-w-xs">{log.subject}</td>
                        <td className="p-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              log.status === 'SENT_VIA_SMTP'
                                ? 'bg-emerald-100 text-emerald-800'
                                : log.status === 'SIMULATED_SUCCESS'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="p-2 text-right text-[10px] text-slate-400 font-mono">
                          {log.timestamp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">Loading notifications...</div>
      ) : alerts.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-100 shadow-sm space-y-2">
          <div className="text-3xl">🎉</div>
          <h3 className="text-sm font-bold text-slate-800">No active alerts for your household</h3>
          <p className="text-xs text-slate-400">Everything looks normal with your water consumption.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alt) => (
            <div
              key={alt.id}
              className={`p-5 rounded-3xl border shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4 transition-all ${
                alt.status === 'ACTIVE'
                  ? 'bg-rose-50/50 border-rose-200'
                  : 'bg-white border-slate-100'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      alt.alertType === 'LEAK_SUSPECTED_OUTLIER'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {alt.alertType === 'LEAK_SUSPECTED_OUTLIER' ? '🚨 Potential Leak' : '⚠️ High Usage'}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {alt.createdAt ? alt.createdAt.split('T')[0] : ''}
                  </span>
                </div>
                <h3 className="text-sm font-black text-slate-800">{alt.title}</h3>
                <p className="text-xs text-slate-600 font-medium">{alt.message}</p>
                {alt.baselineMean != null && (
                  <p className="text-[11px] text-slate-400 font-mono">
                    Logged: <strong className="text-rose-600">{alt.consumption} kL</strong> | Normal Average: {alt.baselineMean} kL
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 self-end md:self-center">
                <span
                  className={`text-[10px] font-bold px-3 py-1 rounded-full ${
                    alt.status === 'ACTIVE'
                      ? 'bg-rose-600 text-white'
                      : alt.status === 'ACKNOWLEDGED'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {alt.status}
                </span>

                <button
                  onClick={async () => {
                    try {
                      const res = await notificationAPI.sendAlertNotification(alt.id);
                      setMessage({ type: 'success', text: `Email alert dispatched via Brevo to resident (${res.data?.recipient})!` });
                    } catch (err) {
                      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to dispatch email alert.' });
                    }
                  }}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-xl transition-all flex items-center gap-1"
                  title="Dispatch email alert to resident"
                >
                  <span>📧</span> Email Alert
                </button>

                {alt.status === 'ACTIVE' && (
                  <button
                    onClick={() => handleAcknowledge(alt.id)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-xl transition-all"
                  >
                    Acknowledge
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
