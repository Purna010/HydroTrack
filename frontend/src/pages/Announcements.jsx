import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const INITIAL_ANNOUNCEMENTS = [
  {
    id: 'ANN-01',
    category: 'MAINTENANCE',
    urgency: 'IMPORTANT',
    title: 'Overhead Tank Cleaning & Pressure Valve Service',
    date: '2026-09-10',
    timeWindow: '10:00 AM - 02:00 PM',
    target: 'All Wings & Towers',
    author: 'Estate Management',
    content:
      'Annual hygienic overhead storage tank scrubbing and pressure-reducing valve inspection will take place this Thursday. Water supply will be suspended between 10 AM and 2 PM. Please store adequate drinking water.',
    pinned: true,
  },
  {
    id: 'ANN-02',
    category: 'SUPPLY_SCHEDULE',
    urgency: 'NORMAL',
    title: 'Municipal Supply Regularization Schedule',
    date: '2026-09-08',
    timeWindow: '06:00 AM - 09:00 AM & 06:00 PM - 09:00 PM',
    target: 'All Residents',
    author: 'Water Committee',
    content:
      'BWSSB municipal supply line pressure has been stabilized. Water inlet will operate twice daily. Supplementary private water tankers will only be booked if reservoir falls below 35%.',
    pinned: false,
  },
  {
    id: 'ANN-03',
    category: 'CONSERVATION',
    urgency: 'NORMAL',
    title: 'Aerator Installation Drive: Free Tap Nozzle Retrofitting',
    date: '2026-09-05',
    timeWindow: 'Ongoing',
    target: 'All Flats',
    author: 'Green Water Initiative',
    content:
      'Low-flow water aerators can reduce kitchen and bathroom tap water discharge by up to 40% without losing pressure. Contact maintenance office to receive your complimentary 2 aerators.',
    pinned: false,
  },
  {
    id: 'ANN-04',
    category: 'TARIFF_UPDATE',
    urgency: 'CRITICAL',
    title: 'Q3 Water Conservation Tier Slabs Notification',
    date: '2026-09-01',
    timeWindow: 'Effective 1st September 2026',
    target: 'All Households',
    author: 'Executive Committee',
    content:
      'Per general body meeting resolution, households consuming beyond 10 kL per month are billed at the Tier 2 excess slab of ₹35/kL to encourage mindful consumption and equitable cost sharing.',
    pinned: true,
  },
];

const Announcements = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [announcements, setAnnouncements] = useState([]);
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    category: 'MAINTENANCE',
    urgency: 'NORMAL',
    timeWindow: '',
    target: 'All Residents',
    content: '',
    pinned: false,
  });

  useEffect(() => {
    const saved = localStorage.getItem('hydrotrack_announcements');
    if (saved) {
      try {
        setAnnouncements(JSON.parse(saved));
      } catch (e) {
        setAnnouncements(INITIAL_ANNOUNCEMENTS);
      }
    } else {
      setAnnouncements(INITIAL_ANNOUNCEMENTS);
      localStorage.setItem('hydrotrack_announcements', JSON.stringify(INITIAL_ANNOUNCEMENTS));
    }
  }, []);

  const saveAnnouncements = (updated) => {
    setAnnouncements(updated);
    localStorage.setItem('hydrotrack_announcements', JSON.stringify(updated));
  };

  const handleCreateNotice = (e) => {
    e.preventDefault();
    const newNotice = {
      id: `ANN-${Math.floor(10 + Math.random() * 90)}`,
      title: formData.title,
      category: formData.category,
      urgency: formData.urgency,
      date: new Date().toISOString().split('T')[0],
      timeWindow: formData.timeWindow || 'Full Day',
      target: formData.target,
      author: user?.username || 'Estate Admin',
      content: formData.content,
      pinned: formData.pinned,
    };

    const updated = [newNotice, ...announcements];
    saveAnnouncements(updated);
    setShowCreateModal(false);
    setFormData({
      title: '',
      category: 'MAINTENANCE',
      urgency: 'NORMAL',
      timeWindow: '',
      target: 'All Residents',
      content: '',
      pinned: false,
    });
  };

  const handleDelete = (id) => {
    if (!window.confirm('Are you sure you want to delete this community announcement?')) return;
    const updated = announcements.filter((a) => a.id !== id);
    saveAnnouncements(updated);
  };

  // Filtering
  const filtered = announcements.filter((a) => {
    if (filterCategory !== 'ALL' && a.category !== filterCategory) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getUrgencyBadge = (u) => {
    switch (u) {
      case 'CRITICAL':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'IMPORTANT':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-100';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <span>📢</span> Community Water Notices & Broadcasts
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Official announcements regarding municipal supply, tank maintenance, and conservation advisories.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all self-start sm:self-auto"
          >
            <span>➕</span>
            <span>Post Notice</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Category Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-2xl gap-1 text-xs font-bold overflow-x-auto max-w-full">
          {['ALL', 'MAINTENANCE', 'SUPPLY_SCHEDULE', 'CONSERVATION', 'TARIFF_UPDATE'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all ${
                filterCategory === cat
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="relative max-w-xs w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search announcements..."
            className="w-full text-xs rounded-2xl border border-slate-200 bg-slate-50/50 pl-8 pr-4 py-2 focus:outline-none focus:border-blue-600"
          />
          <span className="absolute left-2.5 top-2.5 text-xs text-slate-400">🔍</span>
        </div>
      </div>

      {/* Notices Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm space-y-2">
          <div className="text-4xl">📭</div>
          <h3 className="text-sm font-black text-slate-800">No Announcements Found</h3>
          <p className="text-xs text-slate-400">There are no notices matching your current filter criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((notice) => (
            <div
              key={notice.id}
              className={`bg-white rounded-3xl border p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${
                notice.pinned ? 'border-blue-200 ring-1 ring-blue-100' : 'border-slate-100'
              }`}
            >
              <div className="space-y-3">
                {/* Header row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {notice.pinned && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 flex items-center gap-1">
                        📌 PINNED
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getUrgencyBadge(
                        notice.urgency
                      )}`}
                    >
                      {notice.urgency}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {notice.category.replace('_', ' ')}
                    </span>
                  </div>

                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(notice.id)}
                      className="text-slate-300 hover:text-rose-500 text-xs transition-colors"
                      title="Delete Notice"
                    >
                      🗑️
                    </button>
                  )}
                </div>

                {/* Title */}
                <h3 className="text-base font-black text-slate-900 tracking-tight">{notice.title}</h3>

                {/* Content */}
                <p className="text-xs text-slate-600 leading-relaxed font-medium">{notice.content}</p>

                {/* Schedule / Time window */}
                {notice.timeWindow && (
                  <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] font-semibold text-slate-700 flex items-center gap-2">
                    <span className="text-blue-500">⏰</span>
                    <span>Schedule: {notice.timeWindow}</span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                <div>
                  Target: <span className="text-slate-700 font-bold">{notice.target}</span>
                </div>
                <div>
                  Posted: <span className="text-slate-700 font-bold">{notice.date}</span> by {notice.author}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Post New Announcement */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">📢</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Post Community Notice</h3>
                  <p className="text-xs text-slate-500">Broadcast updates to residents and facility staff</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateNotice} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Notice Title / Headline
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Tanker Schedule Change for Upcoming Weekend"
                  className="w-full text-xs text-slate-800 font-bold px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  >
                    <option value="MAINTENANCE">Maintenance & Service</option>
                    <option value="SUPPLY_SCHEDULE">Supply Schedule</option>
                    <option value="CONSERVATION">Conservation Tips</option>
                    <option value="TARIFF_UPDATE">Tariff & Billing Notice</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Urgency Level
                  </label>
                  <select
                    value={formData.urgency}
                    onChange={(e) => setFormData({ ...formData, urgency: e.target.value })}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  >
                    <option value="NORMAL">Normal Advisory</option>
                    <option value="IMPORTANT">Important (High Priority)</option>
                    <option value="CRITICAL">Critical / Emergency</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Schedule / Time Window
                  </label>
                  <input
                    type="text"
                    value={formData.timeWindow}
                    onChange={(e) => setFormData({ ...formData, timeWindow: e.target.value })}
                    placeholder="e.g. 02:00 PM - 05:00 PM"
                    className="w-full text-xs text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Target Audience
                  </label>
                  <input
                    type="text"
                    value={formData.target}
                    onChange={(e) => setFormData({ ...formData, target: e.target.value })}
                    placeholder="e.g. All Residents or Wing B"
                    className="w-full text-xs text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Notice Details
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Explain the maintenance reason, impact on water pressure, and any precautions..."
                  className="w-full text-xs text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="pinnedCheck"
                  checked={formData.pinned}
                  onChange={(e) => setFormData({ ...formData, pinned: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="pinnedCheck" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Pin this notice to the top of community bulletin
                </label>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm"
                >
                  Publish Announcement
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Announcements;
