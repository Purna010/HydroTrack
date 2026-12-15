import React, { useState, useMemo } from 'react';

const ReportBarGraph = ({
  bills = [],
  purchaseSummary = null,
  purchases = [],
  apartmentName = '',
  cycleName = '',
  timeframe = 'monthly', // 'weekly', 'monthly', 'yearly'
}) => {
  const [metric, setMetric] = useState('consumption'); // 'consumption', 'amount', 'balance', 'sources'
  const [sortBy, setSortBy] = useState('flat'); // 'flat', 'high-low', 'low-high'
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'active-only', 'unpaid-only'
  const [layoutMode, setLayoutMode] = useState('column'); // 'column' (vertical) or 'bar' (horizontal)
  const [hoveredItem, setHoveredItem] = useState(null);

  const multiplier = timeframe === 'weekly' ? 0.25 : timeframe === 'yearly' ? 12.0 : 1.0;
  const unitLabel = timeframe === 'weekly' ? 'kL/wk' : timeframe === 'yearly' ? 'kL/yr' : 'kL';
  const amountUnit = timeframe === 'weekly' ? '₹/wk' : timeframe === 'yearly' ? '₹/yr' : '₹';

  // 1. Process Household Bills Data
  const processedBills = useMemo(() => {
    let list = [...bills];

    // Filter
    if (filterMode === 'active-only') {
      list = list.filter((b) => (b.totalConsumptionKl || 0) > 0);
    } else if (filterMode === 'unpaid-only') {
      list = list.filter((b) => b.status !== 'PAID');
    }

    // Sort
    if (sortBy === 'high-low') {
      list.sort((a, b) => {
        const valA = (metric === 'amount' ? a.totalAmount || 0 : a.totalConsumptionKl || 0) * multiplier;
        const valB = (metric === 'amount' ? b.totalAmount || 0 : b.totalConsumptionKl || 0) * multiplier;
        return valB - valA;
      });
    } else if (sortBy === 'low-high') {
      list.sort((a, b) => {
        const valA = (metric === 'amount' ? a.totalAmount || 0 : a.totalConsumptionKl || 0) * multiplier;
        const valB = (metric === 'amount' ? b.totalAmount || 0 : b.totalConsumptionKl || 0) * multiplier;
        return valA - valB;
      });
    } else {
      // Natural flat sorting e.g. SP-101, SP-102
      list.sort((a, b) => {
        const flatA = a.household?.flatNumber || '';
        const flatB = b.household?.flatNumber || '';
        return flatA.localeCompare(flatB, undefined, { numeric: true, sensitivity: 'base' });
      });
    }

    return list;
  }, [bills, sortBy, filterMode, metric, multiplier]);

  // Key stats
  const totalConsumption = useMemo(
    () => bills.reduce((sum, b) => sum + (b.totalConsumptionKl || 0) * multiplier, 0),
    [bills, multiplier]
  );
  const totalAmount = useMemo(
    () => bills.reduce((sum, b) => sum + (b.totalAmount || 0) * multiplier, 0),
    [bills, multiplier]
  );
  const avgConsumption = bills.length > 0 ? totalConsumption / bills.length : 0;
  const avgAmount = bills.length > 0 ? totalAmount / bills.length : 0;

  const maxConsumption = useMemo(() => {
    const max = Math.max(...bills.map((b) => (b.totalConsumptionKl || 0) * multiplier), 0);
    return max > 0 ? max : 10;
  }, [bills, multiplier]);

  const maxAmount = useMemo(() => {
    const max = Math.max(...bills.map((b) => (b.totalAmount || 0) * multiplier), 0);
    return max > 0 ? max : 1000;
  }, [bills, multiplier]);

  // Top and bottom consumers
  const sortedByUsage = useMemo(() => {
    return [...bills].sort((a, b) => (b.totalConsumptionKl || 0) - (a.totalConsumptionKl || 0));
  }, [bills]);
  const highestConsumer = sortedByUsage.length > 0 ? sortedByUsage[0] : null;
  const lowestConsumer =
    sortedByUsage.length > 0 ? sortedByUsage[sortedByUsage.length - 1] : null;

  // 2. Process Macro Water Balance (Inflow vs Billed Outflow vs Loss)
  const balanceData = useMemo(() => {
    const inflow = purchaseSummary?.totalVolumeKl || 0;
    const outflow = totalConsumption;
    const loss = Math.max(0, inflow - outflow);
    const lossPct = inflow > 0 ? Math.round((loss / inflow) * 100) : 0;
    const outflowPct = inflow > 0 ? Math.round((outflow / inflow) * 100) : 100;
    const maxVal = Math.max(inflow, outflow, loss, 10);

    return [
      {
        key: 'inflow',
        label: 'Total Sourced Inflow',
        sublabel: 'Procured Water',
        value: inflow,
        unit: 'kL',
        pct: 100,
        gradient: 'from-blue-500 to-cyan-500',
        bg: 'bg-blue-500',
        icon: '🚛',
        description: 'Bulk municipal pipeline & tanker delivery',
      },
      {
        key: 'outflow',
        label: 'Metered Outflow',
        sublabel: 'Billed Household Use',
        value: outflow,
        unit: 'kL',
        pct: outflowPct,
        gradient: 'from-emerald-500 to-teal-500',
        bg: 'bg-emerald-500',
        icon: '🚰',
        description: 'Sum of metered consumption recorded across all flats',
      },
      {
        key: 'loss',
        label: 'Distribution Loss (NRW)',
        sublabel: 'Unaccounted / Pipe Loss',
        value: loss,
        unit: 'kL',
        pct: lossPct,
        gradient: lossPct > 20 ? 'from-rose-500 to-red-600' : 'from-amber-500 to-orange-500',
        bg: lossPct > 20 ? 'bg-rose-500' : 'bg-amber-500',
        icon: lossPct > 20 ? '🚨' : '⚠️',
        description: 'Water lost through distribution mains, unmetered taps, or leaks',
      },
    ];
  }, [purchaseSummary, totalConsumption]);

  // 3. Process Bulk Purchases by Vendor/Source
  const sourceData = useMemo(() => {
    const map = {};
    purchases.forEach((p) => {
      const sourceKey = p.sourceType ? p.sourceType.replace(/_/g, ' ') : (p.vendorName || 'Other');
      if (!map[sourceKey]) {
        map[sourceKey] = {
          name: sourceKey,
          vendor: p.vendorName || sourceKey,
          volumeKl: 0,
          cost: 0,
          count: 0,
        };
      }
      map[sourceKey].volumeKl += p.volumeKl || 0;
      map[sourceKey].cost += p.totalCost || 0;
      map[sourceKey].count += 1;
    });

    const list = Object.values(map);
    list.sort((a, b) => b.volumeKl - a.volumeKl);
    return list;
  }, [purchases]);

  const maxSourceVolume = useMemo(() => {
    return Math.max(...sourceData.map((s) => s.volumeKl), 10);
  }, [sourceData]);

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
      {/* Top Header & Metric Selector Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">📊</span>
            <h3 className="text-base font-black text-slate-800 tracking-tight">
              Visual Bar Graph Analytics Report
            </h3>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
              Interactive
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Comparative bar charts representing metered consumption, bill charges, and balance reconciliation.
          </p>
        </div>

        {/* Metric Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-1.5 rounded-2xl border border-slate-200/60">
          <button
            onClick={() => setMetric('consumption')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              metric === 'consumption'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <span>💧</span>
            <span>Consumption (kL)</span>
          </button>

          <button
            onClick={() => setMetric('amount')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              metric === 'amount'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <span>💰</span>
            <span>Invoice Amount (₹)</span>
          </button>

          <button
            onClick={() => setMetric('balance')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              metric === 'balance'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <span>⚖️</span>
            <span>Water Balance</span>
          </button>

          {sourceData.length > 0 && (
            <button
              onClick={() => setMetric('sources')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                metric === 'sources'
                  ? 'bg-white text-amber-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span>🚚</span>
              <span>Procurement ({sourceData.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub Controls: Sort, Filter & Orientation (For Flat-level Metrics) */}
      {(metric === 'consumption' || metric === 'amount') && bills.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {/* Filter Toggle */}
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase px-2">Filter:</span>
              <button
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  filterMode === 'all' ? 'bg-white text-slate-800 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                All Flats ({bills.length})
              </button>
              <button
                onClick={() => setFilterMode('active-only')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  filterMode === 'active-only' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Usage &gt; 0 kL
              </button>
              <button
                onClick={() => setFilterMode('unpaid-only')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  filterMode === 'unpaid-only' ? 'bg-white text-amber-700 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Unpaid Only
              </button>
            </div>

            {/* Sort Toggle */}
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase px-2">Sort:</span>
              <button
                onClick={() => setSortBy('flat')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold ${
                  sortBy === 'flat' ? 'bg-white text-slate-800 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Flat Number
              </button>
              <button
                onClick={() => setSortBy('high-low')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold ${
                  sortBy === 'high-low' ? 'bg-white text-slate-800 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Highest First ↓
              </button>
              <button
                onClick={() => setSortBy('low-high')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold ${
                  sortBy === 'low-high' ? 'bg-white text-slate-800 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Lowest First ↑
              </button>
            </div>
          </div>

          {/* Orientation Switcher */}
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase px-2">View:</span>
            <button
              onClick={() => setLayoutMode('column')}
              title="Vertical Columns View"
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                layoutMode === 'column' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>📊</span>
              <span>Columns</span>
            </button>
            <button
              onClick={() => setLayoutMode('bar')}
              title="Horizontal Bars View"
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                layoutMode === 'bar' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>📑</span>
              <span>Horizontal</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. METRIC: HOUSEHOLD WATER CONSUMPTION (kL)                               */}
      {/* ========================================================================= */}
      {metric === 'consumption' && (
        <div className="space-y-4">
          {processedBills.length === 0 ? (
            <div className="py-14 text-center text-slate-400 text-xs">
              No bills found matching current filters.
            </div>
          ) : layoutMode === 'column' ? (
            /* VERTICAL COLUMN BAR CHART */
            <div className="space-y-2">
              {/* Legend & Benchmarks */}
              <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 px-1">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-md bg-gradient-to-t from-blue-600 to-indigo-500 inline-block"></span>
                    <span className="font-semibold text-slate-700">Normal Consumption</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-md bg-gradient-to-t from-amber-500 to-rose-600 inline-block"></span>
                    <span className="font-semibold text-slate-700">High / Outlier Usage (&gt; 1.5× Avg)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-md bg-slate-200 inline-block"></span>
                    <span className="font-semibold text-slate-500">Zero / Vacant</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl">
                    Community Mean: <strong className="text-blue-700">{avgConsumption.toFixed(1)} kL</strong>
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl">
                    Peak: <strong className="text-rose-600">{maxConsumption.toFixed(1)} kL</strong>
                  </span>
                </div>
              </div>

              {/* Chart Canvas Area */}
              <div className="relative pt-6 pb-2 border-b border-slate-200/80">
                {/* Horizontal Benchmark Reference Line (Average) */}
                {maxConsumption > 0 && avgConsumption > 0 && (
                  <div
                    style={{ bottom: `${Math.min(92, (avgConsumption / maxConsumption) * 82 + 10)}%` }}
                    className="absolute left-0 right-0 border-t-2 border-dashed border-indigo-400 pointer-events-none z-10 flex items-center justify-end pr-2"
                  >
                    <span className="text-[10px] font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full shadow-xs">
                      Avg: {avgConsumption.toFixed(1)} kL
                    </span>
                  </div>
                )}

                {/* Bars Container */}
                <div className="overflow-x-auto custom-scrollbar pb-3">
                  <div className="flex items-end gap-2.5 sm:gap-3 min-w-max h-64 px-2 pt-8">
                    {processedBills.map((b) => {
                      const val = b.totalConsumptionKl || 0;
                      const flatNum = b.household?.flatNumber || 'Flat';
                      const resName = b.residentName || 'Resident';
                      const heightPercent = maxConsumption > 0 ? (val / maxConsumption) * 100 : 0;
                      const isHigh = val > avgConsumption * 1.5 && val > 5;
                      const isZero = val === 0;

                      return (
                        <div
                          key={b.id}
                          className="flex flex-col items-center flex-1 min-w-[50px] sm:min-w-[62px] max-w-[76px] group cursor-pointer relative"
                          onMouseEnter={() => setHoveredItem(b)}
                          onMouseLeave={() => setHoveredItem(null)}
                        >
                          {/* Value Tag Above Bar */}
                          <div className="mb-1 text-center transition-transform group-hover:-translate-y-1 duration-200">
                            <span
                              className={`text-[10px] font-black font-mono block ${
                                isHigh
                                  ? 'text-rose-600 font-extrabold'
                                  : isZero
                                  ? 'text-slate-300'
                                  : 'text-blue-700'
                              }`}
                            >
                              {val > 0 ? `${val.toFixed(1)}` : '0'}
                            </span>
                            {val > 0 && (
                              <span className="text-[8px] font-bold text-slate-400 uppercase leading-none block">
                                kL
                              </span>
                            )}
                          </div>

                          {/* Bar Graphic */}
                          <div className="w-full h-44 flex items-end justify-center rounded-t-xl overflow-hidden bg-slate-50/70 p-1">
                            <div
                              style={{ height: `${Math.max(val > 0 ? 8 : 4, heightPercent)}%` }}
                              className={`w-full rounded-t-lg transition-all duration-500 ease-out shadow-sm group-hover:brightness-110 ${
                                isZero
                                  ? 'bg-slate-200'
                                  : isHigh
                                  ? 'bg-gradient-to-t from-amber-500 via-rose-500 to-rose-600'
                                  : 'bg-gradient-to-t from-blue-600 to-indigo-500'
                              }`}
                            />
                          </div>

                          {/* Flat Number Label Below Bar */}
                          <div className="mt-2 text-center w-full">
                            <span className="text-[11px] font-black text-slate-800 block truncate group-hover:text-blue-600">
                              {flatNum}
                            </span>
                            <span className="text-[9px] text-slate-400 font-medium block truncate max-w-[56px] mx-auto">
                              {resName.split(' ')[0]}
                            </span>
                          </div>

                          {/* Hover Tooltip Popup */}
                          {hoveredItem?.id === b.id && (
                            <div className="absolute bottom-full mb-2 w-52 p-3 bg-slate-900 text-white rounded-2xl shadow-2xl z-30 pointer-events-none text-left animate-fade-in text-xs border border-slate-800">
                              <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                                <span className="font-black text-sm text-cyan-400">Flat {flatNum}</span>
                                <span
                                  className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                                    b.status === 'PAID'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {b.status}
                                </span>
                              </div>
                              <div className="mt-2 space-y-1 font-medium">
                                <div className="text-slate-300">
                                  Resident: <strong className="text-white">{resName}</strong>
                                </div>
                                <div className="text-slate-300">
                                  Metered Volume:{' '}
                                  <strong className="text-cyan-300 font-mono">
                                    {val.toFixed(2)} kL ({Math.round(val * 1000).toLocaleString()} L)
                                  </strong>
                                </div>
                                <div className="text-slate-300">
                                  Billed Amount:{' '}
                                  <strong className="text-white font-mono">
                                    ₹{(b.totalAmount || 0).toLocaleString()}
                                  </strong>
                                </div>
                                <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                                  {totalConsumption > 0
                                    ? `${((val / totalConsumption) * 100).toFixed(1)}% of total community usage`
                                    : '0% share'}
                                </div>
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
          ) : (
            /* HORIZONTAL BAR CHART */
            <div className="space-y-2.5 max-h-96 overflow-y-auto custom-scrollbar pr-2">
              {processedBills.map((b) => {
                const val = b.totalConsumptionKl || 0;
                const flatNum = b.household?.flatNumber || 'Flat';
                const resName = b.residentName || 'Resident';
                const pct = maxConsumption > 0 ? (val / maxConsumption) * 100 : 0;
                const isHigh = val > avgConsumption * 1.5 && val > 5;

                return (
                  <div key={b.id} className="flex items-center gap-3 text-xs group">
                    <div className="w-24 shrink-0 text-left">
                      <span className="font-bold text-slate-900 block group-hover:text-blue-600">
                        Flat {flatNum}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate block">{resName}</span>
                    </div>

                    <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden p-0.5 relative flex items-center">
                      <div
                        style={{ width: `${Math.max(val > 0 ? 3 : 1, pct)}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          val === 0
                            ? 'bg-slate-300'
                            : isHigh
                            ? 'bg-gradient-to-r from-amber-500 to-rose-600'
                            : 'bg-gradient-to-r from-blue-500 to-indigo-600'
                        }`}
                      />
                    </div>

                    <div className="w-24 text-right font-mono font-bold text-slate-800 shrink-0">
                      {val.toFixed(2)} <span className="text-[10px] text-slate-400">kL</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. METRIC: HOUSEHOLD BILLED AMOUNT (₹)                                     */}
      {/* ========================================================================= */}
      {metric === 'amount' && (
        <div className="space-y-4">
          {processedBills.length === 0 ? (
            <div className="py-14 text-center text-slate-400 text-xs">
              No bills found matching current filters.
            </div>
          ) : layoutMode === 'column' ? (
            <div className="space-y-2">
              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 px-1">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-md bg-gradient-to-t from-emerald-600 to-teal-500 inline-block"></span>
                    <span className="font-semibold text-slate-700">Settled (PAID)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-md bg-gradient-to-t from-amber-500 to-rose-500 inline-block"></span>
                    <span className="font-semibold text-slate-700">Outstanding (UNPAID)</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl">
                    Mean Bill: <strong className="text-emerald-700">₹{Math.round(avgAmount).toLocaleString()}</strong>
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl">
                    Max Invoice: <strong className="text-blue-700">₹{maxAmount.toLocaleString()}</strong>
                  </span>
                </div>
              </div>

              {/* Chart Canvas */}
              <div className="relative pt-6 pb-2 border-b border-slate-200/80">
                {/* Horizontal Average Reference Line */}
                {maxAmount > 0 && avgAmount > 0 && (
                  <div
                    style={{ bottom: `${Math.min(92, (avgAmount / maxAmount) * 82 + 10)}%` }}
                    className="absolute left-0 right-0 border-t-2 border-dashed border-emerald-400 pointer-events-none z-10 flex items-center justify-end pr-2"
                  >
                    <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full shadow-xs">
                      Avg: ₹{Math.round(avgAmount)}
                    </span>
                  </div>
                )}

                <div className="overflow-x-auto custom-scrollbar pb-3">
                  <div className="flex items-end gap-2.5 sm:gap-3 min-w-max h-64 px-2 pt-8">
                    {processedBills.map((b) => {
                      const amt = b.totalAmount || 0;
                      const flatNum = b.household?.flatNumber || 'Flat';
                      const resName = b.residentName || 'Resident';
                      const heightPercent = maxAmount > 0 ? (amt / maxAmount) * 100 : 0;
                      const isPaid = b.status === 'PAID';

                      return (
                        <div
                          key={b.id}
                          className="flex flex-col items-center flex-1 min-w-[50px] sm:min-w-[62px] max-w-[76px] group cursor-pointer relative"
                          onMouseEnter={() => setHoveredItem(b)}
                          onMouseLeave={() => setHoveredItem(null)}
                        >
                          <div className="mb-1 text-center transition-transform group-hover:-translate-y-1 duration-200">
                            <span
                              className={`text-[10px] font-black font-mono block ${
                                isPaid ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              ₹{amt >= 1000 ? `${(amt / 1000).toFixed(1)}k` : `${amt}`}
                            </span>
                          </div>

                          <div className="w-full h-44 flex items-end justify-center rounded-t-xl overflow-hidden bg-slate-50/70 p-1">
                            <div
                              style={{ height: `${Math.max(6, heightPercent)}%` }}
                              className={`w-full rounded-t-lg transition-all duration-500 ease-out shadow-sm group-hover:brightness-110 ${
                                isPaid
                                  ? 'bg-gradient-to-t from-emerald-600 to-teal-500'
                                  : 'bg-gradient-to-t from-amber-500 to-rose-500'
                              }`}
                            />
                          </div>

                          <div className="mt-2 text-center w-full">
                            <span className="text-[11px] font-black text-slate-800 block truncate group-hover:text-blue-600">
                              {flatNum}
                            </span>
                            <span className="text-[9px] text-slate-400 font-medium block truncate max-w-[56px] mx-auto">
                              {resName.split(' ')[0]}
                            </span>
                          </div>

                          {/* Hover Tooltip */}
                          {hoveredItem?.id === b.id && (
                            <div className="absolute bottom-full mb-2 w-52 p-3 bg-slate-900 text-white rounded-2xl shadow-2xl z-30 pointer-events-none text-left animate-fade-in text-xs border border-slate-800">
                              <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                                <span className="font-black text-sm text-emerald-400">Flat {flatNum}</span>
                                <span
                                  className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                                    isPaid ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {b.status}
                                </span>
                              </div>
                              <div className="mt-2 space-y-1 font-medium">
                                <div className="text-slate-300">
                                  Resident: <strong className="text-white">{resName}</strong>
                                </div>
                                <div className="text-slate-300">
                                  Invoice Total:{' '}
                                  <strong className="text-emerald-300 font-mono">
                                    ₹{amt.toLocaleString()}
                                  </strong>
                                </div>
                                <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800 space-y-0.5">
                                  <div>• Water: ₹{(b.waterCharges || 0).toFixed(2)}</div>
                                  <div>• Fixed Fee: ₹{(b.fixedCharges || 0).toFixed(2)}</div>
                                  <div>• Shared Area: ₹{(b.sharedAreaAllocation || 0).toFixed(2)}</div>
                                </div>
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
          ) : (
            /* HORIZONTAL BAR CHART FOR AMOUNTS */
            <div className="space-y-2.5 max-h-96 overflow-y-auto custom-scrollbar pr-2">
              {processedBills.map((b) => {
                const amt = b.totalAmount || 0;
                const flatNum = b.household?.flatNumber || 'Flat';
                const resName = b.residentName || 'Resident';
                const pct = maxAmount > 0 ? (amt / maxAmount) * 100 : 0;
                const isPaid = b.status === 'PAID';

                return (
                  <div key={b.id} className="flex items-center gap-3 text-xs group">
                    <div className="w-24 shrink-0 text-left">
                      <span className="font-bold text-slate-900 block group-hover:text-blue-600">
                        Flat {flatNum}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate block">{resName}</span>
                    </div>

                    <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden p-0.5 relative flex items-center">
                      <div
                        style={{ width: `${Math.max(2, pct)}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          isPaid
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                            : 'bg-gradient-to-r from-amber-500 to-rose-600'
                        }`}
                      />
                    </div>

                    <div className="w-24 text-right font-mono font-bold text-slate-800 shrink-0">
                      ₹{amt.toLocaleString()}{' '}
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                          isPaid ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
                        }`}
                      >
                        {isPaid ? 'PAID' : 'DUE'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. METRIC: MACRO WATER BALANCE RECONCILIATION                             */}
      {/* ========================================================================= */}
      {metric === 'balance' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600">
            <strong>Reconciliation Audit:</strong> Compares total bulk volume procured against
            metered household consumption to identify network leakage (Non-Revenue Water).
          </div>

          {/* 3 Major Comparative Bars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {balanceData.map((item) => {
              const maxVal = Math.max(...balanceData.map((d) => d.value), 10);
              const heightPct = maxVal > 0 ? (item.value / maxVal) * 100 : 0;

              return (
                <div
                  key={item.key}
                  className="rounded-3xl bg-slate-50/70 border border-slate-200/80 p-5 flex flex-col justify-between space-y-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        {item.sublabel}
                      </span>
                      <h4 className="text-sm font-black text-slate-800 mt-0.5">{item.label}</h4>
                    </div>
                    <span className="text-2xl">{item.icon}</span>
                  </div>

                  {/* Vertical Bar Meter Graphic */}
                  <div className="h-44 bg-white rounded-2xl border border-slate-200/60 p-2 flex items-end justify-center">
                    <div
                      style={{ height: `${Math.max(8, heightPct)}%` }}
                      className={`w-full max-w-[80px] rounded-xl bg-gradient-to-t ${item.gradient} transition-all duration-700 shadow-md flex items-center justify-center`}
                    >
                      <span className="text-white text-xs font-black font-mono drop-shadow">
                        {item.pct}%
                      </span>
                    </div>
                  </div>

                  {/* Numbers & Notes */}
                  <div className="space-y-1 pt-1 border-t border-slate-200/60">
                    <div className="text-2xl font-black text-slate-900 font-mono">
                      {item.value.toFixed(1)}{' '}
                      <span className="text-xs font-semibold text-slate-400">kL</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. METRIC: PROCUREMENT BY SOURCE / VENDOR                                */}
      {/* ========================================================================= */}
      {metric === 'sources' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600">
            <strong>Procurement Channels:</strong> Water volume procured by supply mode and vendor.
          </div>

          <div className="space-y-3">
            {sourceData.map((src, i) => {
              const pct = maxSourceVolume > 0 ? (src.volumeKl / maxSourceVolume) * 100 : 0;
              return (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-slate-50/70 border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="w-full md:w-64 shrink-0">
                    <div className="font-black text-xs text-slate-800">{src.name}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{src.vendor}</div>
                  </div>

                  <div className="flex-1 bg-white border border-slate-200/60 rounded-full h-6 p-1 flex items-center overflow-hidden">
                    <div
                      style={{ width: `${Math.max(4, pct)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-500 flex items-center justify-end pr-2"
                    >
                      {pct > 15 && (
                        <span className="text-[9px] font-bold text-white drop-shadow">
                          {src.volumeKl.toFixed(1)} kL
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-xs text-slate-900">
                      {src.volumeKl.toFixed(1)} kL
                    </div>
                    <div className="text-[10px] text-emerald-600 font-bold">
                      ₹{src.cost.toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Key Insights Summary Strip */}
      <div className="pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            🏆 Highest Consumer
          </span>
          <div className="font-black text-slate-800 truncate mt-0.5">
            {highestConsumer?.household?.flatNumber || 'N/A'}{' '}
            <span className="text-blue-600 font-mono">
              ({highestConsumer?.totalConsumptionKl?.toFixed(1) || 0} kL)
            </span>
          </div>
        </div>

        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            📉 Lowest Consumer
          </span>
          <div className="font-black text-slate-800 truncate mt-0.5">
            {lowestConsumer?.household?.flatNumber || 'N/A'}{' '}
            <span className="text-slate-500 font-mono">
              ({lowestConsumer?.totalConsumptionKl?.toFixed(1) || 0} kL)
            </span>
          </div>
        </div>

        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            📊 Flat Average
          </span>
          <div className="font-black text-slate-800 truncate mt-0.5">
            {avgConsumption.toFixed(1)} kL{' '}
            <span className="text-slate-400 text-[10px]">/ flat</span>
          </div>
        </div>

        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            🏷️ Meters Graphing
          </span>
          <div className="font-black text-slate-800 truncate mt-0.5">
            {processedBills.length} of {bills.length} Flats
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportBarGraph;
