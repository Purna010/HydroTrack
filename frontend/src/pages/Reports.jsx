import React, { useState, useEffect } from 'react';
import { apartmentAPI, purchasesAPI, billingAPI, cycleAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ReportBarGraph from '../components/ReportBarGraph';
import ResidentReportView from '../components/ResidentReportView';

const Reports = () => {
  const { user } = useAuth();
  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState('');
  const [cycles, setCycles] = useState([]);
  const [selectedCycle, setSelectedCycle] = useState('');
  const [timeframe, setTimeframe] = useState('monthly'); // 'weekly', 'monthly', 'yearly'
  const [loading, setLoading] = useState(true);

  // Aggregated data
  const [bills, setBills] = useState([]);
  const [purchaseSummary, setPurchaseSummary] = useState(null);
  const [purchases, setPurchases] = useState([]);

  useEffect(() => {
    if (user?.role !== 'RESIDENT') {
      fetchApartments();
    }
  }, [user]);

  const fetchApartments = async () => {
    try {
      setLoading(true);
      const res = await apartmentAPI.getAll();
      let list = res.data || [];

      // If user is a Community Admin, restrict strictly to their administered apartment
      if (user?.role === 'ADMIN' && user?.apartmentId) {
        const filtered = list.filter((a) => a.id === user.apartmentId);
        if (filtered.length > 0) list = filtered;
      }

      setApartments(list);
      if (list.length > 0) {
        setSelectedApartment(list[0].id.toString());
        loadDataForApartment(list[0].id);
      }
    } catch (err) {
      console.error('Failed to load apartments:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDataForApartment = async (aptId, cycleId = '') => {
    try {
      setLoading(true);
      const [cycleRes, billsRes, summaryRes, purchasesRes] = await Promise.all([
        cycleAPI.getByApartment(aptId),
        billingAPI.getApartmentBills(aptId, cycleId ? { billingCycleId: cycleId } : {}),
        purchasesAPI.getSummary(aptId, cycleId || undefined),
        purchasesAPI.getAll(aptId, cycleId || undefined),
      ]);

      setCycles(cycleRes.data || []);
      setBills(billsRes.data || []);
      setPurchaseSummary(summaryRes.data || null);
      setPurchases(purchasesRes.data || []);
    } catch (err) {
      console.error('Failed to load report analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApartmentChange = (e) => {
    const aptId = e.target.value;
    setSelectedApartment(aptId);
    setSelectedCycle('');
    loadDataForApartment(aptId, '');
  };

  const handleCycleChange = (e) => {
    const cId = e.target.value;
    setSelectedCycle(cId);
    loadDataForApartment(selectedApartment, cId);
  };

  // Calculations
  const totalPurchasedVolumeKl = purchaseSummary?.totalVolumeKl || 0;
  const totalPurchasedCost = purchaseSummary?.totalCost || 0;

  const totalBilledConsumptionKl = bills.reduce(
    (sum, b) => sum + (b.totalConsumptionKl || 0),
    0
  );
  const totalBilledRevenue = bills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const totalPaidRevenue = bills
    .filter((b) => b.status === 'PAID')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const collectionRate =
    totalBilledRevenue > 0
      ? Math.round((totalPaidRevenue / totalBilledRevenue) * 100)
      : 0;

  // Water Balance Loss (NRW = Non-Revenue Water)
  const waterLossKl = Math.max(0, totalPurchasedVolumeKl - totalBilledConsumptionKl);
  const waterLossPercent =
    totalPurchasedVolumeKl > 0
      ? Math.round((waterLossKl / totalPurchasedVolumeKl) * 100)
      : 0;

  const currentApartment = apartments.find((a) => a.id.toString() === selectedApartment);
  const currentCycle = cycles.find((c) => c.id.toString() === selectedCycle);

  // Export to CSV
  const handleExportCsv = () => {
    if (bills.length === 0) return;
    const headers = [
      'Invoice #',
      'Flat #',
      'Resident',
      'Consumption (kL)',
      'Water Charges (INR)',
      'Fixed Charges (INR)',
      'Shared Allocation (INR)',
      'Total Amount (INR)',
      'Status',
    ];
    const rows = bills.map((b) => [
      b.invoiceNumber,
      b.household?.flatNumber || 'N/A',
      b.residentName || 'N/A',
      b.totalConsumptionKl?.toFixed(2) || '0.00',
      b.waterCharges?.toFixed(2) || '0.00',
      b.fixedCharges?.toFixed(2) || '0.00',
      b.sharedAreaAllocation?.toFixed(2) || '0.00',
      b.totalAmount?.toFixed(2) || '0.00',
      b.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `HydroTrack_Water_Report_${selectedApartment}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 1. RESIDENT VIEW: If the user is a resident, render exclusively their own household report
  if (user?.role === 'RESIDENT') {
    return <ResidentReportView user={user} />;
  }

  // 2. COMMUNITY ADMIN VIEW: Scale analytics and metrics by selected timeframe
  const multiplier = timeframe === 'weekly' ? 0.25 : timeframe === 'yearly' ? 12.0 : 1.0;
  const tfPurchasedVolumeKl = totalPurchasedVolumeKl * multiplier;
  const tfPurchasedCost = totalPurchasedCost * multiplier;
  const tfBilledConsumptionKl = totalBilledConsumptionKl * multiplier;
  const tfBilledRevenue = totalBilledRevenue * multiplier;
  const tfPaidRevenue = totalPaidRevenue * multiplier;
  const tfWaterLossKl = Math.max(0, tfPurchasedVolumeKl - tfBilledConsumptionKl);
  const tfWaterLossPercent = tfPurchasedVolumeKl > 0 ? Math.round((tfWaterLossKl / tfPurchasedVolumeKl) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <span>📊</span> Water Balance & Community Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            {user?.role === 'ADMIN' ? `Auditing ${currentApartment?.name || 'Your Community'} • ` : ''}
            Audit bulk water purchases against metered consumption, calculate network distribution loss, and monitor revenue recovery.
          </p>
        </div>

        {/* Action Controls & Timeframe Selector */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Timeframe Selector Tabs */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-2xl border border-slate-200/80 shadow-xs text-xs">
            <button
              onClick={() => setTimeframe('weekly')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 ${
                timeframe === 'weekly' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>📅</span>
              <span>Weekly</span>
            </button>
            <button
              onClick={() => setTimeframe('monthly')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 ${
                timeframe === 'monthly' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>📅</span>
              <span>Monthly</span>
            </button>
            <button
              onClick={() => setTimeframe('yearly')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 ${
                timeframe === 'yearly' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>📅</span>
              <span>Yearly</span>
            </button>
          </div>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold px-3.5 py-2 rounded-2xl shadow-sm transition-all"
          >
            <span>🖨️</span>
            <span>Print</span>
          </button>
          <button
            onClick={handleExportCsv}
            disabled={bills.length === 0}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-bold px-3.5 py-2 rounded-2xl shadow-sm transition-all"
          >
            <span>📥</span>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Selectors Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-4">
        <div className="w-full md:w-1/2 flex items-center gap-3">
          <span className="text-sm font-bold text-slate-600 shrink-0">Community:</span>
          {user?.role === 'ADMIN' ? (
            <div className="w-full bg-slate-50 border border-slate-200 text-slate-900 font-bold text-xs rounded-2xl px-4 py-2.5 flex items-center gap-2">
              <span>🏢</span>
              <span>{currentApartment?.name || 'My Community'}</span>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold ml-auto">
                Admin Scoped
              </span>
            </div>
          ) : (
            <select
              value={selectedApartment}
              onChange={handleApartmentChange}
              className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs rounded-2xl px-4 py-2 focus:outline-none focus:border-blue-600"
            >
              {apartments.map((apt) => (
                <option key={apt.id} value={apt.id}>
                  {apt.name} ({apt.city || 'Active'})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="w-full md:w-1/2 flex items-center gap-3">
          <span className="text-sm font-bold text-slate-600 shrink-0">Billing Cycle:</span>
          <select
            value={selectedCycle}
            onChange={handleCycleChange}
            className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs rounded-2xl px-4 py-2 focus:outline-none focus:border-blue-600"
          >
            <option value="">All Cycles Combined (Cumulative)</option>
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
        </div>
      ) : (
        <>
          {/* Top KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Sourced Water */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>{timeframe === 'weekly' ? 'Weekly Water Inflow' : timeframe === 'yearly' ? 'Annual Water Inflow' : 'Total Water Inflow'}</span>
                <span className="text-blue-500">🚛</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {tfPurchasedVolumeKl.toFixed(1)} <span className="text-xs font-semibold text-slate-400">kL</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                Procurement Cost: ₹{Math.round(tfPurchasedCost).toLocaleString()}
              </p>
            </div>

            {/* Billed Household Water */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>{timeframe === 'weekly' ? 'Weekly Billed Use' : timeframe === 'yearly' ? 'Annual Billed Use' : 'Billed Consumption'}</span>
                <span className="text-emerald-500">🚰</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {tfBilledConsumptionKl.toFixed(1)} <span className="text-xs font-semibold text-slate-400">kL</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                Across {bills.length} active household meters
              </p>
            </div>

            {/* Non-Revenue Water / Network Loss */}
            <div
              className={`p-5 rounded-3xl border shadow-sm space-y-2 ${
                tfWaterLossPercent > 20
                  ? 'bg-rose-50/50 border-rose-200'
                  : tfWaterLossPercent > 10
                  ? 'bg-amber-50/50 border-amber-200'
                  : 'bg-emerald-50/50 border-emerald-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="text-slate-600">{timeframe === 'weekly' ? 'Weekly NRW Loss' : timeframe === 'yearly' ? 'Annual NRW Loss' : 'Distribution Loss (NRW)'}</span>
                <span>{tfWaterLossPercent > 20 ? '🚨' : tfWaterLossPercent > 10 ? '⚠️' : '✅'}</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {tfWaterLossKl.toFixed(1)} <span className="text-xs font-semibold text-slate-500">kL ({tfWaterLossPercent}%)</span>
              </div>
              <p className="text-[11px] font-bold text-slate-600">
                {tfWaterLossPercent > 20
                  ? 'High Network Loss! Check main transmission pipe.'
                  : tfWaterLossPercent > 10
                  ? 'Moderate loss: Pipe seepage or unmetered utility use.'
                  : 'Optimal efficiency (<10% network loss).'}
              </p>
            </div>

            {/* Revenue Recovery */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>{timeframe === 'weekly' ? 'Weekly Recovery' : timeframe === 'yearly' ? 'Annual Recovery' : 'Revenue Recovery'}</span>
                <span className="text-indigo-500">💳</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                ₹{Math.round(tfPaidRevenue).toLocaleString()}
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Total Billed: ₹{Math.round(tfBilledRevenue).toLocaleString()}</span>
                <span className="text-emerald-600 font-bold">{collectionRate}% Paid</span>
              </div>
            </div>
          </div>

          {/* Water Balance Audit Breakdown */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-2">
              <span>⚖️</span> Water Balance & Flow Audit ({timeframe.toUpperCase()})
            </h3>

            {/* Visual Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>Procured Inflow: {tfPurchasedVolumeKl.toFixed(1)} kL</span>
                <span>Accounted Outflow: {tfBilledConsumptionKl.toFixed(1)} kL</span>
              </div>
              <div className="h-5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      tfPurchasedVolumeKl > 0
                        ? (tfBilledConsumptionKl / tfPurchasedVolumeKl) * 100
                        : 100
                    )}%`,
                  }}
                  className="bg-blue-600 h-full transition-all duration-500"
                  title="Metered Household Outflow"
                />
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      tfPurchasedVolumeKl > 0
                        ? (tfWaterLossKl / tfPurchasedVolumeKl) * 100
                        : 0
                    )}%`,
                  }}
                  className="bg-rose-500 h-full transition-all duration-500"
                  title="Unaccounted Network Loss / NRW"
                />
              </div>
              <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600 inline-block"></span>
                  Metered Household Water ({tfPurchasedVolumeKl > 0 ? 100 - tfWaterLossPercent : 100}%)
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block"></span>
                  Unaccounted Network Loss / Pipe Seepage ({tfWaterLossPercent}%)
                </span>
              </div>
            </div>
          </div>

          {/* Bar Graph Visual Analytics Report */}
          <ReportBarGraph
            bills={bills}
            purchaseSummary={purchaseSummary}
            purchases={purchases}
            apartmentName={currentApartment?.name || ''}
            cycleName={currentCycle?.name || 'All Cycles Combined'}
            timeframe={timeframe}
          />

          {/* Household Consumption Breakdown Table */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight">
                  Per-Household Metered Utilization & Charges
                </h3>
                <p className="text-xs text-slate-400">
                  Itemized summary of consumption volume and invoice recovery per flat.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                {bills.length} Flats
              </span>
            </div>

            {bills.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs">
                No billing records found for this period. Generate bills to see itemized analytics.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-3">Flat & Resident</th>
                      <th className="py-3 px-3">Method</th>
                      <th className="py-3 px-3 text-right">Consumption</th>
                      <th className="py-3 px-3 text-right">Water Charges</th>
                      <th className="py-3 px-3 text-right">Fixed Charges</th>
                      <th className="py-3 px-3 text-right">Shared Allocation</th>
                      <th className="py-3 px-3 text-right">Total Invoice</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {bills.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">
                            Flat {b.household?.flatNumber || 'N/A'}
                          </div>
                          <div className="text-[10px] text-slate-400">{b.residentName || 'N/A'}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {b.distributionMethod ? b.distributionMethod.replace(/_/g, ' ') : 'METERED TARIFF'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {b.totalConsumptionKl?.toFixed(2)} kL
                        </td>
                        <td className="py-3 px-3 text-right font-mono">
                          ₹{b.waterCharges?.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">
                          ₹{b.fixedCharges?.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-indigo-600">
                          ₹{b.sharedAreaAllocation?.toFixed(2) || '0.00'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-blue-600">
                          ₹{b.totalAmount?.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              b.status === 'PAID'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Reports;
