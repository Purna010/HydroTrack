import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const INITIAL_TICKETS = [
  {
    id: 'TICK-101',
    category: 'LEAKAGE',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    subject: 'Main riser pipe slow dripping in basement near Pump #2',
    description:
      'Noticed continuous water dripping from the secondary bypass valve in basement B1. Approximately 5 liters per hour loss.',
    apartmentName: 'Green Heights Apartment',
    flatNumber: 'Common Area B1',
    submittedBy: 'Harish Pillai',
    userRole: 'ADMIN',
    createdAt: '2026-09-06T10:30:00Z',
    resolutionNotes: 'Plumber dispatched on Sep 7 to replace the faulty pressure valve gasket.',
  },
  {
    id: 'TICK-102',
    category: 'METER_ISSUE',
    priority: 'MEDIUM',
    status: 'OPEN',
    subject: 'Digital meter display blank on 3rd floor',
    description:
      'The LCD display on the household inlet meter for Flat 302 is flickering and unreadable during morning hours.',
    apartmentName: 'Green Heights Apartment',
    flatNumber: 'Flat 302',
    submittedBy: 'Sripurna',
    userRole: 'RESIDENT',
    createdAt: '2026-09-07T14:15:00Z',
    resolutionNotes: '',
  },
  {
    id: 'TICK-103',
    category: 'BILLING_DISPUTE',
    priority: 'LOW',
    status: 'RESOLVED',
    subject: 'Query regarding excess slab rate on August invoice',
    description:
      'Needed clarification on whether Tier 2 tariff rate starts at 10 kL or 15 kL for 3BHK flats.',
    apartmentName: 'Green Heights Apartment',
    flatNumber: 'Flat 101',
    submittedBy: 'Rohan Mehta',
    userRole: 'RESIDENT',
    createdAt: '2026-09-04T09:00:00Z',
    resolutionNotes:
      'Clarified that base tier covers 0 to 10 kL per flat; verified invoice matches published society tariff schedule.',
  },
];

const Support = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [resolutionInput, setResolutionInput] = useState('');
  const [statusUpdateInput, setStatusUpdateInput] = useState('');

  // New ticket form
  const [formData, setFormData] = useState({
    category: 'LEAKAGE',
    priority: 'MEDIUM',
    subject: '',
    description: '',
    flatNumber: '',
  });

  useEffect(() => {
    const saved = localStorage.getItem('hydrotrack_tickets');
    if (saved) {
      try {
        setTickets(JSON.parse(saved));
      } catch (e) {
        setTickets(INITIAL_TICKETS);
      }
    } else {
      setTickets(INITIAL_TICKETS);
      localStorage.setItem('hydrotrack_tickets', JSON.stringify(INITIAL_TICKETS));
    }
  }, []);

  const saveTickets = (updated) => {
    setTickets(updated);
    localStorage.setItem('hydrotrack_tickets', JSON.stringify(updated));
  };

  const handleCreateTicket = (e) => {
    e.preventDefault();
    const newTicket = {
      id: `TICK-${Math.floor(100 + Math.random() * 900)}`,
      category: formData.category,
      priority: formData.priority,
      status: 'OPEN',
      subject: formData.subject,
      description: formData.description,
      apartmentName: 'Green Heights Apartment',
      flatNumber: formData.flatNumber || (user?.role === 'RESIDENT' ? 'Resident Flat' : 'Admin Notice'),
      submittedBy: user?.username || 'Community Member',
      userRole: user?.role || 'RESIDENT',
      createdAt: new Date().toISOString(),
      resolutionNotes: '',
    };

    const updated = [newTicket, ...tickets];
    saveTickets(updated);
    setShowCreateModal(false);
    setFormData({
      category: 'LEAKAGE',
      priority: 'MEDIUM',
      subject: '',
      description: '',
      flatNumber: '',
    });
  };

  const handleUpdateStatus = (ticketId, newStatus, notes) => {
    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: newStatus,
          resolutionNotes: notes !== undefined ? notes : t.resolutionNotes,
        };
      }
      return t;
    });
    saveTickets(updated);
    if (selectedTicket && selectedTicket.id === ticketId) {
      setSelectedTicket({
        ...selectedTicket,
        status: newStatus,
        resolutionNotes: notes !== undefined ? notes : selectedTicket.resolutionNotes,
      });
    }
  };

  // Filtering
  const filteredTickets = tickets.filter((t) => {
    if (filterStatus !== 'ALL' && t.status !== filterStatus) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        t.subject.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.flatNumber.toLowerCase().includes(q) ||
        t.submittedBy.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getPriorityBadge = (p) => {
    switch (p) {
      case 'EMERGENCY':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'HIGH':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'MEDIUM':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadge = (s) => {
    switch (s) {
      case 'OPEN':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'IN_PROGRESS':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'RESOLVED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <span>🛠️</span> Water Maintenance & Grievance Support
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Report pipeline leaks, meter inaccuracies, supply disruptions, or track maintenance requests.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
        >
          <span>➕</span>
          <span>Raise Support Ticket</span>
        </button>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <div className="text-[10px] font-bold text-slate-400 uppercase">Total Tickets</div>
          <div className="text-xl font-black text-slate-800 mt-1">{tickets.length}</div>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <div className="text-[10px] font-bold text-amber-500 uppercase">Open Issues</div>
          <div className="text-xl font-black text-amber-600 mt-1">
            {tickets.filter((t) => t.status === 'OPEN').length}
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <div className="text-[10px] font-bold text-indigo-500 uppercase">In Progress</div>
          <div className="text-xl font-black text-indigo-600 mt-1">
            {tickets.filter((t) => t.status === 'IN_PROGRESS').length}
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <div className="text-[10px] font-bold text-emerald-500 uppercase">Resolved</div>
          <div className="text-xl font-black text-emerald-600 mt-1">
            {tickets.filter((t) => t.status === 'RESOLVED').length}
          </div>
        </div>
      </div>

      {/* Main Tickets List Card */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-4">
        {/* Filter and Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex bg-slate-100 p-1 rounded-2xl gap-1 text-xs font-bold">
            {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  filterStatus === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="relative max-w-xs w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ticket ID, subject, flat..."
              className="w-full text-xs rounded-2xl border border-slate-200 bg-slate-50/50 pl-8 pr-4 py-2 focus:outline-none focus:border-blue-600"
            />
            <span className="absolute left-2.5 top-2.5 text-xs text-slate-400">🔍</span>
          </div>
        </div>

        {/* Tickets Table / List */}
        {filteredTickets.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            No support tickets match the selected filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => {
                  setSelectedTicket(ticket);
                  setResolutionInput(ticket.resolutionNotes || '');
                  setStatusUpdateInput(ticket.status);
                }}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 p-3 rounded-2xl transition-colors cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-blue-600">{ticket.id}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPriorityBadge(ticket.priority)}`}>
                      {ticket.priority}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {ticket.category.replace('_', ' ')}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">{ticket.subject}</h4>
                  <p className="text-xs text-slate-400">
                    {ticket.flatNumber} • Reported by {ticket.submittedBy} on {ticket.createdAt.split('T')[0]}
                  </p>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <span className={`text-[11px] font-bold px-3 py-1 rounded-xl border ${getStatusBadge(ticket.status)}`}>
                    {ticket.status.replace('_', ' ')}
                  </span>
                  <span className="text-slate-300">›</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Ticket Details & Status Update */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-black text-blue-600">{selectedTicket.id}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPriorityBadge(selectedTicket.priority)}`}>
                    {selectedTicket.priority}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">{selectedTicket.subject}</h3>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 text-xs space-y-2">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Description</span>
                <p className="text-slate-700 mt-0.5 font-medium leading-relaxed">{selectedTicket.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/40 text-[11px]">
                <div>
                  <span className="text-slate-400 font-semibold">Location:</span>{' '}
                  <span className="font-bold text-slate-700">{selectedTicket.flatNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Submitted:</span>{' '}
                  <span className="font-bold text-slate-700">{selectedTicket.createdAt.split('T')[0]}</span>
                </div>
              </div>
            </div>

            {/* Admin or Resolution Section */}
            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Update Status
                </label>
                <select
                  value={statusUpdateInput}
                  onChange={(e) => setStatusUpdateInput(e.target.value)}
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                >
                  <option value="OPEN">OPEN (Under Review)</option>
                  <option value="IN_PROGRESS">IN PROGRESS (Plumber/Technician Assigned)</option>
                  <option value="RESOLVED">RESOLVED (Action Complete)</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Maintenance / Resolution Notes
                </label>
                <textarea
                  rows={3}
                  value={resolutionInput}
                  onChange={(e) => setResolutionInput(e.target.value)}
                  placeholder="Add notes about plumber visit, parts replaced, or resident feedback..."
                  className="w-full text-xs text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    handleUpdateStatus(selectedTicket.id, statusUpdateInput, resolutionInput);
                    setSelectedTicket(null);
                  }}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl text-xs transition-all shadow-sm"
                >
                  Save Status & Notes
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Support Ticket */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🛠️</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Raise Water Support Ticket</h3>
                  <p className="text-xs text-slate-500">Submit a maintenance issue or service query</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-3">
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
                    <option value="LEAKAGE">Pipe Leakage / Seepage</option>
                    <option value="METER_ISSUE">Meter Reading / Inaccuracy</option>
                    <option value="WATER_SUPPLY">Low Pressure / Disruption</option>
                    <option value="BILLING_DISPUTE">Billing Query / Dispute</option>
                    <option value="WATER_QUALITY">Water Quality / Odor</option>
                    <option value="OTHER">Other Query</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High (Urgent)</option>
                    <option value="EMERGENCY">Emergency (Active Flood)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Flat Number / Location
                </label>
                <input
                  type="text"
                  required
                  value={formData.flatNumber}
                  onChange={(e) => setFormData({ ...formData, flatNumber: e.target.value })}
                  placeholder="e.g. Flat 302 or Tower A Basement"
                  className="w-full text-xs text-slate-800 font-bold px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Subject / Summary
                </label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Brief summary of the issue..."
                  className="w-full text-xs text-slate-800 font-bold px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Detailed Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Provide details (timing, pipe location, severity)..."
                  className="w-full text-xs text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm"
                >
                  Submit Ticket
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

export default Support;
