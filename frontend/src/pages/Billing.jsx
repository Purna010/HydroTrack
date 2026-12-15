import React, { useState, useEffect } from 'react';
import { apartmentAPI, billingAPI, cycleAPI, notificationAPI } from '../services/api';
import exportToCsv from '../utils/csvExport';

const Billing = () => {
  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState(null);
  const [cycles, setCycles] = useState([]);
  const [selectedCycle, setSelectedCycle] = useState(null);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sendingBillEmailId, setSendingBillEmailId] = useState(null);
  const [sendingCycleEmails, setSendingCycleEmails] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [calculationMode, setCalculationMode] = useState('TIERED_TARIFF');
  const [ratePerKl, setRatePerKl] = useState('20.0');
  const [fixedCharges, setFixedCharges] = useState('50.0');
  const [dueDays, setDueDays] = useState('15');
  const [totalOperatingCost, setTotalOperatingCost] = useState('');
  const [sharedAreaCost, setSharedAreaCost] = useState('0.0');

  const [showCycleModal, setShowCycleModal] = useState(false);
  const [cycleForm, setCycleForm] = useState({
    name: 'September 2026 Cycle',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
  });

  const [selectedBillForReceipt, setSelectedBillForReceipt] = useState(null);
  const [statusUpdateBill, setStatusUpdateBill] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentNotes, setPaymentNotes] = useState('');

  const handleDownloadPdf = async (bill) => {
    try {
      await billingAPI.downloadInvoicePdf(bill.id, bill.invoiceNumber);
    } catch (err) {
      setError('Failed to download PDF invoice.');
    }
  };

  useEffect(() => {
    fetchApartments();
  }, []);

  useEffect(() => {
    if (selectedApartment) {
      fetchCycles(selectedApartment.id);
      fetchBills(selectedApartment.id, selectedCycle?.id);

      const pollInterval = setInterval(() => {
        if (document.visibilityState === 'visible') {
          fetchBills(selectedApartment.id, selectedCycle?.id, false);
        }
      }, 3500);

      const onFocus = () => {
        fetchBills(selectedApartment.id, selectedCycle?.id, false);
      };
      window.addEventListener('focus', onFocus);

      return () => {
        clearInterval(pollInterval);
        window.removeEventListener('focus', onFocus);
      };
    } else {
      setBills([]);
      setCycles([]);
    }
  }, [selectedApartment, selectedCycle?.id]);

  const fetchApartments = async () => {
    try {
      const res = await apartmentAPI.getAll();
      setApartments(res.data);
      if (res.data.length > 0 && !selectedApartment) {
        setSelectedApartment(res.data[0]);
      }
    } catch (err) {
      setError('Failed to load apartments.');
    }
  };

  const fetchCycles = async (aptId) => {
    try {
      const res = await cycleAPI.getByApartment(aptId);
      setCycles(res.data || []);
      if (res.data && res.data.length > 0 && !selectedCycle) {
        const open = res.data.find((c) => c.status === 'OPEN') || res.data[0];
        setSelectedCycle(open);
      }
    } catch (err) {
      console.error('Failed to load cycles:', err);
    }
  };

  const fetchBills = async (aptId, cycleId, showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const res = await billingAPI.getApartmentBills(aptId, cycleId ? { billingCycleId: cycleId } : {});
      setBills(res.data || []);
    } catch (err) {
      if (showLoading) setError('Failed to load bills.');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const handleCreateCycle = async (e) => {
    e.preventDefault();
    if (!selectedApartment) return;
    try {
      setLoading(true);
      setError('');
      const res = await cycleAPI.open({
        apartmentId: selectedApartment.id,
        name: cycleForm.name,
        startDate: cycleForm.startDate,
        endDate: cycleForm.endDate,
      });
      setSuccess(`Cycle "${res.data.name}" opened successfully!`);
      setShowCycleModal(false);
      setSelectedCycle(res.data);
      fetchCycles(selectedApartment.id);
      fetchBills(selectedApartment.id, res.data.id);
    } catch (err) {
      const msg = typeof err.response?.data === 'string' ? err.response.data : (err.response?.data?.message || 'Failed to open cycle.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizeCycle = async (cycleId) => {
    if (!window.confirm('Are you sure you want to finalize this billing cycle? Invoices will be locked.')) return;
    try {
      setLoading(true);
      setError('');
      await cycleAPI.finalize(cycleId);
      setSuccess('Billing cycle finalized successfully! Invoices are locked.');
      fetchCycles(selectedApartment.id);
    } catch (err) {
      setError('Failed to finalize cycle.');
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveCycle = async (cycleId) => {
    if (!window.confirm('Are you sure you want to archive this billing cycle?')) return;
    try {
      setLoading(true);
      setError('');
      await cycleAPI.archive(cycleId);
      setSuccess('Billing cycle archived for records.');
      fetchCycles(selectedApartment.id);
    } catch (err) {
      setError('Failed to archive cycle.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateBills = async (e) => {
    e.preventDefault();
    if (!selectedApartment) return;
    setError('');
    setSuccess('');
    setGenerating(true);
    try {
      const payload = {
        apartmentId: selectedApartment.id,
        billingCycleId: selectedCycle?.id,
        calculationMode,
        ratePerKl: parseFloat(ratePerKl) || 20.0,
        fixedCharges: parseFloat(fixedCharges) || 50.0,
        dueDays: parseInt(dueDays) || 15,
        sharedAreaCost: parseFloat(sharedAreaCost) || 0.0,
        totalOperatingCost: totalOperatingCost ? parseFloat(totalOperatingCost) : null,
      };

      const res = await billingAPI.generate(payload);
      setSuccess(`Successfully generated ${res.data.length} bills using ${calculationMode === 'PROPORTIONAL_DISTRIBUTION' ? 'Proportional Consumption & Area Distribution' : 'Volumetric Tiered Slabs'}!`);
      setShowGenerateModal(false);
      fetchBills(selectedApartment.id, selectedCycle?.id);
    } catch (err) {
      const msg = typeof err.response?.data === 'string' ? err.response.data : (err.response?.data?.message || 'Failed to generate bills.');
      setError(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleStatusQuick = async (bill) => {
    const newStatus = bill.status === 'PAID' ? 'UNPAID' : 'PAID';
    setError('');
    setSuccess('');
    try {
      await billingAPI.updateStatus(bill.id, {
        status: newStatus,
        paymentMethod: newStatus === 'PAID' ? 'ADMIN_VERIFIED' : null,
        notes: newStatus === 'PAID' ? 'Marked as paid by admin' : 'Reverted to unpaid by admin',
      });
      setSuccess(`Bill #${bill.invoiceNumber} marked as ${newStatus}!`);
      fetchBills(selectedApartment.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update payment status.');
    }
  };

  const handleVerifyPayment = async (bill) => {
    setError('');
    setSuccess('');
    try {
      await billingAPI.verifyPayment(bill.id);
      setSuccess(`Payment for Bill #${bill.invoiceNumber} (Flat ${bill.household?.flatNumber}) verified successfully by admin!`);
      fetchBills(selectedApartment.id, selectedCycle?.id, false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to verify payment.');
    }
  };

  const handleStatusSubmitModal = async (e) => {
    e.preventDefault();
    if (!statusUpdateBill) return;
    setError('');
    setSuccess('');
    try {
      await billingAPI.updateStatus(statusUpdateBill.id, {
        status: 'PAID',
        paymentMethod,
        notes: paymentNotes,
      });
      setSuccess(`Bill #${statusUpdateBill.invoiceNumber} recorded as PAID via ${paymentMethod}!`);
      setStatusUpdateBill(null);
      setPaymentNotes('');
      fetchBills(selectedApartment.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleExportCsv = () => {
    if (!filteredBills || filteredBills.length === 0) {
      alert('No bills available to export.');
      return;
    }

    const headers = [
      'Invoice #',
      'Flat #',
      'Resident Name',
      'Consumption (kL)',
      'Previous Reading',
      'Current Reading',
      'Rate/kL (INR)',
      'Water Charges (INR)',
      'Fixed Charges (INR)',
      'Total Amount (INR)',
      'Due Date',
      'Status',
      'Payment Method',
      'Admin Verified',
      'Paid At',
      'Notes',
    ];

    const rows = filteredBills.map((b) => [
      b.invoiceNumber || '',
      b.household?.flatNumber || '',
      b.residentName || 'N/A',
      b.totalConsumptionKl ?? '',
      b.previousReading ?? '',
      b.currentReading ?? '',
      b.ratePerKl ?? '',
      b.waterCharges ?? '',
      b.fixedCharges ?? '',
      b.totalAmount ? b.totalAmount.toFixed(2) : '0.00',
      b.dueDate || '',
      b.status || '',
      b.paymentMethod || '',
      b.verifiedByAdmin ? 'YES' : 'NO',
      b.paidAt || '',
      b.notes || '',
    ]);

    const dateStr = new Date().toISOString().split('T')[0];
    const aptName = (selectedApartment?.name || 'apartment').replace(/\s+/g, '_').toLowerCase();
    exportToCsv(`water_bills_${aptName}_${dateStr}.csv`, headers, rows);
  };

  const handleSendBillEmail = async (billId) => {
    try {
      setSendingBillEmailId(billId);
      setError('');
      setSuccess('');
      const res = await notificationAPI.sendBillNotification(billId);
      setSuccess(`Invoice successfully sent via Brevo to resident (${res.data?.recipient})!`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dispatch invoice email.');
    } finally {
      setSendingBillEmailId(null);
    }
  };

  const handleSendCycleBillEmails = async () => {
    if (!selectedCycle) return;
    try {
      setSendingCycleEmails(true);
      setError('');
      setSuccess('');
      const res = await notificationAPI.sendCycleBillNotifications(selectedCycle.id);
      setSuccess(`Successfully sent ${res.data?.dispatchedCount || 0} invoices via Brevo for this billing cycle!`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dispatch batch cycle invoice emails.');
    } finally {
      setSendingCycleEmails(false);
    }
  };

  const totalBilled = bills.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
  const paidBills = bills.filter((b) => b.status === 'PAID');
  const unpaidBills = bills.filter((b) => b.status === 'UNPAID');
  const totalPaid = paidBills.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
  const totalUnpaid = unpaidBills.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
  const collectionRate = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0;

  const filteredBills = bills
    .filter((b) => {
      if (statusFilter === 'PAID' && b.status !== 'PAID') return false;
      if (statusFilter === 'UNPAID' && b.status !== 'UNPAID') return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const flat = b.household?.flatNumber?.toLowerCase() || '';
        const resident = b.residentName?.toLowerCase() || '';
        const inv = b.invoiceNumber?.toLowerCase() || '';
        return flat.includes(q) || resident.includes(q) || inv.includes(q);
      }
      return true;
    })
    .sort((a, b) => {
      const flatA = a.household?.flatNumber || '';
      const flatB = b.household?.flatNumber || '';
      const cmp = flatA.localeCompare(flatB, undefined, { numeric: true, sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return (a.id || 0) - (b.id || 0);
    });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing & Invoices Management</h1>
          <p className="text-sm text-slate-500">
            Generate cycle water bills, track unpaid dues, and record resident payments.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCsv}
            disabled={bills.length === 0}
            className="inline-flex items-center gap-1.5 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
            title="Download billing records as CSV"
          >
            <span>📥</span>
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowCycleModal(true)}
            disabled={!selectedApartment || loading}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
          >
            <span>📅</span>
            <span>+ Open Cycle</span>
          </button>
          <button
            onClick={() => setShowGenerateModal(true)}
            disabled={!selectedApartment || loading || selectedCycle?.status === 'FINALIZED'}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-bold px-5 py-2.5 rounded-2xl shadow-sm transition-all self-start sm:self-auto"
          >
            <span>⚡</span>
            <span>Generate Cycle Bills</span>
          </button>
        </div>
      </div>

      {selectedCycle && (
        <div className="p-4 rounded-3xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <span className="text-xl">📅</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black tracking-tight">{selectedCycle.name}</span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    selectedCycle.status === 'OPEN'
                      ? 'bg-emerald-500 text-white'
                      : selectedCycle.status === 'FINALIZED'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-600 text-slate-300'
                  }`}
                >
                  {selectedCycle.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                {selectedCycle.startDate} to {selectedCycle.endDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cycles.length > 1 && (
              <select
                value={selectedCycle.id}
                onChange={(e) => {
                  const c = cycles.find((x) => x.id === parseInt(e.target.value));
                  setSelectedCycle(c);
                  fetchBills(selectedApartment.id, c.id);
                }}
                className="bg-slate-800 text-white border border-slate-700 rounded-xl px-2.5 py-1 text-xs font-bold"
              >
                {cycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.status})
                  </option>
                ))}
              </select>
            )}

            {selectedCycle.status === 'OPEN' && (
              <button
                onClick={() => handleFinalizeCycle(selectedCycle.id)}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black px-3 py-1.5 rounded-xl shadow transition-all"
              >
                🔒 Finalize Period
              </button>
            )}

            {selectedCycle.status === 'FINALIZED' && (
              <button
                onClick={() => handleArchiveCycle(selectedCycle.id)}
                className="bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all"
              >
                📦 Archive
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-red-50 p-4 text-xs font-semibold text-red-600 border border-red-100 flex items-center justify-between">
          <span>⚠️ {error}</span>
          <button onClick={() => setError('')} className="text-red-400 hover:text-red-700">✕</button>
        </div>
      )}

      {success && (
        <div className="rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-700 border border-emerald-100 flex items-center justify-between">
          <span>✅ {success}</span>
          <button onClick={() => setSuccess('')} className="text-emerald-500 hover:text-emerald-800">✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-sm flex flex-col justify-between">
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
            Selected Apartment
          </label>
          <select
            value={selectedApartment?.id || ''}
            onChange={(e) => {
              const apt = apartments.find((a) => a.id === parseInt(e.target.value));
              setSelectedApartment(apt);
            }}
            className="w-full text-xs font-bold text-slate-700 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-slate-50/50"
          >
            {apartments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <div className="text-[10px] text-slate-400 mt-2 font-medium">
            {selectedApartment ? `${selectedApartment.address}` : 'No apartment selected'}
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-sm">
          <div className="text-xs font-semibold text-slate-400">Total Invoiced</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">₹{totalBilled.toFixed(2)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">{bills.length} Total Bills Generated</div>
        </div>

        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-sm">
          <div className="text-xs font-semibold text-slate-400">Paid Amount</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">₹{totalPaid.toFixed(2)}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">
            🟢 {paidBills.length} Paid ({collectionRate}%)
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-sm">
          <div className="text-xs font-semibold text-slate-400">Unpaid / Pending</div>
          <div className="mt-1 text-2xl font-bold text-amber-600">₹{totalUnpaid.toFixed(2)}</div>
          <div className="text-[10px] text-amber-600 font-semibold mt-0.5">
            🔴 {unpaidBills.length} Unpaid Bills
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-100 p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex bg-slate-100 p-1 rounded-2xl gap-1 text-xs font-bold">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All Bills ({bills.length})
            </button>
            <button
              onClick={() => setStatusFilter('UNPAID')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === 'UNPAID'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              🔴 Unpaid ({unpaidBills.length})
            </button>
            <button
              onClick={() => setStatusFilter('PAID')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === 'PAID'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              🟢 Paid ({paidBills.length})
            </button>
          </div>

          <div className="flex items-center gap-2 max-w-sm w-full">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search flat, resident, invoice #..."
                className="w-full text-xs rounded-2xl border border-slate-200 bg-slate-50/50 pl-8 pr-4 py-2 focus:outline-none focus:border-blue-500"
              />
              <span className="absolute left-2.5 top-2.5 text-xs text-slate-400">🔍</span>
            </div>
            <button
              onClick={handleExportCsv}
              disabled={bills.length === 0}
              className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-2 rounded-2xl shadow-xs transition-all shrink-0"
              title="Export displayed bills to CSV"
            >
              <span>📥</span>
              <span>CSV</span>
            </button>
            <button
              onClick={handleSendCycleBillEmails}
              disabled={sendingCycleEmails || !selectedCycle || bills.length === 0}
              className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 text-xs font-bold px-3 py-2 rounded-2xl shadow-xs transition-all shrink-0 disabled:opacity-50"
              title="Send invoices via Brevo email to all residents in this cycle"
            >
              <span>📧</span>
              <span>{sendingCycleEmails ? 'Dispatching...' : 'Email All Invoices'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-3">Invoice #</th>
                <th className="py-3 px-3">Household / Resident</th>
                <th className="py-3 px-3">Consumption (kL)</th>
                <th className="py-3 px-3">Water + Fixed (₹)</th>
                <th className="py-3 px-3">Total Amount</th>
                <th className="py-3 px-3">Due Date</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Admin Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredBills.map((bill) => (
                <tr key={bill.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-3 font-mono font-bold text-slate-800">
                    {bill.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-slate-800">Flat {bill.household?.flatNumber}</div>
                    <div className="text-[10px] text-slate-400">
                      {bill.residentName || 'No resident assigned'}
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-blue-600">{bill.totalConsumptionKl} kL</div>
                    <div className="text-[10px] text-slate-400">
                      {bill.previousReading} → {bill.currentReading}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-slate-600">
                    <div>₹{bill.waterCharges} + ₹{bill.fixedCharges}</div>
                    <div className="text-[10px] text-slate-400">@ ₹{bill.ratePerKl}/kL</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-slate-900 text-sm">
                      ₹{bill.totalAmount.toFixed(2)}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-slate-500 font-medium">
                    {bill.dueDate}
                  </td>
                  <td className="py-3.5 px-3">
                    {bill.status === 'PAID' ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                            <span>🟢</span>
                            <span>PAID</span>
                          </span>
                          {bill.paymentMethod?.includes('RAZORPAY') && (
                            <span className="inline-flex items-center gap-0.5 bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full text-[9px] font-black">
                              ⚡ RAZORPAY
                            </span>
                          )}
                        </div>
                        <div>
                          {bill.verifiedByAdmin ? (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                              ✓ Admin Verified
                            </span>
                          ) : bill.paymentMethod?.includes('RAZORPAY') ? (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md animate-pulse">
                              ⏳ Needs Verification
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                              {bill.paymentMethod || 'VERIFIED'}
                            </span>
                          )}
                        </div>
                        {bill.notes && (
                          <div className="text-[9px] font-mono text-slate-400 truncate max-w-[140px]" title={bill.notes}>
                            {bill.notes}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full text-[10px] font-bold">
                        <span>🔴</span>
                        <span>UNPAID</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedBillForReceipt(bill)}
                        className="text-[10px] font-bold text-slate-500 hover:text-blue-600 px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-blue-50 transition-colors"
                      >
                        📄 Receipt
                      </button>

                      <button
                        onClick={() => handleDownloadPdf(bill)}
                        className="text-[10px] font-bold text-red-600 hover:text-red-700 px-2 py-1 rounded-xl bg-red-50 hover:bg-red-100 transition-colors flex items-center gap-1"
                        title="Download PDF Invoice"
                      >
                        <span>📥</span> PDF
                      </button>

                      <button
                        onClick={() => handleSendBillEmail(bill.id)}
                        disabled={sendingBillEmailId === bill.id}
                        className="text-[10px] font-bold text-blue-600 hover:text-blue-700 px-2 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 transition-colors flex items-center gap-1"
                        title="Send invoice via Brevo email to flat resident"
                      >
                        <span>📧</span> {sendingBillEmailId === bill.id ? 'Sending...' : 'Email'}
                      </button>

                      {bill.status === 'UNPAID' ? (
                        <button
                          onClick={() => setStatusUpdateBill(bill)}
                          className="text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1 rounded-xl transition-all shadow-sm"
                        >
                          ✓ Mark as Paid
                        </button>
                      ) : !bill.verifiedByAdmin ? (
                        <button
                          onClick={() => handleVerifyPayment(bill)}
                          className="text-[10px] font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-3 py-1 rounded-xl transition-all shadow-sm flex items-center gap-1 animate-pulse"
                          title="Click to manually verify resident's Razorpay payment"
                        >
                          <span>✓</span> Verify Paid
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleStatusQuick(bill)}
                          className="text-[10px] font-bold text-amber-700 bg-amber-100 hover:bg-amber-200 px-3 py-1 rounded-xl transition-all"
                        >
                          ↩ Mark as Unpaid
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredBills.length === 0 && !loading && (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-slate-400 text-xs">
                    {bills.length === 0
                      ? 'No bills generated yet for this apartment. Click "Generate Cycle Bills" above to start!'
                      : 'No bills match your search criteria.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showGenerateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">⚡</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Generate Water Bills</h3>
                  <p className="text-xs text-slate-500">{selectedApartment?.name}</p>
                </div>
              </div>
              <button
                onClick={() => setShowGenerateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGenerateBills} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Billing Engine Calculation Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCalculationMode('TIERED_TARIFF')}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border ${
                      calculationMode === 'TIERED_TARIFF'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    🌟 Tiered Tariff Slabs
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalculationMode('PROPORTIONAL_DISTRIBUTION')}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border ${
                      calculationMode === 'PROPORTIONAL_DISTRIBUTION'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    ⚖️ Proportional & Area Fallback
                  </button>
                </div>
              </div>

              {calculationMode === 'PROPORTIONAL_DISTRIBUTION' ? (
                <>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Total Apartment Water Cost to Distribute (₹)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={totalOperatingCost}
                      onChange={(e) => setTotalOperatingCost(e.target.value)}
                      className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                      placeholder="Leave blank to auto-use Bulk Purchases total"
                    />
                    <span className="text-[10px] text-slate-400">
                      Apportions proportionally by metered consumption (Ci / ΣC). Flats without meters fallback to flat area (sqft) share.
                    </span>
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Base Water Rate (₹ per kL)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={ratePerKl}
                    onChange={(e) => setRatePerKl(e.target.value)}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                    placeholder="20.0"
                  />
                  <span className="text-[10px] text-slate-400">
                    Applies apartment's configured tiered slab (Base first 10 kL, higher rate beyond).
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Fixed Maintenance (₹)
                  </label>
                  <input
                    type="number"
                    step="1"
                    required
                    value={fixedCharges}
                    onChange={(e) => setFixedCharges(e.target.value)}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                    placeholder="50"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Shared Area Pool (₹)
                  </label>
                  <input
                    type="number"
                    step="10"
                    value={sharedAreaCost}
                    onChange={(e) => setSharedAreaCost(e.target.value)}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                    placeholder="0.0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Payment Due Days from Today
                </label>
                <input
                  type="number"
                  required
                  value={dueDays}
                  onChange={(e) => setDueDays(e.target.value)}
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  placeholder="15"
                />
              </div>

              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-[10px] text-blue-700 leading-normal">
                ℹ️ All flats in this apartment will be billed based on their logged meter readings. Newly generated bills will default to <strong>UNPAID</strong> until marked paid.
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={generating}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm"
                >
                  {generating ? 'Calculating & Generating...' : 'Generate Bills Now'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {statusUpdateBill && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">💰</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Record Resident Payment</h3>
                  <p className="text-xs text-slate-500">
                    Flat {statusUpdateBill.household?.flatNumber} — Invoice #{statusUpdateBill.invoiceNumber}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setStatusUpdateBill(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between font-semibold text-slate-600">
                <span>Total Amount Due:</span>
                <span className="text-base font-bold text-slate-900">₹{statusUpdateBill.totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Resident:</span>
                <span className="font-bold text-slate-700">{statusUpdateBill.residentName || 'N/A'}</span>
              </div>
            </div>

            <form onSubmit={handleStatusSubmitModal} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                >
                  <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                  <option value="CASH">Cash Payment</option>
                  <option value="BANK_TRANSFER">Direct Bank Transfer / NEFT</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Transaction Reference / Notes (Optional)
                </label>
                <input
                  type="text"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="e.g. UPI Ref #982347293"
                  className="w-full text-xs text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm"
                >
                  Confirm Payment Received
                </button>
                <button
                  type="button"
                  onClick={() => setStatusUpdateBill(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedBillForReceipt && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">💧</span>
                <div>
                  <h3 className="text-base font-black tracking-tight text-slate-800 uppercase">HydroTrack Invoice</h3>
                  <p className="text-[10px] text-slate-400 font-mono font-bold">#{selectedBillForReceipt.invoiceNumber}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedBillForReceipt(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Billed To</span>
                <div className="font-bold text-slate-900 mt-0.5">Flat {selectedBillForReceipt.household?.flatNumber}</div>
                <div className="text-xs text-slate-800 font-bold mt-0.5">{selectedBillForReceipt.residentName || selectedBillForReceipt.household?.residentName || 'Resident'}</div>
                <div className="text-[10px] text-slate-500">{selectedApartment?.name}</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Payment Status</span>
                <div className="mt-0.5">
                  {selectedBillForReceipt.status === 'PAID' ? (
                    <span className="inline-block bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                      🟢 PAID ({selectedBillForReceipt.paymentMethod || 'VERIFIED'})
                    </span>
                  ) : (
                    <span className="inline-block bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                      🔴 UNPAID (Due: {selectedBillForReceipt.dueDate})
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">Invoice Date: {selectedBillForReceipt.billDate}</div>
              </div>
            </div>

            <div className="border border-slate-100 rounded-2xl overflow-hidden text-xs">
              <table className="w-full">
                <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase">
                  <tr>
                    <th className="py-2 px-3 text-left">Tariff Plan Description</th>
                    <th className="py-2 px-3 text-right">Qty / Reading</th>
                    <th className="py-2 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {selectedBillForReceipt.excessConsumptionKl > 0 ? (
                    <>
                      <tr>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-emerald-700">🟢 Tariff Plan: Base Slab</div>
                          <div className="text-[10px] text-slate-400">@ ₹{selectedBillForReceipt.baseRatePerKl || selectedBillForReceipt.ratePerKl}/kL (Base Slab)</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                          {selectedBillForReceipt.baseConsumptionKl} kL
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          ₹{selectedBillForReceipt.baseCharges?.toFixed(2) || (selectedBillForReceipt.baseConsumptionKl * selectedBillForReceipt.ratePerKl).toFixed(2)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-amber-700">🔴 Tariff Plan: Excess Slab</div>
                          <div className="text-[10px] text-slate-400">@ ₹{selectedBillForReceipt.excessRatePerKl}/kL (Excess Tariff)</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-600">
                          {selectedBillForReceipt.excessConsumptionKl} kL
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-700">
                          ₹{selectedBillForReceipt.excessCharges?.toFixed(2)}
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-emerald-700">🟢 Tariff Plan: Base Slab</div>
                        <div className="text-[10px] text-slate-400">@ ₹{selectedBillForReceipt.baseRatePerKl || selectedBillForReceipt.ratePerKl}/kL (Base Slab)</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {selectedBillForReceipt.totalConsumptionKl} kL
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold">
                        ₹{selectedBillForReceipt.waterCharges.toFixed(2)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold">Fixed Community Maintenance</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">1</td>
                    <td className="py-2.5 px-3 text-right font-bold">
                      ₹{selectedBillForReceipt.fixedCharges?.toFixed(2) || '0.00'}
                    </td>
                  </tr>
                  {selectedBillForReceipt.sharedAreaAllocation > 0 && (
                    <tr>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-indigo-700">🏢 Shared Area & Amenities Allocation</div>
                        <div className="text-[10px] text-slate-400">Equal division of common water usage</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-indigo-600">1 unit</td>
                      <td className="py-2.5 px-3 text-right font-bold text-indigo-700">
                        ₹{selectedBillForReceipt.sharedAreaAllocation.toFixed(2)}
                      </td>
                    </tr>
                  )}
                  {selectedBillForReceipt.adjustments !== 0 && selectedBillForReceipt.adjustments != null && (
                    <tr>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-700">⚖️ Past Balance / Adjustments</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">-</td>
                      <td className={`py-2.5 px-3 text-right font-bold ${selectedBillForReceipt.adjustments < 0 ? 'text-emerald-600' : 'text-slate-700'}`}>
                        ₹{selectedBillForReceipt.adjustments.toFixed(2)}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-slate-50 font-bold text-slate-900 text-sm">
                    <td colSpan="2" className="py-3 px-3">Total Payable</td>
                    <td className="py-3 px-3 text-right text-blue-600">
                      ₹{selectedBillForReceipt.totalAmount.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <span>🖨️</span>
                <span>Print Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadPdf(selectedBillForReceipt)}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-1.5"
                title="Download Official PDF Invoice"
              >
                <span>📥</span>
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedBillForReceipt(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showCycleModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">📅</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Open Billing Cycle</h3>
                  <p className="text-xs text-slate-500">
                    Create a new tracking & invoice period for {selectedApartment?.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCycleModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCycle} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Cycle Name / Label
                </label>
                <input
                  type="text"
                  required
                  value={cycleForm.name}
                  onChange={(e) => setCycleForm({ ...cycleForm, name: e.target.value })}
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  placeholder="e.g. October 2026 Cycle"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={cycleForm.startDate}
                    onChange={(e) => setCycleForm({ ...cycleForm, startDate: e.target.value })}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={cycleForm.endDate}
                    onChange={(e) => setCycleForm({ ...cycleForm, endDate: e.target.value })}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl text-[10px] text-amber-800">
                ⚠️ Opening a new cycle will allow generating new water bills, tracking consumption apportionments, and archiving previous periods.
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm"
                >
                  {loading ? 'Opening...' : 'Open Cycle'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCycleModal(false)}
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

export default Billing;
