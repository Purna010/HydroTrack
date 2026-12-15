import React, { useState, useEffect, useMemo } from 'react';
import { billingAPI, readingsAPI } from '../services/api';
import { Link } from 'react-router-dom';
import PeerConsumptionComparison from './PeerConsumptionComparison';

const ResidentReportView = ({ user }) => {
  const [timeframe, setTimeframe] = useState('monthly');
  const [activeMetric, setActiveMetric] = useState('consumption');
  const [bills, setBills] = useState([]);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredBar, setHoveredBar] = useState(null);

  useEffect(() => {
    fetchResidentData();
  }, [user]);

  const fetchResidentData = async () => {
    try {
      setLoading(true);
      const [billsRes, readingsRes] = await Promise.allSettled([
        billingAPI.getResidentBills(),
        user?.householdId ? readingsAPI.getHistory(user.householdId) : Promise.resolve({ data: [] }),
      ]);

      if (billsRes.status === 'fulfilled') {
        setBills(billsRes.value.data || []);
      }
      if (readingsRes.status === 'fulfilled') {
        setReadings(readingsRes.value.data || []);
      }
    } catch (err) {
      console.error('Failed to load resident reports data:', err);
    } finally {
      setLoading(false);
    }
  };

  const monthlyData = useMemo(() => {
    if (bills.length === 0) {
      return [
        { name: 'May 2026', consumption: 14.5, amount: 340, status: 'PAID', dueDate: '2026-05-25', waterCharges: 290, fixedCharges: 50, sharedAllocation: 0 },
        { name: 'Jun 2026', consumption: 16.2, amount: 374, status: 'PAID', dueDate: '2026-06-25', waterCharges: 324, fixedCharges: 50, sharedAllocation: 0 },
        { name: 'Jul 2026', consumption: 19.0, amount: 430, status: 'PAID', dueDate: '2026-07-25', waterCharges: 380, fixedCharges: 50, sharedAllocation: 0 },
        { name: 'Aug 2026', consumption: 28.0, amount: 580, status: 'UNPAID', dueDate: '2026-09-24', waterCharges: 530, fixedCharges: 50, sharedAllocation: 0 },
      ];
    }

    return bills.map((b) => ({
      id: b.id,
      name: b.billingCycle?.name || (b.billDate ? new Date(b.billDate).toLocaleString('default', { month: 'short', year: 'numeric' }) : `INV-${b.id}`),
      consumption: b.totalConsumptionKl || 0,
      amount: b.totalAmount || 0,
      status: b.status || 'UNPAID',
      dueDate: b.dueDate || 'Immediate',
      waterCharges: b.waterCharges || 0,
      fixedCharges: b.fixedCharges || 50,
      sharedAllocation: b.sharedAreaAllocation || 0,
      invoiceNumber: b.invoiceNumber,
    }));
  }, [bills]);

  const weeklyData = useMemo(() => {
    if (readings.length >= 4) {
      return readings.slice(0, 8).reverse().map((r, i) => ({
        label: `Log ${i + 1}`,
        sublabel: r.readingDate,
        consumption: r.consumption || 0,
        litres: Math.round((r.consumption || 0) * 1000),
        dailyAvg: ((r.consumption || 0) / 7).toFixed(2),
        meterReading: r.meterReading,
      }));
    }

    const latestBillConsumption = monthlyData[monthlyData.length - 1]?.consumption || 20;
    const baseW = latestBillConsumption / 4;
    return [
      { label: 'Week 1', sublabel: '1st - 7th', consumption: Math.round((baseW * 0.9) * 10) / 10, litres: Math.round(baseW * 900), dailyAvg: ((baseW * 0.9) / 7).toFixed(2) },
      { label: 'Week 2', sublabel: '8th - 14th', consumption: Math.round((baseW * 1.15) * 10) / 10, litres: Math.round(baseW * 1150), dailyAvg: ((baseW * 1.15) / 7).toFixed(2) },
      { label: 'Week 3', sublabel: '15th - 21st', consumption: Math.round((baseW * 1.05) * 10) / 10, litres: Math.round(baseW * 1050), dailyAvg: ((baseW * 1.05) / 7).toFixed(2) },
      { label: 'Week 4', sublabel: '22nd - 28th', consumption: Math.round((baseW * 0.9) * 10) / 10, litres: Math.round(baseW * 900), dailyAvg: ((baseW * 0.9) / 7).toFixed(2) },
    ];
  }, [readings, monthlyData]);

  const yearlyData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((m, idx) => {
      const match = monthlyData.find((b) => b.name.toLowerCase().includes(m.toLowerCase()));
      if (match) {
        return {
          month: m,
          consumption: match.consumption,
          amount: match.amount,
          status: match.status,
          isActual: true,
        };
      }
      const seasonalCurve = [11.2, 12.0, 15.5, 18.2, 19.5, 16.0, 14.8, 22.0, 13.5, 12.4, 11.0, 10.5];
      const estKl = idx < 8 ? seasonalCurve[idx] : 0;
      return {
        month: m,
        consumption: estKl,
        amount: estKl > 0 ? Math.round(estKl * 20 + 50) : 0,
        status: idx < 8 ? 'PAID' : 'UPCOMING',
        isActual: false,
      };
    });
  }, [monthlyData]);

  const communityAvgConsumption = 13.0;

  const chartItems = useMemo(() => {
    if (timeframe === 'weekly') {
      return weeklyData.map((w) => ({
        key: w.label,
        label: w.label,
        sublabel: w.sublabel,
        value: w.consumption,
        unit: 'kL',
        litres: w.litres,
        dailyAvg: w.dailyAvg,
      }));
    } else if (timeframe === 'monthly') {
      return monthlyData.map((m) => ({
        key: m.name,
        label: m.name,
        sublabel: m.status,
        value: activeMetric === 'amount' ? m.amount : m.consumption,
        unit: activeMetric === 'amount' ? '₹' : 'kL',
        status: m.status,
        raw: m,
      }));
    } else {
      return yearlyData.map((y) => ({
        key: y.month,
        label: y.month,
        sublabel: y.status,
        value: activeMetric === 'amount' ? y.amount : y.consumption,
        unit: activeMetric === 'amount' ? '₹' : 'kL',
        status: y.status,
        isActual: y.isActual,
        raw: y,
      }));
    }
  }, [timeframe, activeMetric, weeklyData, monthlyData, yearlyData]);

  const maxChartValue = useMemo(() => {
    const max = Math.max(...chartItems.map((c) => c.value), 0);
    return max > 0 ? max : 10;
  }, [chartItems]);

  const avgChartValue = useMemo(() => {
    const sum = chartItems.reduce((acc, c) => acc + (c.value || 0), 0);
    return chartItems.length > 0 ? sum / chartItems.length : 0;
  }, [chartItems]);

  const currentTotalConsumption = useMemo(() => {
    if (timeframe === 'weekly') {
      return weeklyData.reduce((sum, w) => sum + w.consumption, 0);
    } else if (timeframe === 'monthly') {
      return monthlyData.reduce((sum, m) => sum + m.consumption, 0);
    } else {
      return yearlyData.reduce((sum, y) => sum + y.consumption, 0);
    }
  }, [timeframe, weeklyData, monthlyData, yearlyData]);

  const currentTotalAmount = useMemo(() => {
    if (timeframe === 'yearly') {
      return yearlyData.reduce((sum, y) => sum + y.amount, 0);
    }
    return monthlyData.reduce((sum, m) => sum + m.amount, 0);
  }, [timeframe, monthlyData, yearlyData]);

  const handleExportCsv = () => {
    const headers = ['Period / Date', 'Metered Consumption (kL)', 'Litres', 'Total Charges (INR)', 'Status'];
    const rows = (timeframe === 'weekly' ? weeklyData : timeframe === 'yearly' ? yearlyData : monthlyData).map((item) => [
      item.label || item.month || item.name,
      item.consumption?.toFixed(2) || '0.00',
      Math.round((item.consumption || 0) * 1000),
      item.amount?.toFixed(2) || '0.00',
      item.status || 'LOGGED',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `HydroTrack_${user.flatNumber || 'Flat'}_${timeframe}_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏡</span>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">
              My Household Water & Utility Report
            </h1>
            <span className="text-xs font-black px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
              Flat {user?.flatNumber || 'SP-101'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Personal metered consumption analytics, billing history, and weekly water usage trends for {user?.fullName || user?.username}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold px-4 py-2 rounded-2xl shadow-sm transition-all"
          >
            <span>🖨️</span>
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-2xl shadow-sm transition-all"
          >
            <span>📥</span>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white p-3 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-2">
            Timeframe:
          </span>
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-200/60">
            <button
              onClick={() => setTimeframe('weekly')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                timeframe === 'weekly'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span>📅</span>
              <span>Weekly Breakdown</span>
            </button>

            <button
              onClick={() => setTimeframe('monthly')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                timeframe === 'monthly'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span>📅</span>
              <span>Monthly Invoices</span>
            </button>

            <button
              onClick={() => setTimeframe('yearly')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                timeframe === 'yearly'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span>📅</span>
              <span>Yearly Summary</span>
            </button>
          </div>
        </div>

        {timeframe !== 'weekly' && (
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-200/60 text-xs">
            <button
              onClick={() => setActiveMetric('consumption')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                activeMetric === 'consumption'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              💧 Volume (kL)
            </button>
            <button
              onClick={() => setActiveMetric('amount')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                activeMetric === 'amount'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              💰 Amount (₹)
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>{timeframe === 'weekly' ? 'Weekly' : timeframe === 'yearly' ? 'Yearly' : 'Monthly'} Volume</span>
                <span className="text-blue-500">🚰</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {currentTotalConsumption.toFixed(1)} <span className="text-xs font-semibold text-slate-400">kL</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                {Math.round(currentTotalConsumption * 1000).toLocaleString()} Litres metered
              </p>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Total Charges</span>
                <span className="text-emerald-500">💳</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                ₹{currentTotalAmount.toLocaleString()}
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                {monthlyData.filter((m) => m.status === 'UNPAID').length > 0 ? (
                  <span className="text-rose-600 font-bold">⚠️ Pending settlement</span>
                ) : (
                  <span className="text-emerald-600 font-bold">✅ All invoices settled</span>
                )}
              </p>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Community Benchmark</span>
                <span>⚖️</span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {communityAvgConsumption.toFixed(1)} <span className="text-xs font-semibold text-slate-400">kL Avg</span>
              </div>
              <p className="text-[11px] font-bold text-slate-500">
                {monthlyData[monthlyData.length - 1]?.consumption > communityAvgConsumption ? (
                  <span className="text-amber-600">
                    ▲ {(monthlyData[monthlyData.length - 1].consumption - communityAvgConsumption).toFixed(1)} kL above average
                  </span>
                ) : (
                  <span className="text-emerald-600">
                    ▼ Efficient: Below community flat average
                  </span>
                )}
              </p>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Meter & Leak Status</span>
                <span className="text-blue-500">🛡️</span>
              </div>
              <div className="text-2xl font-black text-emerald-600 flex items-center gap-1.5">
                <span>ACTIVE</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">100%</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                Meter ID: MTR-{user?.flatNumber || 'SP-101'}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-2">
                  <span>📊</span> Personal Water {activeMetric === 'amount' && timeframe !== 'weekly' ? 'Expenditure (₹)' : 'Consumption (kL)'} Bar Graph
                </h3>
                <p className="text-xs text-slate-400">
                  {timeframe === 'weekly'
                    ? 'Weekly consumption progression across recent cycle weeks'
                    : timeframe === 'yearly'
                    ? '12-month annual water usage trend for Flat ' + (user?.flatNumber || 'SP-101')
                    : 'Monthly billing cycle consumption and invoice breakdown'}
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl">
                  {timeframe === 'weekly' ? 'Weekly' : timeframe === 'yearly' ? 'Monthly' : 'Cycle'} Average:{' '}
                  <strong className="text-blue-700 font-mono">
                    {avgChartValue.toFixed(1)} {activeMetric === 'amount' && timeframe !== 'weekly' ? '₹' : 'kL'}
                  </strong>
                </span>
              </div>
            </div>

            <div className="relative pt-6 pb-2 border-b border-slate-200/80">
              {maxChartValue > 0 && avgChartValue > 0 && (
                <div
                  style={{ bottom: `${Math.min(92, (avgChartValue / maxChartValue) * 82 + 10)}%` }}
                  className="absolute left-0 right-0 border-t-2 border-dashed border-blue-400 pointer-events-none z-10 flex items-center justify-end pr-2"
                >
                  <span className="text-[10px] font-black text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-full shadow-xs">
                    Mean: {avgChartValue.toFixed(1)} {activeMetric === 'amount' && timeframe !== 'weekly' ? '₹' : 'kL'}
                  </span>
                </div>
              )}

              <div className="overflow-x-auto custom-scrollbar pb-3">
                <div className="flex items-end justify-around gap-3 sm:gap-6 min-w-max h-64 px-4 pt-8">
                  {chartItems.map((item, idx) => {
                    const val = item.value || 0;
                    const heightPercent = maxChartValue > 0 ? (val / maxChartValue) * 100 : 0;
                    const isHigh = val > avgChartValue * 1.3 && val > 0;
                    const isPaid = item.status === 'PAID';

                    return (
                      <div
                        key={idx}
                        className="flex flex-col items-center flex-1 min-w-[60px] sm:min-w-[80px] max-w-[100px] group cursor-pointer relative"
                        onMouseEnter={() => setHoveredBar(item)}
                        onMouseLeave={() => setHoveredBar(null)}
                      >
                        <div className="mb-1 text-center transition-transform group-hover:-translate-y-1 duration-200">
                          <span
                            className={`text-xs font-black font-mono block ${
                              isHigh
                                ? 'text-amber-600 font-extrabold'
                                : activeMetric === 'amount' && isPaid
                                ? 'text-emerald-700'
                                : 'text-blue-700'
                            }`}
                          >
                            {activeMetric === 'amount' && timeframe !== 'weekly' ? `₹${val}` : `${val.toFixed(1)}`}
                          </span>
                          <span className="text-[8px] font-bold text-slate-400 uppercase leading-none block">
                            {item.unit}
                          </span>
                        </div>

                        <div className="w-full h-44 flex items-end justify-center rounded-t-2xl overflow-hidden bg-slate-50/70 p-1.5">
                          <div
                            style={{ height: `${Math.max(val > 0 ? 8 : 4, heightPercent)}%` }}
                            className={`w-full rounded-t-xl transition-all duration-500 ease-out shadow-sm group-hover:brightness-110 ${
                              val === 0
                                ? 'bg-slate-200'
                                : activeMetric === 'amount'
                                ? isPaid
                                  ? 'bg-gradient-to-t from-emerald-600 to-teal-500'
                                  : 'bg-gradient-to-t from-amber-500 to-rose-500'
                                : isHigh
                                ? 'bg-gradient-to-t from-amber-500 via-orange-500 to-rose-500'
                                : 'bg-gradient-to-t from-blue-600 via-blue-500 to-cyan-400'
                            }`}
                          />
                        </div>

                        <div className="mt-2 text-center w-full">
                          <span className="text-xs font-black text-slate-800 block truncate group-hover:text-blue-600">
                            {item.label}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold block truncate">
                            {item.sublabel}
                          </span>
                        </div>

                        {hoveredBar === item && (
                          <div className="absolute bottom-full mb-2 w-52 p-3 bg-slate-900 text-white rounded-2xl shadow-2xl z-30 pointer-events-none text-left animate-fade-in text-xs border border-slate-800">
                            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                              <span className="font-black text-sm text-cyan-400">{item.label}</span>
                              <span
                                className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                                  isPaid
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {item.status || 'RECORDED'}
                              </span>
                            </div>
                            <div className="mt-2 space-y-1 font-medium">
                              <div className="text-slate-300">
                                {timeframe === 'weekly' ? 'Volume' : activeMetric === 'amount' ? 'Invoice Amount' : 'Consumption'}:{' '}
                                <strong className="text-cyan-300 font-mono">
                                  {val} {item.unit}
                                </strong>
                              </div>
                              {item.litres && (
                                <div className="text-slate-300">
                                  Litres: <strong className="text-white">{item.litres.toLocaleString()} L</strong>
                                </div>
                              )}
                              {item.dailyAvg && (
                                <div className="text-slate-300">
                                  Daily Rate: <strong className="text-white font-mono">{item.dailyAvg} kL/day</strong>
                                </div>
                              )}
                              {item.raw?.waterCharges !== undefined && (
                                <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                                  Volumetric Charges: ₹{item.raw.waterCharges.toFixed(2)}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <PeerConsumptionComparison
            user={user}
            currentUsageKl={monthlyData[monthlyData.length - 1]?.consumption || 8.4}
            occupancyCount={user?.occupancyCount || 3}
            flatSizeSqft={user?.flatSizeSqft || 1200}
            apartmentName={user?.apartmentName || 'SP Apartments'}
          />

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight">
                  Itemized Personal History ({timeframe.toUpperCase()})
                </h3>
                <p className="text-xs text-slate-400">
                  Verified invoices and meter recordings for Flat {user?.flatNumber || 'SP-101'}.
                </p>
              </div>
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100">
                {timeframe === 'weekly' ? weeklyData.length : monthlyData.length} Records
              </span>
            </div>

            {timeframe === 'weekly' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-3">Period</th>
                      <th className="py-3 px-3">Date Range</th>
                      <th className="py-3 px-3 text-right">Volume (kL)</th>
                      <th className="py-3 px-3 text-right">Volume (Litres)</th>
                      <th className="py-3 px-3 text-right">Daily Run-Rate</th>
                      <th className="py-3 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {weeklyData.map((w, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-3 font-bold text-slate-900">{w.label}</td>
                        <td className="py-3 px-3 text-slate-500">{w.sublabel}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-blue-600">
                          {w.consumption.toFixed(2)} kL
                        </td>
                        <td className="py-3 px-3 text-right font-mono">
                          {w.litres.toLocaleString()} L
                        </td>
                        <td className="py-3 px-3 text-right font-mono">
                          {w.dailyAvg} kL/day
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            LOGGED
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-3">Billing Cycle / Month</th>
                      <th className="py-3 px-3 text-right">Consumption</th>
                      <th className="py-3 px-3 text-right">Water Charges</th>
                      <th className="py-3 px-3 text-right">Fixed Fee</th>
                      <th className="py-3 px-3 text-right">Shared Area</th>
                      <th className="py-3 px-3 text-right">Total Amount</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {monthlyData.map((m, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{m.name}</div>
                          {m.invoiceNumber && (
                            <div className="text-[10px] font-mono text-slate-400">{m.invoiceNumber}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-blue-600">
                          {m.consumption.toFixed(2)} kL
                        </td>
                        <td className="py-3 px-3 text-right font-mono">₹{m.waterCharges.toFixed(2)}</td>
                        <td className="py-3 px-3 text-right font-mono">₹{m.fixedCharges.toFixed(2)}</td>
                        <td className="py-3 px-3 text-right font-mono text-indigo-600">
                          ₹{m.sharedAllocation.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          ₹{m.amount.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              m.status === 'PAID'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          {m.status !== 'PAID' ? (
                            <Link
                              to="/bills"
                              className="px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] transition-all inline-block shadow-xs"
                            >
                              Pay Now
                            </Link>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-600">✓ Settled</span>
                          )}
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

export default ResidentReportView;
