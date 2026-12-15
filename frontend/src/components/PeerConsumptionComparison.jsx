import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell
} from 'recharts';

const PeerConsumptionComparison = ({
  user,
  currentUsageKl = 8.4,
  occupancyCount = 3,
  flatSizeSqft = 1200,
  apartmentName = 'SP Apartments'
}) => {
  const [metricMode, setMetricMode] = useState('monthly');

  const peerCohort = useMemo(() => {
    let type = '2BHK / Standard';
    if (flatSizeSqft >= 1400 || occupancyCount >= 4) {
      type = '3BHK / Large Family';
    } else if (flatSizeSqft <= 900 || occupancyCount <= 1) {
      type = '1BHK / Studio';
    }
    return {
      name: type,
      avgConsumptionKl: type === '3BHK / Large Family' ? 14.5 : (type === '1BHK / Studio' ? 6.2 : 10.2),
      ecoTierKl: type === '3BHK / Large Family' ? 9.0 : (type === '1BHK / Studio' ? 4.0 : 6.5),
      communityAvgKl: 13.0,
    };
  }, [flatSizeSqft, occupancyCount]);

  const effectiveUsageKl = currentUsageKl > 0 ? currentUsageKl : 8.4;
  const effectiveOccupancy = occupancyCount > 0 ? occupancyCount : 3;

  const comparisonData = useMemo(() => {
    const daysInMonth = 30;

    const toLitersPerPersonDay = (kl) => {
      return Math.round((kl * 1000) / (daysInMonth * effectiveOccupancy));
    };

    if (metricMode === 'daily') {
      return [
        {
          name: `Flat ${user?.flatNumber || 'Your Flat'}`,
          value: toLitersPerPersonDay(effectiveUsageKl),
          unit: 'L/person/day',
          color: '#2563eb',
          tag: 'Your Unit',
        },
        {
          name: `Similar ${peerCohort.name}`,
          value: toLitersPerPersonDay(peerCohort.avgConsumptionKl),
          unit: 'L/person/day',
          color: '#6366f1',
          tag: 'Peer Cohort',
        },
        {
          name: `${apartmentName} Avg`,
          value: toLitersPerPersonDay(peerCohort.communityAvgKl),
          unit: 'L/person/day',
          color: '#64748b',
          tag: 'All Flats',
        },
        {
          name: 'Top 20% Conservers',
          value: toLitersPerPersonDay(peerCohort.ecoTierKl),
          unit: 'L/person/day',
          color: '#10b981',
          tag: 'Eco Goal',
        },
      ];
    }

    return [
      {
        name: `Flat ${user?.flatNumber || 'Your Flat'}`,
        value: parseFloat(effectiveUsageKl.toFixed(2)),
        unit: 'kL',
        color: '#2563eb',
        tag: 'Your Unit',
      },
      {
        name: `Similar ${peerCohort.name}`,
        value: peerCohort.avgConsumptionKl,
        unit: 'kL',
        color: '#6366f1',
        tag: 'Peer Cohort',
      },
      {
        name: `${apartmentName} Avg`,
        value: peerCohort.communityAvgKl,
        unit: 'kL',
        color: '#64748b',
        tag: 'All Flats',
      },
      {
        name: 'Top 20% Conservers',
        value: peerCohort.ecoTierKl,
        unit: 'kL',
        color: '#10b981',
        tag: 'Eco Goal',
      },
    ];
  }, [metricMode, effectiveUsageKl, effectiveOccupancy, peerCohort, user, apartmentName]);

  const diffFromSimilarPct = useMemo(() => {
    const diff = ((effectiveUsageKl - peerCohort.avgConsumptionKl) / peerCohort.avgConsumptionKl) * 100;
    return Math.round(diff);
  }, [effectiveUsageKl, peerCohort]);

  const diffFromCommunityPct = useMemo(() => {
    const diff = ((effectiveUsageKl - peerCohort.communityAvgKl) / peerCohort.communityAvgKl) * 100;
    return Math.round(diff);
  }, [effectiveUsageKl, peerCohort]);

  const conservationStatus = useMemo(() => {
    if (effectiveUsageKl <= peerCohort.ecoTierKl) {
      return {
        badge: '🏆 Water Conservation Leader',
        rank: 'Top 10% Most Efficient',
        message: 'Outstanding conservation! Your household uses substantially less water than peers.',
        theme: 'emerald',
      };
    }
    if (effectiveUsageKl <= peerCohort.avgConsumptionKl) {
      return {
        badge: '🌟 Eco-Efficient Household',
        rank: 'Top 35% in Community',
        message: `You consumed ${Math.abs(diffFromSimilarPct)}% less water than similar-sized households this cycle.`,
        theme: 'blue',
      };
    }
    return {
      badge: '⚠️ High Consumption Tier',
      rank: 'Above Peer Average',
      message: `Your household is consuming ${diffFromSimilarPct}% more water than similar ${peerCohort.name} homes.`,
      theme: 'amber',
    };
  }, [effectiveUsageKl, peerCohort, diffFromSimilarPct]);

  const CustomPeerTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl text-xs space-y-1 border border-slate-700">
          <div className="font-bold text-slate-200">{data.name}</div>
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{data.tag}</div>
          <div className="text-base font-black text-cyan-400">
            {data.value} {data.unit}
          </div>
          {metricMode === 'monthly' && (
            <div className="text-[11px] text-slate-400">~{Math.round(data.value * 1000)} Litres / cycle</div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">⚖️</span>
            <h2 className="text-base font-bold text-slate-900">Peer Consumption Benchmarking</h2>
            <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              {peerCohort.name} Cohort
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Compare usage against similar-sized households (~{flatSizeSqft} Sq.Ft, {effectiveOccupancy} occupants) and community averages.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl shrink-0 self-start sm:self-auto">
          <button
            onClick={() => setMetricMode('monthly')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              metricMode === 'monthly' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            📊 Monthly Total (kL)
          </button>
          <button
            onClick={() => setMetricMode('daily')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              metricMode === 'daily' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            💧 Per Person / Day (L)
          </button>
        </div>
      </div>

      <div
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          conservationStatus.theme === 'emerald'
            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
            : conservationStatus.theme === 'blue'
            ? 'bg-blue-50/80 border-blue-200 text-blue-950'
            : 'bg-amber-50/80 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="text-3xl">
            {conservationStatus.theme === 'emerald' ? '🌱' : conservationStatus.theme === 'blue' ? '✨' : '⚠️'}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wide">{conservationStatus.badge}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/70 border border-current">
                {conservationStatus.rank}
              </span>
            </div>
            <p className="text-xs font-medium opacity-90 mt-0.5">{conservationStatus.message}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase opacity-70">Vs Similar Flats</div>
            <div className="text-sm font-black">
              {diffFromSimilarPct <= 0 ? `${diffFromSimilarPct}% Lower 🟢` : `+${diffFromSimilarPct}% Higher 🔴`}
            </div>
          </div>
          <div className="h-7 w-px bg-current opacity-20" />
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase opacity-70">Vs Community Avg</div>
            <div className="text-sm font-black">
              {diffFromCommunityPct <= 0 ? `${diffFromCommunityPct}% Lower 🟢` : `+${diffFromCommunityPct}% Higher 🔴`}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-blue-700">Your Household</div>
          <div className="text-2xl font-black text-blue-900 mt-1">
            {effectiveUsageKl.toFixed(1)} <span className="text-xs font-bold text-blue-600">kL</span>
          </div>
          <div className="text-[11px] text-blue-700 mt-0.5">Flat {user?.flatNumber || 'SP-101'}</div>
        </div>

        <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-indigo-700">Similar-Sized Homes</div>
          <div className="text-2xl font-black text-indigo-900 mt-1">
            {peerCohort.avgConsumptionKl.toFixed(1)} <span className="text-xs font-bold text-indigo-600">kL</span>
          </div>
          <div className="text-[11px] text-indigo-700 mt-0.5">{peerCohort.name} Peer Cohort</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500">Apartment Average</div>
          <div className="text-2xl font-black text-slate-800 mt-1">
            {peerCohort.communityAvgKl.toFixed(1)} <span className="text-xs font-bold text-slate-400">kL</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">All Units in {apartmentName}</div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-700">Top 20% Eco-Conservers</div>
          <div className="text-2xl font-black text-emerald-900 mt-1">
            {peerCohort.ecoTierKl.toFixed(1)} <span className="text-xs font-bold text-emerald-600">kL</span>
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">Target Benchmark Tier</div>
        </div>
      </div>

      <div className="h-64 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={comparisonData} margin={{ top: 15, right: 20, left: -10, bottom: 5 }} barSize={42}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
            <YAxis
              stroke="#64748b"
              fontSize={11}
              unit={metricMode === 'daily' ? ' L' : ' kL'}
              tickLine={false}
            />
            <Tooltip content={<CustomPeerTooltip />} />
            <ReferenceLine
              y={metricMode === 'daily' ? Math.round((peerCohort.avgConsumptionKl * 1000) / (30 * effectiveOccupancy)) : peerCohort.avgConsumptionKl}
              stroke="#6366f1"
              strokeDasharray="4 4"
              label={{ value: 'Peer Avg', fill: '#6366f1', fontSize: 10, position: 'top' }}
            />
            <Bar dataKey="value" radius={[10, 10, 0, 0]}>
              {comparisonData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <span>💡</span>
          <span>Peer Conservation Insights for {peerCohort.name} Flats:</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
          <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-1">
            <div className="font-bold text-slate-800 text-[11px]">🚿 Low-Flow Fixtures</div>
            <p className="text-[11px] text-slate-500">
              Fitting 3 gpm aerators on bathroom taps saves up to 1.8 kL monthly for a 3-person flat.
            </p>
          </div>
          <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-1">
            <div className="font-bold text-slate-800 text-[11px]">🚽 Dual-Flush Checks</div>
            <p className="text-[11px] text-slate-500">
              Periodic cistern flapper adjustments prevent phantom leaks that waste 150-200 L/day.
            </p>
          </div>
          <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-1">
            <div className="font-bold text-slate-800 text-[11px]">🧺 Full Laundry Cycles</div>
            <p className="text-[11px] text-slate-500">
              Consolidating wash loads to 3-4 times a week keeps household volume strictly within the base slab.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PeerConsumptionComparison;
