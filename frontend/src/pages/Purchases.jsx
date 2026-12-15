import React, { useState, useEffect } from 'react';
import { apartmentAPI, purchasesAPI } from '../services/api';
import exportToCsv from '../utils/csvExport';

const Purchases = () => {
  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState('');
  const [purchases, setPurchases] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showModal, setShowModal] = useState(false);
  const [filterSource, setFilterSource] = useState('ALL');

  // Form State for Recording Delivery
  const [formData, setFormData] = useState({
    id: null,
    sourceType: 'TANKER_DELIVERY',
    vendorName: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    volumeKl: '',
    unitCostPerKl: '',
    challanNumber: '',
    paymentStatus: 'PAID',
    paymentMethod: 'UPI',
    notes: '',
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
        loadPurchasesData(res.data[0].id);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load apartments.' });
    } finally {
      setLoading(false);
    }
  };

  const loadPurchasesData = async (apartmentId) => {
    try {
      setLoading(true);
      const [listRes, summaryRes] = await Promise.all([
        purchasesAPI.getAll(apartmentId),
        purchasesAPI.getSummary(apartmentId),
      ]);
      setPurchases(listRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      console.error('Failed to load purchases:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApartmentChange = (e) => {
    const aptId = e.target.value;
    setSelectedApartment(aptId);
    setMessage({ type: '', text: '' });
    loadPurchasesData(aptId);
  };

  const handleOpenCreate = () => {
    setFormData({
      id: null,
      sourceType: 'TANKER_DELIVERY',
      vendorName: '',
      purchaseDate: new Date().toISOString().split('T')[0],
      volumeKl: '',
      unitCostPerKl: '',
      challanNumber: '',
      paymentStatus: 'PAID',
      paymentMethod: 'UPI',
      notes: '',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (item) => {
    setFormData({
      id: item.id,
      sourceType: item.sourceType,
      vendorName: item.vendorName,
      purchaseDate: item.purchaseDate,
      volumeKl: item.volumeKl.toString(),
      unitCostPerKl: item.unitCostPerKl.toString(),
      challanNumber: item.challanNumber || '',
      paymentStatus: item.paymentStatus,
      paymentMethod: item.paymentMethod || 'UPI',
      notes: item.notes || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedApartment) return;

    try {
      setActionLoading(true);
      setMessage({ type: '', text: '' });

      const payload = {
        apartmentId: parseInt(selectedApartment),
        sourceType: formData.sourceType,
        vendorName: formData.vendorName,
        purchaseDate: formData.purchaseDate,
        volumeKl: parseFloat(formData.volumeKl),
        unitCostPerKl: parseFloat(formData.unitCostPerKl),
        challanNumber: formData.challanNumber,
        paymentStatus: formData.paymentStatus,
        paymentMethod: formData.paymentMethod,
        notes: formData.notes,
      };

      if (formData.id) {
        await purchasesAPI.update(formData.id, payload);
        setMessage({ type: 'success', text: 'Water procurement record updated successfully!' });
      } else {
        await purchasesAPI.create(payload);
        setMessage({ type: 'success', text: 'Bulk water delivery recorded successfully!' });
      }

      setShowModal(false);
      loadPurchasesData(selectedApartment);
    } catch (err) {
      const errorMsg = typeof err.response?.data === 'string'
        ? err.response.data
        : (err.response?.data?.message || err.message || 'Failed to record purchase.');
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this procurement record?')) return;

    try {
      setActionLoading(true);
      await purchasesAPI.delete(id);
      setMessage({ type: 'success', text: 'Record deleted.' });
      loadPurchasesData(selectedApartment);
    } catch (err) {
      const errorMsg = typeof err.response?.data === 'string'
        ? err.response.data
        : (err.response?.data?.message || err.message || 'Failed to delete record.');
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered list
  const filteredPurchases = filterSource === 'ALL'
    ? purchases
    : purchases.filter((p) => p.sourceType === filterSource);

  // Computed total cost preview in modal
  const computedModalTotal = (parseFloat(formData.volumeKl) || 0) * (parseFloat(formData.unitCostPerKl) || 0);

  const handleExportCsv = () => {
    if (!filteredPurchases || filteredPurchases.length === 0) {
      alert('No water procurement records available to export.');
      return;
    }
    const currentAptName = apartments.find(a => a.id.toString() === selectedApartment)?.name || 'Community';
    const filename = `${currentAptName.replace(/[^a-zA-Z0-9_-]/g, '_')}_Water_Procurement_${new Date().toISOString().split('T')[0]}.csv`;

    const headers = [
      'Challan # / Invoice',
      'Date',
      'Source Type',
      'Vendor / Supplier',
      'Volume (kL)',
      'Rate per kL (₹)',
      'Total Amount (₹)',
      'Payment Status',
      'Payment Method',
      'Notes'
    ];

    const data = filteredPurchases.map(p => [
      p.challanNumber || `ORD-${p.id}`,
      p.purchaseDate || '',
      p.sourceType || 'TANKER_DELIVERY',
      p.vendorName || '',
      p.volumeKl != null ? p.volumeKl : 0,
      p.unitCostPerKl != null ? p.unitCostPerKl : 0,
      p.totalCost != null ? p.totalCost : 0,
      p.paymentStatus || 'PAID',
      p.paymentMethod || 'UPI',
      p.notes || ''
    ]);

    exportToCsv(filename, headers, data);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <span>🚚</span> Bulk Water Purchase Tracking
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Log and reconcile apartment-level water procurement including water tankers, municipal pipeline bills, and vendor delivery receipts.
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
            onClick={handleExportCsv}
            className="rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold px-3.5 py-2.5 shadow-sm transition-all flex items-center gap-1.5"
            title="Download records as CSV"
          >
            <span>📥</span> Export CSV
          </button>

          <button
            onClick={handleOpenCreate}
            className="rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black px-4 py-2.5 shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center gap-1.5"
          >
            <span>+</span> Log Water Delivery
          </button>
        </div>
      </div>

      {/* Message Banner */}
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

      {/* Top Procurement KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Procured Volume</span>
            <div className="text-2xl font-black text-blue-600">{summary.totalVolumeKl.toLocaleString()} kL</div>
            <span className="text-[10px] text-slate-500 font-semibold">{summary.totalPurchasesCount} Deliveries Logged</span>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Procurement Spend</span>
            <div className="text-2xl font-black text-slate-800">₹{summary.totalCost.toLocaleString()}</div>
            <span className="text-[10px] text-emerald-600 font-semibold">Tracked Expense</span>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Avg. Procurement Cost</span>
            <div className="text-2xl font-black text-cyan-600">₹{summary.averageUnitCostPerKl} <span className="text-xs font-bold text-slate-400">/ kL</span></div>
            <span className="text-[10px] text-slate-500 font-semibold">~₹{(summary.averageUnitCostPerKl / 1000).toFixed(3)} per litre</span>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Water Balance & Loss</span>
            <div className="text-2xl font-black text-amber-600">{summary.waterBalanceLossKl} kL</div>
            <span className="text-[10px] text-amber-600 font-semibold">
              {summary.waterLossPercentage}% unmetered / common loss
            </span>
          </div>
        </div>
      )}

      {/* Main Table Container */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden space-y-4 p-6">
        {/* Table Filters & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-black text-slate-800">Procurement & Delivery Log</h2>
            <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {filteredPurchases.length} records
            </span>
          </div>

          {/* Source Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            {['ALL', 'TANKER_DELIVERY', 'MUNICIPAL_SUPPLY', 'BOREWELL_COMMERCIAL'].map((src) => (
              <button
                key={src}
                onClick={() => setFilterSource(src)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  filterSource === src
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {src === 'ALL'
                  ? 'All Sources'
                  : src === 'TANKER_DELIVERY'
                  ? '🚚 Tankers'
                  : src === 'MUNICIPAL_SUPPLY'
                  ? '🏛️ Municipal'
                  : '💧 Borewell'}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Vendor / Agency</th>
                <th className="py-3 px-4">Challan / Ref #</th>
                <th className="py-3 px-4 text-right">Volume (kL)</th>
                <th className="py-3 px-4 text-right">Unit Rate</th>
                <th className="py-3 px-4 text-right">Total Cost</th>
                <th className="py-3 px-4 text-center">Payment Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredPurchases.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-10 text-center text-slate-400">
                    No procurement records found. Click "+ Log Water Delivery" to add your first bulk purchase.
                  </td>
                </tr>
              ) : (
                filteredPurchases.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-800 font-bold">{item.purchaseDate}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          item.sourceType === 'TANKER_DELIVERY'
                            ? 'bg-blue-50 text-blue-700 border border-blue-100'
                            : item.sourceType === 'MUNICIPAL_SUPPLY'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                        }`}
                      >
                        {item.sourceType === 'TANKER_DELIVERY'
                          ? '🚚 Water Tanker'
                          : item.sourceType === 'MUNICIPAL_SUPPLY'
                          ? '🏛️ Municipal'
                          : '💧 Borewell'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">{item.vendorName}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">{item.challanNumber || '—'}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-blue-600">{item.volumeKl} kL</td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600">₹{item.unitCostPerKl}/kL</td>
                    <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900">₹{item.totalCost?.toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          item.paymentStatus === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.paymentStatus} ({item.paymentMethod})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="text-blue-600 hover:text-blue-800 font-bold text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="text-rose-600 hover:text-rose-800 font-bold text-xs"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Delivery Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 space-y-5 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-800">
                  {formData.id ? 'Edit Procurement Record' : 'Log Bulk Water Delivery'}
                </h3>
                <p className="text-xs text-slate-500">Record water tankers or municipal supply receipts.</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="h-8 w-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Source Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Source Type</label>
                  <select
                    value={formData.sourceType}
                    onChange={(e) => setFormData({ ...formData, sourceType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="TANKER_DELIVERY">🚚 Water Tanker Delivery</option>
                    <option value="MUNICIPAL_SUPPLY">🏛️ Municipal Pipeline Supply</option>
                    <option value="BOREWELL_COMMERCIAL">💧 Commercial Borewell</option>
                    <option value="OTHER">Other Source</option>
                  </select>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Vendor Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Vendor / Agency Name</label>
                <input
                  type="text"
                  placeholder="e.g. Cauvery Water Tankers, BWSSB Supply"
                  value={formData.vendorName}
                  onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Volume & Unit Cost */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Volume (kL)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    placeholder="e.g. 12.0"
                    value={formData.volumeKl}
                    onChange={(e) => setFormData({ ...formData, volumeKl: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[10px] text-slate-400">1 kL = 1,000 Litres</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit Cost (₹ / kL)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    placeholder="e.g. 35.0"
                    value={formData.unitCostPerKl}
                    onChange={(e) => setFormData({ ...formData, unitCostPerKl: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[10px] text-slate-400">Price per 1,000 L</span>
                </div>
              </div>

              {/* Auto Total Calculated Banner */}
              <div className="rounded-2xl bg-blue-50 border border-blue-100 p-3.5 flex items-center justify-between text-xs font-bold">
                <span className="text-blue-900">Total Calculated Cost:</span>
                <span className="text-base font-black text-blue-700">₹{computedModalTotal.toLocaleString()}</span>
              </div>

              {/* Challan & Payment */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Challan / Slip #</label>
                  <input
                    type="text"
                    placeholder="CH-9821"
                    value={formData.challanNumber}
                    onChange={(e) => setFormData({ ...formData, challanNumber: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={formData.paymentStatus}
                    onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="PAID">PAID</option>
                    <option value="UNPAID">UNPAID</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Method</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="UPI">UPI</option>
                    <option value="NEFT">NEFT / Bank</option>
                    <option value="CASH">Cash</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Driver Details</label>
                <input
                  type="text"
                  placeholder="Optional remarks, driver phone number, water TDS reading..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 py-2 shadow-md transition-all active:scale-95 disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : formData.id ? 'Update Record' : 'Save Delivery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Purchases;
