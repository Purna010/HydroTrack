import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, Navigate } from 'react-router-dom';
import {
  apartmentAPI,
  householdAPI,
  billingAPI,
  readingsAPI,
  tariffAPI,
  purchasesAPI,
  cycleAPI,
  notificationAPI
} from '../services/api';
import RazorpayPaymentModal from '../components/RazorpayPaymentModal';
import PeerConsumptionComparison from '../components/PeerConsumptionComparison';
import {
  ResponsiveContainer,
  LineChart,
  Line,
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

const WATER_TIPS = [
  {
    id: 1,
    category: 'Leak Detection',
    icon: '🔍',
    title: 'Silent Toilet Leak Test',
    desc: 'Put a few drops of food coloring in your toilet tank. If color appears in the bowl within 15 minutes without flushing, you have a flapper leak.',
    savings: 'Saves ~200 L / day',
    difficulty: 'Easy (5 mins)'
  },
  {
    id: 2,
    category: 'Kitchen',
    icon: '🍽️',
    title: 'Smart Dish Washing Basin',
    desc: 'Fill a tub with soapy water instead of letting the tap run while scrubbing plates and pans.',
    savings: 'Saves ~40 L / wash',
    difficulty: 'Daily Habit'
  },
  {
    id: 3,
    category: 'Bathroom',
    icon: '🚿',
    title: 'The 4-Minute Shower Challenge',
    desc: 'Shortening your shower by just 2 minutes reduces heated water consumption significantly.',
    savings: 'Saves ~30 L / shower',
    difficulty: 'Easy'
  },
  {
    id: 4,
    category: 'Appliances',
    icon: '🧺',
    title: 'Full-Load Washing Cycles',
    desc: 'Operate your washing machine and dishwasher only with full loads to maximize litre-per-garment efficiency.',
    savings: 'Saves ~60 L / cycle',
    difficulty: 'Medium'
  },
  {
    id: 5,
    category: 'Daily Habits',
    icon: '🪥',
    title: 'Turn Off Tap While Brushing',
    desc: 'Leaving the tap on while brushing wastes 6 litres per minute. Turn it on only to rinse.',
    savings: 'Saves ~12 L / day',
    difficulty: 'Easy'
  },
  {
    id: 6,
    category: 'Kitchen',
    icon: '🥗',
    title: 'Reuse Vegetable Washing Water',
    desc: 'Collect water used to wash fruits, vegetables, and rice to hydrate your balcony or indoor potted plants.',
    savings: 'Saves ~15 L / day',
    difficulty: 'Eco-Friendly'
  }
];

const Dashboard = () => {
  const { user } = useAuth();

  if (user?.role === 'PLATFORM_ADMIN') {
    return <Navigate to="/platform-admin/dashboard" replace />;
  }

  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState(null);
  const [households, setHouseholds] = useState([]);
  const [bills, setBills] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [activeCycle, setActiveCycle] = useState(null);
  const [tariff, setTariff] = useState({
    name: '',
    baseThresholdKl: 10.0,
    baseRate: 20.0,
    excessRate: 35.0,
    fixedMaintenanceCharge: 50.0,
  });
  const [purchases, setPurchases] = useState([]);
  const [procurementSummary, setProcurementSummary] = useState(null);
  const [adminTab, setAdminTab] = useState('comparison');
  const [loadingAdmin, setLoadingAdmin] = useState(true);

  const [sortOrder, setSortOrder] = useState('flat');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState(null);

  const [manualFlatId, setManualFlatId] = useState('');
  const [manualReadingDate, setManualReadingDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualReadingValue, setManualReadingValue] = useState('');
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualMessage, setManualMessage] = useState(null);

  const [openCycleModal, setOpenCycleModal] = useState(false);
  const [newCycleData, setNewCycleData] = useState({
    name: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
  });
  const [generatingBills, setGeneratingBills] = useState(false);
  const [generationMode, setGenerationMode] = useState('TIERED_TARIFF');

  const [simUsage, setSimUsage] = useState(14.0);
  const [savingTariff, setSavingTariff] = useState(false);
  const [tariffNotice, setTariffNotice] = useState(null);

  const [newPurchase, setNewPurchase] = useState({
    vendorName: '',
    sourceType: 'TANKER',
    volumeKl: '',
    totalCost: '',
    challanNumber: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    paymentStatus: 'PAID',
    paymentMethod: 'BANK_TRANSFER',
    notes: '',
  });
  const [savingPurchase, setSavingPurchase] = useState(false);
  const [purchaseNotice, setPurchaseNotice] = useState(null);

  const [residentBills, setResidentBills] = useState([]);
  const [residentReadings, setResidentReadings] = useState([]);
  const [residentCycles, setResidentCycles] = useState([]);
  const [residentActiveCycle, setResidentActiveCycle] = useState(null);
  const [loadingResident, setLoadingResident] = useState(true);
  const [lineGraphMode, setLineGraphMode] = useState('daily');
  const [selectedBillModal, setSelectedBillModal] = useState(null);
  const [razorpayBill, setRazorpayBill] = useState(null);
  const [appliedTips, setAppliedTips] = useState(() => {
    try {
      const saved = localStorage.getItem('water_saving_applied');
      return saved ? JSON.parse(saved) : [1];
    } catch {
      return [1];
    }
  });
  const [activeTipCategory, setActiveTipCategory] = useState('All');

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadAdminInitialData();
    } else if (user?.role === 'RESIDENT') {
      loadResidentDashboardData();
    }
  }, [user]);

  const loadAdminInitialData = async () => {
    try {
      setLoadingAdmin(true);
      const res = await apartmentAPI.getAll();
      const apts = res.data || [];
      setApartments(apts);
      if (apts.length > 0) {
        setSelectedApartment(apts[0]);
        await loadApartmentDetails(apts[0].id);
      }
    } catch (err) {
      console.error('Failed to load admin apartments:', err);
    } finally {
      setLoadingAdmin(false);
    }
  };

  const loadApartmentDetails = async (apartmentId) => {
    try {
      const [hhRes, billsRes, cyclesRes, tariffRes, purchasesRes, summaryRes] = await Promise.allSettled([
        householdAPI.getByApartment(apartmentId),
        billingAPI.getApartmentBills(apartmentId),
        cycleAPI.getByApartment(apartmentId),
        tariffAPI.get(apartmentId),
        purchasesAPI.getAll(apartmentId),
        purchasesAPI.getSummary(apartmentId)
      ]);

      if (hhRes.status === 'fulfilled') setHouseholds(hhRes.value.data || []);
      if (billsRes.status === 'fulfilled') setBills(billsRes.value.data || []);
      if (cyclesRes.status === 'fulfilled') {
        const cList = cyclesRes.value.data || [];
        setCycles(cList);
        const open = cList.find((c) => c.status === 'OPEN');
        setActiveCycle(open || null);
      }
      if (tariffRes.status === 'fulfilled' && tariffRes.value.data) {
        setTariff({
          name: tariffRes.value.data.name || 'Tiered Consumption Slab',
          baseThresholdKl: tariffRes.value.data.baseThresholdKl ?? 10.0,
          baseRate: tariffRes.value.data.baseRate ?? 20.0,
          excessRate: tariffRes.value.data.excessRate ?? 35.0,
          fixedMaintenanceCharge: tariffRes.value.data.fixedMaintenanceCharge ?? 50.0,
        });
      }
      if (purchasesRes.status === 'fulfilled') setPurchases(purchasesRes.value.data || []);
      if (summaryRes.status === 'fulfilled') setProcurementSummary(summaryRes.value.data || null);
    } catch (err) {
      console.error('Failed to load apartment details:', err);
    }
  };

  const loadResidentDashboardData = async () => {
    try {
      setLoadingResident(true);
      const billsRes = await billingAPI.getResidentBills();
      const bList = billsRes.data || [];
      setResidentBills(bList);

      if (user?.householdId) {
        const readingsRes = await readingsAPI.getHistory(user.householdId);
        setResidentReadings(readingsRes.data || []);
      }

      if (user?.apartmentId) {
        try {
          const cRes = await cycleAPI.getByApartment(user.apartmentId);
          const cList = cRes.data || [];
          setResidentCycles(cList);
          const open = cList.find((c) => c.status === 'OPEN');
          setResidentActiveCycle(open || null);
        } catch {}
      }
    } catch (err) {
      console.error('Failed to load resident dashboard data:', err);
    } finally {
      setLoadingResident(false);
    }
  };

  const handleSelectApartment = async (apt) => {
    setSelectedApartment(apt);
    setLoadingAdmin(true);
    await loadApartmentDetails(apt.id);
    setLoadingAdmin(false);
  };

  const toggleTip = (id) => {
    let next;
    if (appliedTips.includes(id)) {
      next = appliedTips.filter((t) => t !== id);
    } else {
      next = [...appliedTips, id];
    }
    setAppliedTips(next);
    localStorage.setItem('water_saving_applied', JSON.stringify(next));
  };

  const residentDailyChartData = useMemo(() => {
    if (!residentReadings || residentReadings.length === 0) {
      const dates = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
      return dates.map((d, i) => ({
        label: d,
        consumption: parseFloat((0.35 + (i * 0.05) % 0.4).toFixed(2)),
        litres: Math.round((0.35 + (i * 0.05) % 0.4) * 1000),
        cost: Math.round((0.35 + (i * 0.05) % 0.4) * 20),
      }));
    }
    return residentReadings.slice(-14).map((r) => {
      const kl = r.consumption || 0;
      return {
        label: r.readingDate ? r.readingDate.slice(5) : 'Log',
        date: r.readingDate,
        consumption: parseFloat(kl.toFixed(2)),
        litres: Math.round(kl * 1000),
        cost: Math.round(kl * 20),
      };
    });
  }, [residentReadings]);

  const residentMonthlyChartData = useMemo(() => {
    if (!residentBills || residentBills.length === 0) {
      return [
        { label: 'Jun', consumption: 11.2, amount: 260 },
        { label: 'Jul', consumption: 13.5, amount: 330 },
        { label: 'Aug', consumption: 14.8, amount: 375 },
      ];
    }
    return [...residentBills].reverse().map((b) => ({
      label: b.billDate ? b.billDate.slice(0, 7) : b.invoiceNumber,
      consumption: b.totalConsumptionKl || 0,
      amount: b.totalAmount || 0,
      waterCharges: b.waterCharges || 0,
      sharedArea: b.sharedAreaAllocation || 0,
    }));
  }, [residentBills]);

  const residentDailyAvg = useMemo(() => {
    if (residentDailyChartData.length === 0) return 0.45;
    const sum = residentDailyChartData.reduce((acc, curr) => acc + curr.consumption, 0);
    return parseFloat((sum / residentDailyChartData.length).toFixed(2));
  }, [residentDailyChartData]);

  const adminComparisonData = useMemo(() => {
    const data = households.map((hh) => {
      const matchBill = bills.find((b) => b.household?.id === hh.id);
      const val = matchBill ? matchBill.totalConsumptionKl : (hh.initialMeterReading ? 0.0 : 12.0);
      return {
        flat: hh.flatNumber,
        consumption: parseFloat(val.toFixed(2)),
        resident: hh.residentName || 'Unassigned',
        meterStatus: hh.meterStatus || 'UNMETERED',
        billAmount: matchBill ? matchBill.totalAmount : null,
      };
    });

    if (sortOrder === 'high') {
      return [...data].sort((a, b) => b.consumption - a.consumption);
    } else if (sortOrder === 'low') {
      return [...data].sort((a, b) => a.consumption - b.consumption);
    } else {
      return [...data].sort((a, b) => a.flat.localeCompare(b.flat, undefined, { numeric: true }));
    }
  }, [households, bills, sortOrder]);

  const communityAverageConsumption = useMemo(() => {
    if (adminComparisonData.length === 0) return 0;
    const total = adminComparisonData.reduce((acc, c) => acc + c.consumption, 0);
    return parseFloat((total / adminComparisonData.length).toFixed(2));
  }, [adminComparisonData]);

  const handleBulkCsvUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile || !selectedApartment) return;
    try {
      setUploading(true);
      setUploadMessage(null);
      const res = await readingsAPI.uploadBulkCsv(selectedApartment.id, uploadFile);
      setUploadMessage({
        type: 'success',
        text: `Uploaded successfully! Total: ${res.data.totalRowsProcessed}, Added: ${res.data.successfullyInserted}, Skipped: ${res.data.skippedDuplicates}`
      });
      setUploadFile(null);
      await loadApartmentDetails(selectedApartment.id);
    } catch (err) {
      setUploadMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to parse CSV meter readings.'
      });
    } finally {
      setUploading(false);
    }
  };

  const handleManualReadingSubmit = async (e) => {
    e.preventDefault();
    if (!manualFlatId || !manualReadingValue) return;
    try {
      setManualSubmitting(true);
      setManualMessage(null);
      await readingsAPI.addManual(manualFlatId, {
        readingDate: manualReadingDate,
        readingValue: parseFloat(manualReadingValue)
      });
      setManualMessage({ type: 'success', text: 'Meter reading recorded successfully!' });
      setManualReadingValue('');
      if (selectedApartment) await loadApartmentDetails(selectedApartment.id);
    } catch (err) {
      setManualMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to submit meter reading.'
      });
    } finally {
      setManualSubmitting(false);
    }
  };

  const handleOpenCycle = async (e) => {
    e.preventDefault();
    if (!selectedApartment || !newCycleData.name || !newCycleData.endDate) return;
    try {
      await cycleAPI.open({
        apartmentId: selectedApartment.id,
        name: newCycleData.name,
        startDate: newCycleData.startDate,
        endDate: newCycleData.endDate,
      });
      setOpenCycleModal(false);
      setNewCycleData({
        name: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
      });
      await loadApartmentDetails(selectedApartment.id);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to open cycle');
    }
  };

  const handleFinalizeCycle = async (cycleId) => {
    if (!window.confirm('Finalize this cycle? Unbilled charges will be sealed.')) return;
    try {
      await cycleAPI.finalize(cycleId);
      await loadApartmentDetails(selectedApartment.id);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to finalize cycle');
    }
  };

  const handleGenerateBills = async () => {
    if (!selectedApartment || !activeCycle) {
      alert('Please select an apartment with an active open cycle.');
      return;
    }
    try {
      setGeneratingBills(true);
      await billingAPI.generate({
        apartmentId: selectedApartment.id,
        billingCycleId: activeCycle.id,
        calculationMode: generationMode,
      });
      alert('Bills generated successfully for all flats in cycle!');
      await loadApartmentDetails(selectedApartment.id);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to generate bills');
    } finally {
      setGeneratingBills(false);
    }
  };

  const handleSaveTariff = async (e) => {
    e.preventDefault();
    if (!selectedApartment) return;
    try {
      setSavingTariff(true);
      setTariffNotice(null);
      await tariffAPI.save({
        apartmentId: selectedApartment.id,
        name: tariff.name || 'Tiered Slab',
        baseThresholdKl: parseFloat(tariff.baseThresholdKl),
        baseRate: parseFloat(tariff.baseRate),
        excessRate: parseFloat(tariff.excessRate),
        fixedMaintenanceCharge: parseFloat(tariff.fixedMaintenanceCharge),
      });
      setTariffNotice({ type: 'success', text: 'Tariff plan saved successfully!' });
    } catch (err) {
      setTariffNotice({ type: 'error', text: 'Failed to update tariff plan.' });
    } finally {
      setSavingTariff(false);
    }
  };

  const handleSavePurchase = async (e) => {
    e.preventDefault();
    if (!selectedApartment) return;
    try {
      setSavingPurchase(true);
      setPurchaseNotice(null);
      await purchasesAPI.create({
        apartmentId: selectedApartment.id,
        billingCycleId: activeCycle ? activeCycle.id : null,
        vendorName: newPurchase.vendorName,
        sourceType: newPurchase.sourceType,
        volumeKl: parseFloat(newPurchase.volumeKl),
        totalCost: parseFloat(newPurchase.totalCost),
        challanNumber: newPurchase.challanNumber,
        purchaseDate: newPurchase.purchaseDate,
        paymentStatus: newPurchase.paymentStatus,
        paymentMethod: newPurchase.paymentMethod,
        notes: newPurchase.notes,
      });
      setPurchaseNotice({ type: 'success', text: 'Bulk water procurement logged successfully!' });
      setNewPurchase({
        vendorName: '',
        sourceType: 'TANKER',
        volumeKl: '',
        totalCost: '',
        challanNumber: '',
        purchaseDate: new Date().toISOString().split('T')[0],
        paymentStatus: 'PAID',
        paymentMethod: 'BANK_TRANSFER',
        notes: '',
      });
      await loadApartmentDetails(selectedApartment.id);
    } catch (err) {
      setPurchaseNotice({ type: 'error', text: err.response?.data?.message || 'Failed to record purchase' });
    } finally {
      setSavingPurchase(false);
    }
  };

  const simulatedBillResult = useMemo(() => {
    const baseKl = Math.min(simUsage, tariff.baseThresholdKl);
    const excessKl = Math.max(0, simUsage - tariff.baseThresholdKl);
    const baseChg = baseKl * tariff.baseRate;
    const excessChg = excessKl * tariff.excessRate;
    const total = baseChg + excessChg + tariff.fixedMaintenanceCharge;
    return {
      baseKl: baseKl.toFixed(1),
      excessKl: excessKl.toFixed(1),
      baseChg: baseChg.toFixed(2),
      excessChg: excessChg.toFixed(2),
      fixedChg: tariff.fixedMaintenanceCharge.toFixed(2),
      total: total.toFixed(2),
    };
  }, [simUsage, tariff]);

  const CustomTooltipLine = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl text-xs space-y-1">
          <div className="font-bold text-slate-300">{data.date || label}</div>
          <div className="text-blue-400 font-extrabold text-sm">
            {payload[0].value} kL ({payload[0].value * 1000} L)
          </div>
          {data.cost && <div className="text-slate-400">Est. Cost: ₹{data.cost}</div>}
          {data.amount && <div className="text-emerald-400 font-bold">Billed: ₹{data.amount}</div>}
        </div>
      );
    }
    return null;
  };

  const CustomTooltipBar = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl text-xs space-y-1">
          <div className="font-bold text-slate-300">Flat: {label}</div>
          <div className="text-xs text-slate-400">Resident: {data.resident}</div>
          <div className="text-cyan-400 font-extrabold text-sm">
            {payload[0].value} kL ({Math.round(payload[0].value * 1000)} L)
          </div>
          {data.billAmount && (
            <div className="text-emerald-400 font-bold">Invoice: ₹{data.billAmount}</div>
          )}
          <div className="text-[10px] text-slate-400">Meter: {data.meterStatus}</div>
        </div>
      );
    }
    return null;
  };

  const ResidentDashboard = () => {
    const latestBill = residentBills[0];
    const pendingBill = residentBills.find((b) => b.status === 'UNPAID');
    const latestReading = residentReadings[residentReadings.length - 1];

    const currentUsageKl = latestBill
      ? latestBill.totalConsumptionKl
      : latestReading
      ? latestReading.consumption
      : 0.0;

    const waterScore = Math.min(100, 40 + appliedTips.length * 10);

    return (
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Welcome Home, {user?.fullName || user?.username}!</h1>
            <p className="text-sm text-slate-500">
              Water intelligence and automated billing for <strong>Flat {user?.flatNumber || 'N/A'}</strong>, {user?.apartmentName || 'Community'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/bills"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
            >
              <span>🧾</span>
              <span>All Invoices</span>
            </Link>
            {pendingBill && (
              <button
                onClick={() => setRazorpayBill(pendingBill)}
                className="inline-flex items-center gap-1.5 bg-[#0c2340] hover:bg-[#13335c] text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
              >
                <span>⚡</span>
                <span>Pay Due Bill</span>
              </button>
            )}
          </div>
        </div>

        {pendingBill ? (
          <div className="rounded-3xl border border-amber-300 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-amber-500 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full tracking-wider">
                  Pending Water Bill
                </span>
                <span className="text-xs font-mono font-bold text-slate-700">#{pendingBill.invoiceNumber}</span>
              </div>
              <div className="mt-2 text-2xl font-black text-slate-900">
                ₹{pendingBill.totalAmount.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-500">Payable by {pendingBill.dueDate}</span>
              </div>
              <div className="text-xs text-slate-600 mt-1">
                Consumption: <strong>{pendingBill.totalConsumptionKl} kL</strong> (Water: ₹{pendingBill.waterCharges} + Shared: ₹{pendingBill.sharedAreaAllocation || 0} + Fixed: ₹{pendingBill.fixedCharges})
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => billingAPI.downloadInvoicePdf(pendingBill.id, pendingBill.invoiceNumber)}
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold px-4 py-2.5 rounded-2xl transition-all shadow-xs flex items-center gap-1.5"
              >
                <span>📥</span> Download PDF
              </button>
              <button
                onClick={() => setRazorpayBill(pendingBill)}
                className="bg-[#0c2340] hover:bg-[#13335c] text-white text-xs font-bold px-5 py-2.5 rounded-2xl transition-all shadow-sm flex items-center gap-1.5"
              >
                <span>⚡</span> Pay via Razorpay
              </button>
            </div>
          </div>
        ) : latestBill ? (
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-6 shadow-sm flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🎉</span>
              <div>
                <div className="text-sm font-bold text-emerald-900">
                  All Clear! Latest Invoice #{latestBill.invoiceNumber} Paid (₹{latestBill.totalAmount.toFixed(2)})
                </div>
                <div className="text-xs text-emerald-700">
                  Payment verified. Zero pending dues on Flat {user?.flatNumber}.
                </div>
              </div>
            </div>
            <button
              onClick={() => billingAPI.downloadInvoicePdf(latestBill.id, latestBill.invoiceNumber)}
              className="text-xs font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-100/80 px-4 py-2 rounded-2xl transition-colors flex items-center gap-1.5"
            >
              <span>📥</span> Download PDF Receipt
            </button>
          </div>
        ) : null}

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">Current Billing Cycle Overview</h2>
                <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {residentActiveCycle ? residentActiveCycle.name : 'Active Cycle'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Period: {residentActiveCycle ? `${residentActiveCycle.startDate} to ${residentActiveCycle.endDate}` : 'Current Month'} | Flat: {user?.flatNumber || 'N/A'}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-400">Flat Meter Status: </span>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                ACTIVE 🟢
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="text-xs font-semibold text-slate-500">Cycle Usage</div>
              <div className="text-2xl font-black text-blue-600 mt-1">
                {currentUsageKl} <span className="text-xs font-bold text-slate-400">kL</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                ~{Math.round(currentUsageKl * 1000)} Litres logged
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="text-xs font-semibold text-slate-500">Tariff Plan - Base Slab (10 kL)</div>
              <div className="text-2xl font-black text-slate-800 mt-1">
                ₹{Math.min(currentUsageKl, 10) * 20}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                @ ₹20.00 / kL rate
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="text-xs font-semibold text-slate-500">Shared & Common Area</div>
              <div className="text-2xl font-black text-slate-800 mt-1">
                ₹{latestBill?.sharedAreaAllocation ? latestBill.sharedAreaAllocation.toFixed(0) : '65'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Pool, Garden & Lobby pool
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="text-xs font-semibold text-slate-500">Fixed System Fee</div>
              <div className="text-2xl font-black text-slate-800 mt-1">
                ₹{latestBill?.fixedCharges ? latestBill.fixedCharges.toFixed(0) : '50'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Maintenance & telemetry
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="flex justify-between items-center text-xs mb-1.5">
              <span className="font-bold text-slate-700">Base Slab Utilization (10 kL threshold)</span>
              <span className="font-mono font-bold text-blue-600">
                {Math.round((Math.min(currentUsageKl, 10) / 10) * 100)}%
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  currentUsageKl > 10 ? 'bg-amber-500' : 'bg-blue-600'
                }`}
                style={{ width: `${Math.min(100, (currentUsageKl / 10) * 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              {currentUsageKl > 10
                ? '⚠️ You have exceeded the 10 kL base quota. Additional water billed at ₹35/kL.'
                : '✅ Usage is well within the economical base slab rate (₹20/kL).'}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">Household Consumption Trends</h2>
              <p className="text-xs text-slate-500">Visualized with Recharts SVG analytics</p>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl">
              <button
                onClick={() => setLineGraphMode('daily')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  lineGraphMode === 'daily'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                📅 Daily Readings
              </button>
              <button
                onClick={() => setLineGraphMode('monthly')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  lineGraphMode === 'monthly'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                📊 Monthly History
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {lineGraphMode === 'daily' ? (
                <LineChart data={residentDailyChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} unit=" kL" tickLine={false} />
                  <Tooltip content={<CustomTooltipLine />} />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                  <ReferenceLine
                    y={residentDailyAvg}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                    label={{ value: `Avg (${residentDailyAvg} kL)`, fill: '#10b981', fontSize: 10 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="consumption"
                    name="Daily Consumption (kL)"
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              ) : (
                <LineChart data={residentMonthlyChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} unit=" kL" tickLine={false} />
                  <Tooltip content={<CustomTooltipLine />} />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                  <Line
                    type="monotone"
                    dataKey="consumption"
                    name="Monthly Consumption (kL)"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#3b82f6' }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <PeerConsumptionComparison
          user={user}
          currentUsageKl={currentUsageKl}
          occupancyCount={user?.occupancyCount || 3}
          flatSizeSqft={user?.flatSizeSqft || 1200}
          apartmentName={user?.apartmentName || 'SP Apartments'}
        />

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Invoice & Billing History</h2>
              <p className="text-xs text-slate-500">Download official PDF statements or pay outstanding dues</p>
            </div>
            <Link to="/bills" className="text-xs font-bold text-blue-600 hover:text-blue-700">
              View All Invoices →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                  <th className="py-3 px-3">Invoice #</th>
                  <th className="py-3 px-3">Bill Date</th>
                  <th className="py-3 px-3">Consumption</th>
                  <th className="py-3 px-3">Itemized Breakdown</th>
                  <th className="py-3 px-3">Total Amount</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {residentBills.slice(0, 5).map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-800">
                      {b.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600">{b.billDate}</td>
                    <td className="py-3.5 px-3 font-bold text-blue-600">
                      {b.totalConsumptionKl} kL
                    </td>
                    <td className="py-3.5 px-3 text-slate-500">
                      ₹{b.waterCharges} (Water) + ₹{b.fixedCharges} (Fixed)
                    </td>
                    <td className="py-3.5 px-3 font-black text-slate-900">
                      ₹{b.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3">
                      {b.status === 'PAID' ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
                          🟢 PAID
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
                          🔴 UNPAID
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => billingAPI.downloadInvoicePdf(b.id, b.invoiceNumber)}
                          className="text-[11px] font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-xl transition-all flex items-center gap-1"
                          title="Download PDF Invoice via Apache PDFBox"
                        >
                          <span>📥</span> PDF
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              const res = await notificationAPI.sendBillNotification(b.id);
                              alert(`Invoice dispatched via Brevo to ${res.data?.recipient || 'resident email'}!`);
                            } catch (err) {
                              alert(err.response?.data?.message || 'Failed to dispatch email invoice.');
                            }
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-xl transition-all flex items-center gap-1"
                          title="Send invoice via Brevo to registered email"
                        >
                          <span>📧</span> Email
                        </button>
                        {b.status === 'UNPAID' && (
                          <button
                            onClick={() => setRazorpayBill(b)}
                            className="text-[11px] font-bold text-white bg-[#0c2340] hover:bg-[#13335c] px-3 py-1 rounded-xl transition-all shadow-xs flex items-center gap-1"
                          >
                            <span>⚡</span> Pay
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedBillModal(b)}
                          className="text-[11px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-2 py-1 rounded-xl transition-all"
                        >
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {residentBills.length === 0 && (
                  <tr>
                    <td colSpan="7" className="text-center py-8 text-slate-400 text-xs">
                      No billing records available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">💧</span>
                <h2 className="text-base font-bold text-slate-900">Water Conservation & Savings Feed</h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Actionable household habits to conserve city water and reduce monthly utility expenses
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-2xl flex items-center gap-3">
              <div>
                <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Conservation Score</div>
                <div className="text-lg font-black text-emerald-700">{waterScore} / 100</div>
              </div>
              <span className="text-2xl">🌱</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto py-3">
            {['All', 'Kitchen', 'Bathroom', 'Leak Detection', 'Appliances', 'Daily Habits'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveTipCategory(cat)}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                  activeTipCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
            {WATER_TIPS.filter((t) => activeTipCategory === 'All' || t.category === activeTipCategory).map((tip) => {
              const isApplied = appliedTips.includes(tip.id);
              return (
                <div
                  key={tip.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                    isApplied
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl">{tip.icon}</span>
                      <span className="bg-blue-100/80 text-blue-700 font-bold text-[9px] px-2 py-0.5 rounded-full">
                        {tip.savings}
                      </span>
                    </div>
                    <h3 className="text-xs font-bold text-slate-900">{tip.title}</h3>
                    <p className="text-[11px] text-slate-600 mt-1 line-clamp-3">{tip.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">{tip.difficulty}</span>
                    <button
                      onClick={() => toggleTip(tip.id)}
                      className={`text-xs font-bold px-3 py-1 rounded-xl transition-all flex items-center gap-1 ${
                        isApplied
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>{isApplied ? '✓ Applied' : '+ Mark as Habit'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {selectedBillModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-100">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Invoice Breakdown</h3>
                  <div className="text-xs font-mono text-slate-500 font-bold">
                    #{selectedBillModal.invoiceNumber}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedBillModal(null)}
                  className="text-slate-400 hover:text-slate-700 text-lg font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500">Resident Name</span>
                  <span className="font-bold text-slate-800">{selectedBillModal.residentName || selectedBillModal.household?.residentName || user?.fullName || 'Resident'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500">Flat / Unit</span>
                  <span className="font-semibold text-slate-800">Flat {selectedBillModal.household?.flatNumber || user?.flatNumber}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500">Billing Period Date</span>
                  <span className="font-semibold text-slate-800">{selectedBillModal.billDate}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500">Total Metered Volume</span>
                  <span className="font-bold text-blue-600">{selectedBillModal.totalConsumptionKl} kL ({Math.round(selectedBillModal.totalConsumptionKl * 1000)} L)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500">Tariff Plan - Base Slab Charges</span>
                  <span className="font-semibold text-slate-800">₹{selectedBillModal.baseCharges || selectedBillModal.waterCharges}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500">Tariff Plan - Excess Slab Charges</span>
                  <span className="font-semibold text-slate-800">₹{selectedBillModal.excessCharges || 0}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500">Shared Area Apportionment</span>
                  <span className="font-semibold text-slate-800">₹{selectedBillModal.sharedAreaAllocation || 0}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500">Fixed Community Fee</span>
                  <span className="font-semibold text-slate-800">₹{selectedBillModal.fixedCharges}</span>
                </div>
                <div className="flex justify-between py-2 bg-blue-50/60 px-3 rounded-xl">
                  <span className="font-bold text-blue-950 text-sm">Net Payable Amount</span>
                  <span className="font-black text-blue-700 text-base">₹{selectedBillModal.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => billingAPI.downloadInvoicePdf(selectedBillModal.id, selectedBillModal.invoiceNumber)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                >
                  <span>📥</span> Download PDF Invoice
                </button>
                <button
                  onClick={() => setSelectedBillModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {razorpayBill && (
          <RazorpayPaymentModal
            bill={razorpayBill}
            onClose={() => setRazorpayBill(null)}
            onSuccess={() => {
              setRazorpayBill(null);
              loadResidentDashboardData();
            }}
          />
        )}
      </div>
    );
  };

  const AdminDashboard = () => {
    const totalFlats = households.length;
    const activeMeters = households.filter((h) => h.meterNumber && h.meterStatus === 'ACTIVE').length;
    const totalBilled = bills.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
    const totalPaid = bills.filter((b) => b.status === 'PAID').reduce((acc, b) => acc + (b.totalAmount || 0), 0);
    const collectionPct = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0;

    return (
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Apartment Administration Panel</h1>
            <p className="text-sm text-slate-500">
              Community control center for water meters, billing cycles, tariffs, and bulk supply
            </p>
          </div>
          {apartments.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Active Apartment:</span>
              <select
                value={selectedApartment?.id || ''}
                onChange={(e) => {
                  const target = apartments.find((a) => a.id === parseInt(e.target.value));
                  if (target) handleSelectApartment(target);
                }}
                className="text-xs font-bold bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 shadow-xs"
              >
                {apartments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-400">Total Registered Flats</div>
            <div className="mt-2 text-2xl font-black text-slate-900">{totalFlats}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{selectedApartment?.name || 'Community'}</div>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-400">Active Water Meters</div>
            <div className="mt-2 text-2xl font-black text-blue-600">
              {activeMeters} <span className="text-xs font-bold text-slate-400">/ {totalFlats}</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {totalFlats > 0 ? `${Math.round((activeMeters / totalFlats) * 100)}% Coverage` : 'No flats'}
            </div>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-400">Active Cycle Status</div>
            <div className="mt-2 text-xl font-bold text-emerald-600">
              {activeCycle ? 'OPEN 🟢' : 'No Open Cycle'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {activeCycle ? activeCycle.name : 'Open cycle to bill'}
            </div>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-400">Billing Collection</div>
            <div className="mt-2 text-2xl font-black text-slate-900">{collectionPct}%</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              ₹{totalPaid.toFixed(0)} of ₹{totalBilled.toFixed(0)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-2">
          {[
            { id: 'comparison', label: '📊 Usage Comparison Chart', icon: '📊' },
            { id: 'readings', label: '📝 Meter Reading Upload', icon: '📝' },
            { id: 'cycles', label: '⚙️ Billing Cycle Controls', icon: '⚙️' },
            { id: 'tariffs', label: '💰 Tariff Rate Configuration', icon: '💰' },
            { id: 'purchases', label: '🚚 Bulk Water Procurement', icon: '🚚' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setAdminTab(tab.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                adminTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {adminTab === 'comparison' && (
          <div className="space-y-5 animate-fade-in-up">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="text-base font-bold text-slate-900">All-Household Usage Comparison</h2>
                  <p className="text-xs text-slate-500">
                    Benchmark consumption across all flats in {selectedApartment?.name}. Outliers exceeding 1.5x average highlighted in red.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Sort:</span>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800"
                  >
                    <option value="flat">By Flat Number</option>
                    <option value="high">Highest Usage First</option>
                    <option value="low">Lowest Usage First</option>
                  </select>
                </div>
              </div>

              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={adminComparisonData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="flat"
                      stroke="#94a3b8"
                      fontSize={11}
                      angle={-45}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis stroke="#94a3b8" fontSize={11} unit=" kL" tickLine={false} />
                    <Tooltip content={<CustomTooltipBar />} />
                    <ReferenceLine
                      y={communityAverageConsumption}
                      stroke="#f59e0b"
                      strokeDasharray="5 5"
                      label={{ value: `Avg ${communityAverageConsumption} kL`, fill: '#d97706', fontSize: 10 }}
                    />
                    <Bar dataKey="consumption" radius={[6, 6, 0, 0]}>
                      {adminComparisonData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.consumption > communityAverageConsumption * 1.5 ? '#ef4444' : '#2563eb'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-blue-600 inline-block" /> Standard Consumption
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-red-500 inline-block" /> High / Anomaly Outlier (&gt;1.5x Avg)
                  </span>
                </div>
                <div>
                  Community Flat Average: <strong>{communityAverageConsumption} kL</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {adminTab === 'readings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">📁</span>
                  <h2 className="text-base font-bold text-slate-900">Bulk Meter Readings CSV Upload</h2>
                </div>
                <p className="text-xs text-slate-500 mb-5">
                  Upload periodic or monthly batch readings for all flats in {selectedApartment?.name}.
                </p>

                <form onSubmit={handleBulkCsvUpload} className="space-y-4">
                  <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-3xl p-6 text-center transition-all bg-slate-50/50">
                    <input
                      type="file"
                      accept=".csv"
                      onChange={(e) => setUploadFile(e.target.files[0])}
                      className="hidden"
                      id="bulk-csv-input"
                    />
                    <label htmlFor="bulk-csv-input" className="cursor-pointer block space-y-2">
                      <span className="text-3xl block">📄</span>
                      <span className="text-xs font-bold text-blue-600 block">
                        {uploadFile ? uploadFile.name : 'Click to select meter readings CSV file'}
                      </span>
                      <span className="text-[11px] text-slate-400 block">
                        Format: flat_number, reading_date, current_reading
                      </span>
                    </label>
                  </div>

                  {uploadMessage && (
                    <div
                      className={`p-3 rounded-2xl text-xs font-bold ${
                        uploadMessage.type === 'success'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-red-50 text-red-800 border border-red-200'
                      }`}
                    >
                      {uploadMessage.text}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <a
                      href="data:text/csv;charset=utf-8,flat_number,reading_date,current_reading%0ASP-101,2026-09-01,135.5%0ASP-102,2026-09-01,142.0"
                      download="sample_meter_readings.csv"
                      className="text-xs font-bold text-slate-600 hover:text-slate-900 underline"
                    >
                      📥 Download Sample CSV
                    </a>
                    <button
                      type="submit"
                      disabled={!uploadFile || uploading}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-2xl shadow-sm transition-all"
                    >
                      {uploading ? 'Processing...' : 'Upload Readings CSV'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-400">
                Automatic duplicate reading check and statistical outlier detection enabled on bulk ingestion.
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">✏️</span>
                <h2 className="text-base font-bold text-slate-900">Manual Flat Meter Reading Entry</h2>
              </div>
              <p className="text-xs text-slate-500 mb-5">
                Log an individual daily or on-demand reading for a specific flat.
              </p>

              <form onSubmit={handleManualReadingSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Select Household / Flat</label>
                  <select
                    value={manualFlatId}
                    onChange={(e) => setManualFlatId(e.target.value)}
                    required
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  >
                    <option value="">-- Choose Flat --</option>
                    {households.map((h) => (
                      <option key={h.id} value={h.id}>
                        Flat {h.flatNumber} ({h.residentName || 'Unassigned'}) - Meter: {h.meterNumber || 'Unmetered'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Reading Date</label>
                    <input
                      type="date"
                      value={manualReadingDate}
                      onChange={(e) => setManualReadingDate(e.target.value)}
                      required
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Meter Reading (kL)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="e.g. 134.50"
                      value={manualReadingValue}
                      onChange={(e) => setManualReadingValue(e.target.value)}
                      required
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                  </div>
                </div>

                {manualMessage && (
                  <div
                    className={`p-3 rounded-2xl text-xs font-bold ${
                      manualMessage.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {manualMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={manualSubmitting || !manualFlatId || !manualReadingValue}
                  className="w-full py-2.5 bg-slate-900 hover:bg-black disabled:opacity-50 text-white text-xs font-bold rounded-2xl shadow-sm transition-all"
                >
                  {manualSubmitting ? 'Recording...' : 'Record Meter Reading'}
                </button>
              </form>
            </div>
          </div>
        )}

        {adminTab === 'cycles' && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Active Billing Cycle Control</h2>
                  <p className="text-xs text-slate-500">
                    Manage billing period states and trigger automated invoice calculations
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOpenCycleModal(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-2xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <span>➕</span> Open New Cycle
                  </button>
                </div>
              </div>

              {activeCycle ? (
                <div className="mt-5 p-5 rounded-3xl bg-blue-50/50 border border-blue-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="bg-blue-600 text-white text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full">
                        CURRENT ACTIVE CYCLE
                      </span>
                      <h3 className="text-base font-black text-slate-900">{activeCycle.name}</h3>
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5">
                      Dates: <strong>{activeCycle.startDate}</strong> through <strong>{activeCycle.endDate}</strong>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Flats eligible for billing: <strong>{households.length}</strong> | Invoices already calculated: <strong>{bills.length}</strong>
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-blue-200 text-xs">
                      <span className="font-bold text-slate-500">Mode:</span>
                      <select
                        value={generationMode}
                        onChange={(e) => setGenerationMode(e.target.value)}
                        className="font-bold text-blue-700 bg-transparent border-none outline-none"
                      >
                        <option value="TIERED_TARIFF">Tiered Tariff (Default)</option>
                        <option value="PROPORTIONAL_DISTRIBUTION">Proportional Pool</option>
                      </select>
                    </div>

                    <button
                      onClick={handleGenerateBills}
                      disabled={generatingBills}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl transition-all shadow-xs"
                    >
                      {generatingBills ? 'Calculating...' : '⚡ Generate All Invoices'}
                    </button>

                    <button
                      onClick={() => handleFinalizeCycle(activeCycle.id)}
                      className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-2xl transition-all shadow-xs"
                    >
                      🔒 Finalize Cycle
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5 p-8 text-center rounded-3xl bg-slate-50 border border-slate-100 text-slate-400 text-xs">
                  No billing cycle is currently open for {selectedApartment?.name}. Click &quot;Open New Cycle&quot; to begin.
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Cycle History & Archives</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-2 px-3">Cycle Name</th>
                      <th className="py-2 px-3">Start Date</th>
                      <th className="py-2 px-3">End Date</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cycles.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3 font-bold text-slate-800">{c.name}</td>
                        <td className="py-3 px-3 text-slate-600">{c.startDate}</td>
                        <td className="py-3 px-3 text-slate-600">{c.endDate}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              c.status === 'OPEN'
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.status === 'FINALIZED'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {adminTab === 'tariffs' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">⚙️</span>
                <h2 className="text-base font-bold text-slate-900">Tariff Plan Rate Configuration</h2>
              </div>
              <p className="text-xs text-slate-500 mb-5">
                Configures billing rates for <strong>{selectedApartment?.name}</strong>.
              </p>

              <form onSubmit={handleSaveTariff} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tariff Scheme Name</label>
                  <input
                    type="text"
                    value={tariff.name}
                    onChange={(e) => setTariff({ ...tariff, name: e.target.value })}
                    required
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Base Threshold (kL)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={tariff.baseThresholdKl}
                      onChange={(e) => setTariff({ ...tariff, baseThresholdKl: parseFloat(e.target.value) || 0 })}
                      required
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                    <span className="text-[10px] text-slate-400">e.g. First 10 kL</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Base Rate (₹ / kL)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={tariff.baseRate}
                      onChange={(e) => setTariff({ ...tariff, baseRate: parseFloat(e.target.value) || 0 })}
                      required
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                    <span className="text-[10px] text-slate-400">For base threshold</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Excess Rate (₹ / kL)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={tariff.excessRate}
                      onChange={(e) => setTariff({ ...tariff, excessRate: parseFloat(e.target.value) || 0 })}
                      required
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                    <span className="text-[10px] text-slate-400">Applied beyond threshold</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Fixed Fee (₹ / Flat)</label>
                    <input
                      type="number"
                      step="1"
                      value={tariff.fixedMaintenanceCharge}
                      onChange={(e) =>
                        setTariff({ ...tariff, fixedMaintenanceCharge: parseFloat(e.target.value) || 0 })
                      }
                      required
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                    <span className="text-[10px] text-slate-400">System & maintenance</span>
                  </div>
                </div>

                {tariffNotice && (
                  <div
                    className={`p-3 rounded-2xl text-xs font-bold ${
                      tariffNotice.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {tariffNotice.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingTariff}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-2xl shadow-sm transition-all"
                >
                  {savingTariff ? 'Saving Tariff...' : 'Update Tariff Rates'}
                </button>
              </form>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">🧮</span>
                  <h2 className="text-base font-bold text-slate-900">Live Tariff Simulator</h2>
                </div>
                <p className="text-xs text-slate-500 mb-5">
                  Drag slider to test how proposed rates calculate for a household.
                </p>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                      <span>Simulated Consumption:</span>
                      <span className="text-blue-600 font-extrabold">{simUsage} kL</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="30"
                      step="0.5"
                      value={simUsage}
                      onChange={(e) => setSimUsage(parseFloat(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Tariff Plan - Base Slab ({simulatedBillResult.baseKl} kL @ ₹{tariff.baseRate}):</span>
                      <span className="font-semibold text-slate-800">₹{simulatedBillResult.baseChg}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Tariff Plan - Excess Slab ({simulatedBillResult.excessKl} kL @ ₹{tariff.excessRate}):</span>
                      <span className="font-semibold text-slate-800">₹{simulatedBillResult.excessChg}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Fixed Maintenance Charge:</span>
                      <span className="font-semibold text-slate-800">₹{simulatedBillResult.fixedChg}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm font-black">
                      <span className="text-slate-900">Estimated Total Bill:</span>
                      <span className="text-blue-600 text-lg">₹{simulatedBillResult.total}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 pt-4 border-t border-slate-100 mt-4">
                Shared area common supply costs are distributed separately during monthly cycle bill generation.
              </div>
            </div>
          </div>
        )}

        {adminTab === 'purchases' && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-semibold text-slate-400">Total Water Procured</div>
                <div className="text-2xl font-black text-blue-600 mt-1">
                  {procurementSummary?.totalVolumeKl || 0} <span className="text-xs text-slate-400">kL</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  ~{Math.round((procurementSummary?.totalVolumeKl || 0) * 1000)} Litres
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-semibold text-slate-400">Total Bulk Procurement Spend</div>
                <div className="text-2xl font-black text-slate-900 mt-1">
                  ₹{(procurementSummary?.totalCost || 0).toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Tankers & municipal bills</div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-semibold text-slate-400">Effective Cost per kL</div>
                <div className="text-2xl font-black text-emerald-600 mt-1">
                  ₹{procurementSummary?.averageCostPerKl ? procurementSummary.averageCostPerKl.toFixed(2) : '0.00'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Weighted bulk procurement cost</div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">🚚</span>
                <h2 className="text-base font-bold text-slate-900">Log Bulk Water Procurement</h2>
              </div>
              <p className="text-xs text-slate-500 mb-5">
                Record external tanker delivery or municipal supply invoice for shared community distribution.
              </p>

              <form onSubmit={handleSavePurchase} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vendor / Supplier</label>
                  <input
                    type="text"
                    placeholder="e.g. Kaveri Water Tankers"
                    value={newPurchase.vendorName}
                    onChange={(e) => setNewPurchase({ ...newPurchase, vendorName: e.target.value })}
                    required
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Supply Source Type</label>
                  <select
                    value={newPurchase.sourceType}
                    onChange={(e) => setNewPurchase({ ...newPurchase, sourceType: e.target.value })}
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  >
                    <option value="TANKER">Commercial Water Tanker</option>
                    <option value="MUNICIPAL">Municipal Water Board (BWSSB)</option>
                    <option value="BOREWELL_COMMERCIAL">Commercial Borewell Supply</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Volume (kL)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 12.0"
                    value={newPurchase.volumeKl}
                    onChange={(e) => setNewPurchase({ ...newPurchase, volumeKl: e.target.value })}
                    required
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Cost (₹)</label>
                  <input
                    type="number"
                    step="1"
                    placeholder="e.g. 1200"
                    value={newPurchase.totalCost}
                    onChange={(e) => setNewPurchase({ ...newPurchase, totalCost: e.target.value })}
                    required
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Challan / Receipt #</label>
                  <input
                    type="text"
                    placeholder="e.g. CH-2026-901"
                    value={newPurchase.challanNumber}
                    onChange={(e) => setNewPurchase({ ...newPurchase, challanNumber: e.target.value })}
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={newPurchase.purchaseDate}
                    onChange={(e) => setNewPurchase({ ...newPurchase, purchaseDate: e.target.value })}
                    required
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>

                <div className="md:col-span-3 flex items-center justify-between pt-2">
                  {purchaseNotice && (
                    <span
                      className={`text-xs font-bold ${
                        purchaseNotice.type === 'success' ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {purchaseNotice.text}
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={savingPurchase}
                    className="ml-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-2xl shadow-sm transition-all"
                  >
                    {savingPurchase ? 'Saving...' : 'Record Bulk Purchase'}
                  </button>
                </div>
              </form>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Recent Procurement Records</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Vendor</th>
                      <th className="py-2 px-3">Source</th>
                      <th className="py-2 px-3">Volume</th>
                      <th className="py-2 px-3">Cost</th>
                      <th className="py-2 px-3">Unit Cost</th>
                      <th className="py-2 px-3">Challan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {purchases.slice(0, 5).map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3 text-slate-600">{p.purchaseDate}</td>
                        <td className="py-3 px-3 font-bold text-slate-800">{p.vendorName}</td>
                        <td className="py-3 px-3 text-slate-500">{p.sourceType}</td>
                        <td className="py-3 px-3 font-bold text-blue-600">{p.volumeKl} kL</td>
                        <td className="py-3 px-3 font-black text-slate-900">₹{p.totalCost}</td>
                        <td className="py-3 px-3 text-emerald-600 font-bold">
                          ₹{(p.totalCost / (p.volumeKl || 1)).toFixed(2)}/kL
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-400">{p.challanNumber || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {openCycleModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-100">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Open New Billing Cycle</h3>
                <button
                  onClick={() => setOpenCycleModal(false)}
                  className="text-slate-400 hover:text-slate-700 text-lg font-bold"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleOpenCycle} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cycle Name / Label</label>
                  <input
                    type="text"
                    placeholder="e.g. October 2026 Cycle"
                    value={newCycleData.name}
                    onChange={(e) => setNewCycleData({ ...newCycleData, name: e.target.value })}
                    required
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={newCycleData.startDate}
                      onChange={(e) => setNewCycleData({ ...newCycleData, startDate: e.target.value })}
                      required
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">End Date</label>
                    <input
                      type="date"
                      value={newCycleData.endDate}
                      onChange={(e) => setNewCycleData({ ...newCycleData, endDate: e.target.value })}
                      required
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOpenCycleModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-sm"
                  >
                    Open Cycle
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  return user?.role === 'ADMIN' ? <AdminDashboard /> : <ResidentDashboard />;
};

export default Dashboard;
