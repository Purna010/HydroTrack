import React, { useState, useEffect } from 'react';
import { apartmentAPI, tariffAPI } from '../services/api';

const Tariffs = () => {
  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [tariff, setTariff] = useState({
    name: '',
    baseThresholdKl: 10.0,
    baseRate: 20.0,
    excessRate: 35.0,
    fixedMaintenanceCharge: 50.0,
  });

  const [simulatedUsage, setSimulatedUsage] = useState(14.0);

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
        fetchTariff(res.data[0].id);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load apartments.' });
    } finally {
      setLoading(false);
    }
  };

  const fetchTariff = async (apartmentId) => {
    try {
      setLoading(true);
      const res = await tariffAPI.get(apartmentId);
      if (res.data) {
        setTariff({
          name: res.data.name || 'Standard Tiered Slab',
          baseThresholdKl: res.data.baseThresholdKl != null ? res.data.baseThresholdKl : 10.0,
          baseRate: res.data.baseRate != null ? res.data.baseRate : 20.0,
          excessRate: res.data.excessRate != null ? res.data.excessRate : 35.0,
          fixedMaintenanceCharge: res.data.fixedMaintenanceCharge != null ? res.data.fixedMaintenanceCharge : 50.0,
        });
      }
    } catch (err) {
      console.error('Failed to fetch tariff:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApartmentChange = (e) => {
    const aptId = e.target.value;
    setSelectedApartment(aptId);
    setMessage({ type: '', text: '' });
    fetchTariff(aptId);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedApartment) return;

    try {
      setSaving(true);
      setMessage({ type: '', text: '' });
      await tariffAPI.save({
        apartmentId: parseInt(selectedApartment),
        name: tariff.name,
        baseThresholdKl: parseFloat(tariff.baseThresholdKl),
        baseRate: parseFloat(tariff.baseRate),
        excessRate: parseFloat(tariff.excessRate),
        fixedMaintenanceCharge: parseFloat(tariff.fixedMaintenanceCharge),
      });
      setMessage({ type: 'success', text: 'Tiered tariff plan saved successfully! New bills generated will use these rate slabs.' });
    } catch (err) {
      const errorMsg = typeof err.response?.data === 'string'
        ? err.response.data
        : (err.response?.data?.message || err.message || 'Failed to save tariff plan.');
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (threshold, base, excess, fixed, name) => {
    setTariff({
      name,
      baseThresholdKl: threshold,
      baseRate: base,
      excessRate: excess,
      fixedMaintenanceCharge: fixed,
    });
    setMessage({ type: 'info', text: `Loaded preset: "${name}". Click "Save Tariff Plan" to apply.` });
  };

  const simBaseKl = Math.min(simulatedUsage, tariff.baseThresholdKl);
  const simExcessKl = Math.max(0, simulatedUsage - tariff.baseThresholdKl);
  const simBaseCost = Math.round(simBaseKl * tariff.baseRate * 100) / 100;
  const simExcessCost = Math.round(simExcessKl * tariff.excessRate * 100) / 100;
  const simWaterTotal = Math.round((simBaseCost + simExcessCost) * 100) / 100;
  const simGrandTotal = Math.round((simWaterTotal + tariff.fixedMaintenanceCharge) * 100) / 100;

  if (loading && apartments.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <span>💰</span> Tiered Tariff Billing Engine
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Configure volumetric consumption rate slabs per apartment. Penalize excessive consumption while rewarding water conservation.
          </p>
        </div>

        {apartments.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-600">Property:</label>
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
          </div>
        )}
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between shadow-sm ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : message.type === 'error'
              ? 'bg-rose-50 text-rose-800 border border-rose-200'
              : 'bg-blue-50 text-blue-800 border border-blue-200'
          }`}
        >
          <span>{message.text}</span>
          <button onClick={() => setMessage({ type: '', text: '' })} className="text-sm font-bold opacity-70 hover:opacity-100">
            ×
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-black text-slate-800">Rate Tier Configuration</h2>
              <p className="text-xs text-slate-500 font-medium">Configure volumetric rates applied during 1-click billing cycles.</p>
            </div>
            <span className="bg-blue-50 text-blue-700 text-[10px] font-black uppercase px-2.5 py-1 rounded-full border border-blue-100">
              Active Slabs
            </span>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Tariff Plan Name</label>
              <input
                type="text"
                value={tariff.name}
                onChange={(e) => setTariff({ ...tariff, name: e.target.value })}
                placeholder="e.g. Standard 10kL Tiered Slab"
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:border-blue-500 focus:outline-none shadow-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-cyan-100 bg-cyan-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-cyan-900">🟢 Tariff Plan: Base Slab</span>
                  <span className="text-[10px] font-bold text-cyan-700">Subsidized</span>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Base Threshold (kL)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      value={tariff.baseThresholdKl}
                      onChange={(e) => setTariff({ ...tariff, baseThresholdKl: parseFloat(e.target.value) || 0 })}
                      required
                      className="w-full rounded-xl border border-cyan-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-cyan-500"
                    />
                    <span className="absolute right-3 top-2 text-[10px] font-bold text-slate-400">kL</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Applies up to this volume (e.g. first 10 kL)</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Base Rate (₹ / kL)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={tariff.baseRate}
                      onChange={(e) => setTariff({ ...tariff, baseRate: parseFloat(e.target.value) || 0 })}
                      required
                      className="w-full rounded-xl border border-cyan-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-cyan-500"
                    />
                    <span className="absolute right-3 top-2 text-[10px] font-bold text-slate-400">₹/kL</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-900">🔴 Tariff Plan: Excess Slab</span>
                  <span className="text-[10px] font-bold text-amber-700">Excess Tariff</span>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Beyond Threshold</label>
                  <div className="w-full rounded-xl border border-amber-200 bg-amber-100/50 px-3 py-2 text-xs font-bold text-amber-800">
                    &gt; {tariff.baseThresholdKl} kL
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Every litre above base threshold</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Excess Rate (₹ / kL)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={tariff.excessRate}
                      onChange={(e) => setTariff({ ...tariff, excessRate: parseFloat(e.target.value) || 0 })}
                      required
                      className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                    />
                    <span className="absolute right-3 top-2 text-[10px] font-bold text-slate-400">₹/kL</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
              <label className="block text-xs font-bold text-slate-700 mb-1">Fixed Community Maintenance Fee (₹)</label>
              <div className="relative max-w-xs">
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={tariff.fixedMaintenanceCharge}
                  onChange={(e) => setTariff({ ...tariff, fixedMaintenanceCharge: parseFloat(e.target.value) || 0 })}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500"
                />
                <span className="absolute right-3 top-2 text-[10px] font-bold text-slate-400">₹ / Flat</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Charged uniformly to all flats regardless of water usage.</p>
            </div>

            <div className="space-y-1.5 pt-2">
              <span className="text-[11px] font-bold text-slate-500">Quick Presets:</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset(10.0, 20.0, 35.0, 50.0, 'Standard Residential Slab')}
                  className="text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Standard (10 kL @ ₹20, excess @ ₹35)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(8.0, 18.0, 38.0, 60.0, 'Water Conservation Strict Slab')}
                  className="text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Conservation (8 kL @ ₹18, excess @ ₹38)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(15.0, 25.0, 45.0, 75.0, 'High Demand Luxury Slab')}
                  className="text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  High Demand (15 kL @ ₹25, excess @ ₹45)
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black py-3.5 shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50"
              >
                {saving ? 'Saving Tariff Plan...' : '💾 Save Tariff Plan for Property'}
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl space-y-6">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-400 bg-cyan-950/60 border border-cyan-800 px-2.5 py-1 rounded-full">
                Interactive Simulator
              </span>
              <h3 className="text-lg font-black text-white mt-2">Test Tiered Bill Calculation</h3>
              <p className="text-xs text-slate-300 mt-1">
                Move the slider to see how a resident's monthly water bill is computed under these rate tiers.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-300">Simulated Meter Consumption</span>
                <span className="text-cyan-400 font-black text-sm">{simulatedUsage} kL</span>
              </div>
              <input
                type="range"
                min="0"
                max="40"
                step="0.5"
                value={simulatedUsage}
                onChange={(e) => setSimulatedUsage(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>0 kL (Vacant)</span>
                <span>10 kL (Average)</span>
                <span>40 kL (High Usage)</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-5 space-y-3.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">1. Base Tier Consumption</span>
                <span className="font-mono text-cyan-300 font-bold">
                  {simBaseKl} kL @ ₹{tariff.baseRate} = <span className="text-white">₹{simBaseCost}</span>
                </span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">2. Excess Tier Consumption</span>
                <span className="font-mono text-amber-300 font-bold">
                  {simExcessKl} kL @ ₹{tariff.excessRate} = <span className="text-white">₹{simExcessCost}</span>
                </span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">3. Fixed Maintenance Charge</span>
                <span className="font-mono text-slate-200 font-bold">₹{tariff.fixedMaintenanceCharge}</span>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-cyan-400 block">
                    Total Calculated Invoice
                  </span>
                  <span className="text-2xl font-black text-white">₹{simGrandTotal}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">Effective Average Rate</span>
                  <span className="text-xs font-bold text-slate-300 font-mono">
                    {simulatedUsage > 0 ? `₹${(simWaterTotal / simulatedUsage).toFixed(2)}/kL` : '₹0.00/kL'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700/60 text-[11px] text-slate-300 leading-relaxed">
              💡 <strong>Smart Conservation Impact:</strong> If this household stays within the {tariff.baseThresholdKl} kL base threshold, they save{' '}
              <strong className="text-emerald-400">₹{(tariff.excessRate - tariff.baseRate).toFixed(2)}</strong> for every excessive kL avoided!
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Tariffs;
