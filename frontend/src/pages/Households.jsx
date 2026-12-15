import React, { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API, { apartmentAPI, householdAPI } from '../services/api';
import exportToCsv from '../utils/csvExport';

const Households = () => {
  const { user } = useAuth();
  const isPendingVerification = user?.role === 'ADMIN' && user?.status === 'PENDING_VERIFICATION';

  if (user?.role === 'PLATFORM_ADMIN') {
    return <Navigate to="/platform-admin/communities" replace />;
  }
  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState(null);
  const [households, setHouseholds] = useState([]);
  const [viewLimit, setViewLimit] = useState(4);
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);

  useEffect(() => {
    setViewLimit(4);
    setShowSelectedOnly(false);
  }, [selectedApartment]);

  const [aptName, setAptName] = useState('');
  const [aptAddress, setAptAddress] = useState('');
  const [aptTotalFlats, setAptTotalFlats] = useState('');

  const [flatNumber, setFlatNumber] = useState('');
  const [flatSize, setFlatSize] = useState('');
  const [occupancy, setOccupancy] = useState('2');

  const [selectedHousehold, setSelectedHousehold] = useState(null);
  const [residentUsername, setResidentUsername] = useState('');
  
  const [meterNumber, setMeterNumber] = useState('');
  const [meterStatus, setMeterStatus] = useState('ACTIVE');
  const [initReading, setInitReading] = useState('0');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [resName, setResName] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resApartmentName, setResApartmentName] = useState('');
  const [resFlatNumber, setResFlatNumber] = useState('');
  const [resMeterNumber, setResMeterNumber] = useState('');
  const [resPassword, setResPassword] = useState('');

  const [issuedCredentials, setIssuedCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchApartments();
  }, []);

  useEffect(() => {
    if (selectedApartment) {
      fetchHouseholds(selectedApartment.id);
    }
  }, [selectedApartment]);

  const fetchApartments = async () => {
    try {
      const res = await apartmentAPI.getAll();
      setApartments(res.data);
      if (res.data.length > 0 && !selectedApartment) {
        setSelectedApartment(res.data[0]);
      }
    } catch (err) {
      setError('Failed to load apartments');
    }
  };

  const fetchHouseholds = async (aptId) => {
    try {
      const res = await householdAPI.getByApartment(aptId);
      setHouseholds(res.data);
    } catch (err) {
      setError('Failed to load households');
    }
  };

  const handleCreateApartment = async (e) => {
    e.preventDefault();
    if (isPendingVerification) {
      setError('Account verification required. Please verify your community admin account before registering apartments.');
      return;
    }
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await apartmentAPI.create({
        name: aptName,
        address: aptAddress,
        totalFlats: parseInt(aptTotalFlats),
      });
      setSuccess('Apartment created successfully!');
      setAptName('');
      setAptAddress('');
      setAptTotalFlats('');
      fetchApartments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create apartment');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHousehold = async (e) => {
    e.preventDefault();
    if (isPendingVerification) {
      setError('Account verification required. Please verify your community admin account before registering households.');
      return;
    }
    if (!selectedApartment) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await householdAPI.create(selectedApartment.id, {
        flatNumber,
        flatSizeSqft: parseFloat(flatSize),
        occupancyCount: parseInt(occupancy),
      });
      setSuccess('Household created successfully!');
      setFlatNumber('');
      setFlatSize('');
      fetchHouseholds(selectedApartment.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create household');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignResident = async (e) => {
    e.preventDefault();
    if (!selectedHousehold) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await householdAPI.assignResident(selectedHousehold.id, residentUsername);
      setSuccess('Resident assigned successfully!');
      setResidentUsername('');
      setSelectedHousehold(null);
      fetchHouseholds(selectedApartment.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign resident');
    } finally {
      setLoading(false);
    }
  };

  const handleConfigureMeter = async (e) => {
    e.preventDefault();
    if (!selectedHousehold) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await householdAPI.configureMeter(selectedHousehold.id, {
        meterNumber,
        meterStatus,
        initialMeterReading: parseFloat(initReading),
      });
      setSuccess('Meter configured successfully!');
      setMeterNumber('');
      setSelectedHousehold(null);
      fetchHouseholds(selectedApartment.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to configure meter');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterResident = async (e) => {
    e.preventDefault();
    if (isPendingVerification) {
      setError('Account verification required. Please verify your community admin account before onboarding residents.');
      return;
    }
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const response = await API.post('/admin/onboard-resident', {
        name: resName,
        email: resEmail.trim() || undefined,
        apartmentName: resApartmentName,
        flatNumber: resFlatNumber,
        meterNumber: resMeterNumber,
        password: resPassword,
      });

      setIssuedCredentials({
        fullName: response.data.fullName || resName,
        username: response.data.username || resName,
        email: response.data.email,
        password: resPassword,
        apartmentName: resApartmentName,
        flatNumber: resFlatNumber,
        meterNumber: resMeterNumber,
      });

      setSuccess(`Resident "${response.data.fullName}" registered successfully! Login credentials generated.`);
      setResName('');
      setResEmail('');
      setResApartmentName('');
      setResFlatNumber('');
      setResMeterNumber('');
      setResPassword('');
      fetchApartments();
      if (selectedApartment) {
        fetchHouseholds(selectedApartment.id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to onboard resident');
    } finally {
      setLoading(false);
    }
  };

  const copyCredentials = () => {
    if (!issuedCredentials) return;
    const msg = `💧 *HydroTrack Resident Credentials*
Hello ${issuedCredentials.fullName},
Your water monitoring resident account has been created!

🔑 *Login Details:*
• Username: ${issuedCredentials.username}
• Password: ${issuedCredentials.password}
• Email: ${issuedCredentials.email}
• Apartment: ${issuedCredentials.apartmentName}
• Flat: ${issuedCredentials.flatNumber}
• Meter Number: ${issuedCredentials.meterNumber}

🌐 Access your portal: ${window.location.origin}/login`;

    navigator.clipboard.writeText(msg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleExportCsv = () => {
    if (!households || households.length === 0) {
      alert('No households available to export.');
      return;
    }
    const aptNameStr = selectedApartment?.name || 'Community';
    const filename = `${aptNameStr.replace(/[^a-zA-Z0-9_-]/g, '_')}_Residents_Directory_${new Date().toISOString().split('T')[0]}.csv`;

    const headers = [
      'Flat Number',
      'Flat Size (Sq.Ft)',
      'Occupancy Count',
      'Resident Name',
      'Resident Username',
      'Resident Email',
      'Resident Status',
      'Meter Number',
      'Meter Status'
    ];

    const data = households.map((h) => [
      h.flatNumber || '',
      h.flatSizeSqft != null ? h.flatSizeSqft : '',
      h.occupancyCount != null ? h.occupancyCount : '',
      h.residentName || 'Unassigned',
      h.residentUsername || '',
      h.residentEmail || '',
      h.residentStatus ? (h.residentStatus === 'ACTIVE' ? 'Active' : 'Inactive') : (h.residentName ? 'Active' : 'Unassigned'),
      h.meterNumber || 'None',
      h.meterStatus || 'N/A'
    ]);

    exportToCsv(filename, headers, data);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Apartment & Household Onboarding</h1>
        <p className="text-sm text-slate-500">Register buildings, add flats, assign residents, and configure water meters.</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600 border border-red-100">
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-600 border border-emerald-100">
          ✅ {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
        {}
        <div className="space-y-6">
      {isPendingVerification && (
        <div className="rounded-3xl bg-amber-500/10 border border-amber-500/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-amber-900 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="text-3xl">⚠️</span>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-900">
                Community Administrator Verification Required
              </h3>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                Your Community Admin account is pending verification. Please verify your account with your 6-digit email OTP code before you can create apartments, households, or onboard residents.
              </p>
            </div>
          </div>
          <Link
            to="/verify-admin"
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl text-xs font-bold transition-all shadow-sm shrink-0 text-center"
          >
            Verify Admin Account →
          </Link>
        </div>
      )}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm h-[270px] flex flex-col">
            <h2 className="text-sm font-bold text-slate-900 mb-2">Apartment Communities</h2>
            <div className="space-y-1.5 flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {apartments.map((apt) => (
                <button
                  key={apt.id}
                  onClick={() => {
                    setSelectedApartment(apt);
                    setSelectedHousehold(null);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs font-medium transition-all ${
                    selectedApartment?.id === apt.id
                      ? 'border-blue-500 bg-blue-50/50 text-blue-700'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-semibold">{apt.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{apt.address}</div>
                  <div className="text-[10px] text-blue-600 mt-1 font-semibold">Total Flats: {apt.totalFlats}</div>
                </button>
              ))}
              {apartments.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-4">No apartments registered yet.</div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm h-[270px] flex flex-col justify-between">
            <h2 className="text-sm font-bold text-slate-900 mb-1">Onboard New Apartment</h2>
            <form onSubmit={handleCreateApartment} className="space-y-2 flex-1 flex flex-col justify-between">
              <div className="space-y-1 flex-1 overflow-y-auto pr-0.5 custom-scrollbar">
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Name</label>
                  <input
                    type="text"
                    required
                    value={aptName}
                    onChange={(e) => setAptName(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="Green Meadows Phase 1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Address</label>
                  <input
                    type="text"
                    required
                    value={aptAddress}
                    onChange={(e) => setAptAddress(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="Whitefield, Bengaluru"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Total Flats</label>
                  <input
                    type="number"
                    required
                    value={aptTotalFlats}
                    onChange={(e) => setAptTotalFlats(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="24"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded py-1.5 text-xs font-bold transition-colors mt-2 shrink-0"
              >
                Create Apartment
              </button>
            </form>
          </div>
        </div>

        {}
        <div className="space-y-6">
          {selectedApartment ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col h-[270px]">
              <div className="flex flex-col gap-0.5 mb-2 pb-1 border-b border-slate-100 shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 leading-none">Households</h2>
                    <div className="text-[9px] text-slate-400 font-semibold">{selectedApartment.name}</div>
                  </div>
                  <button
                    onClick={handleExportCsv}
                    className="text-[9px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded flex items-center gap-1 transition-colors border border-slate-200"
                    title="Export Residents Directory to CSV"
                  >
                    <span>📥</span> Export CSV
                  </button>
                </div>
                {selectedHousehold && (
                  <div className="flex items-center mt-1">
                    <button
                      onClick={() => setShowSelectedOnly(!showSelectedOnly)}
                      className={`text-[9px] font-semibold px-2 py-0.5 rounded-full border transition-all ${
                        showSelectedOnly
                          ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {showSelectedOnly ? '👀 Showing Selected Flat' : '🔍 Filter Selected Flat'}
                    </button>
                  </div>
                )}
              </div>

              {}
              <div className="space-y-1.5 overflow-y-auto pr-1 flex-1 custom-scrollbar">
                {(() => {
                  let filtered = households;
                  if (showSelectedOnly && selectedHousehold) {
                    filtered = households.filter(h => h.id === selectedHousehold.id);
                  }
                  
                  const displayed = filtered.slice(0, viewLimit);
                  
                  return (
                    <>
                      {displayed.map((h) => (
                        <div
                          key={h.id}
                          className={`p-2.5 rounded-lg border text-xs transition-all ${
                            selectedHousehold?.id === h.id
                              ? 'border-blue-500 bg-blue-50/20'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="flex justify-between font-semibold">
                            <span>Flat: {h.flatNumber}</span>
                            <span className="text-[9px] text-slate-400">{h.flatSizeSqft} Sq.Ft</span>
                          </div>
                          <div className="text-[9px] text-slate-500 mt-0.5">Occupants: {h.occupancyCount}</div>
                          {h.residentName ? (
                            <div className="text-[9px] text-blue-600 font-bold mt-0.5 flex items-center justify-between">
                              <span className="truncate pr-1">Resident: {h.residentName}</span>
                              <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${
                                h.residentStatus === 'ACTIVE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}>
                                {h.residentStatus === 'ACTIVE' ? '🟢 Active' : '🔴 Inactive'}
                              </span>
                            </div>
                          ) : (
                            <div className="text-[9px] text-slate-400 font-medium mt-0.5 flex items-center justify-between">
                              <span>Resident: Vacant</span>
                              <span className="text-[8px] font-semibold px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-500 shrink-0">
                                ⚪ Unassigned
                              </span>
                            </div>
                          )}
                          
                          <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap gap-1">
                            <span className={`text-[8px] font-bold px-1 py-0.5 rounded ${
                              h.meterNumber ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {h.meterNumber ? `Meter: ${h.meterNumber}` : 'No Meter'}
                            </span>
                            {h.meterNumber && (
                              <span className={`text-[8px] font-bold px-1 py-0.5 rounded ${
                                h.meterStatus === 'ACTIVE' ? 'bg-blue-50 text-blue-700' : 'bg-red-50 text-red-700'
                              }`}>
                                {h.meterStatus}
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex gap-2">
                            <button
                              onClick={() => setSelectedHousehold(h)}
                              className={`text-[9px] px-2 py-0.5 rounded font-semibold transition-colors ${
                                selectedHousehold?.id === h.id
                                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              }`}
                            >
                              Manage
                            </button>
                          </div>
                        </div>
                      ))}
                      {filtered.length === 0 && (
                        <div className="text-[10px] text-slate-400 text-center py-6">No matching households.</div>
                      )}
                    </>
                  );
                })()}
              </div>

              {}
              {households.length > 4 && !showSelectedOnly && (
                <div className="mt-1 pt-1 border-t border-slate-100 flex justify-center shrink-0">
                  {viewLimit < households.length ? (
                    <button
                      onClick={() => setViewLimit(households.length)}
                      className="text-[9px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                    >
                      📂 View More ({households.length - viewLimit} more)
                    </button>
                  ) : (
                    <button
                      onClick={() => setViewLimit(4)}
                      className="text-[9px] font-bold text-slate-500 hover:text-slate-600 flex items-center gap-1"
                    >
                      📁 Show Less
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center text-slate-400 h-[270px] flex items-center justify-center text-xs">
              Select or create an apartment community to view flat directories.
            </div>
          )}

          {}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm h-[270px] flex flex-col justify-between">
            <h2 className="text-sm font-bold text-slate-900 mb-1">Register Resident</h2>
            <form onSubmit={handleRegisterResident} className="space-y-2 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5 flex-1 overflow-y-auto pr-0.5 custom-scrollbar">
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Resident Full Name</label>
                  <input
                    type="text"
                    required
                    value={resName}
                    onChange={(e) => setResName(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="e.g. John Doe"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Resident Email (Optional)</label>
                  <input
                    type="email"
                    value={resEmail}
                    onChange={(e) => setResEmail(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="resident@example.com"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Community / Apartment Name</label>
                  <input
                    type="text"
                    required
                    value={resApartmentName}
                    onChange={(e) => setResApartmentName(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="e.g. Green Meadows Phase 1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">House / Flat Number</label>
                  <input
                    type="text"
                    required
                    value={resFlatNumber}
                    onChange={(e) => setResFlatNumber(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="e.g. SP-101"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Water Meter Number</label>
                  <input
                    type="text"
                    required
                    value={resMeterNumber}
                    onChange={(e) => setResMeterNumber(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="e.g. MTR-SP-101"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500">Password Set by Admin</label>
                  <input
                    type="password"
                    required
                    value={resPassword}
                    onChange={(e) => setResPassword(e.target.value)}
                    className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                    placeholder="Min 6 characters"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded py-1.5 text-xs font-bold transition-colors mt-2 shrink-0"
              >
                Register Resident
              </button>
            </form>
          </div>
        </div>

        {}
        <div className="space-y-6">
          {selectedApartment ? (
            <>
              {}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm h-[270px] flex flex-col justify-between">
                <h2 className="text-sm font-bold text-slate-900 mb-1">Add Household</h2>
                <form onSubmit={handleCreateHousehold} className="space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1 flex-1 overflow-y-auto pr-0.5 custom-scrollbar">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500">Flat Number</label>
                      <input
                        type="text"
                        required
                        value={flatNumber}
                        onChange={(e) => setFlatNumber(e.target.value)}
                        className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                        placeholder="A-101"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500">Flat Size (Sq.Ft)</label>
                      <input
                        type="number"
                        required
                        value={flatSize}
                        onChange={(e) => setFlatSize(e.target.value)}
                        className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                        placeholder="1200"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500">Occupancy Count</label>
                      <input
                        type="number"
                        required
                        value={occupancy}
                        onChange={(e) => setOccupancy(e.target.value)}
                        className="mt-0.5 block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                        placeholder="3"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded py-1.5 text-xs font-bold transition-colors mt-2 shrink-0"
                  >
                    Add Household
                  </button>
                </form>
              </div>

              {}
              {selectedHousehold ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50/10 p-4 shadow-sm h-[270px] flex flex-col overflow-y-auto custom-scrollbar space-y-3 animate-fade-in-up">
                  <div className="flex justify-between items-center shrink-0">
                    <h2 className="text-xs font-bold text-blue-950">Manage Flat {selectedHousehold.flatNumber}</h2>
                    <button
                      onClick={() => setSelectedHousehold(null)}
                      className="text-[10px] text-slate-400 hover:text-slate-600 font-bold"
                    >
                      Cancel
                    </button>
                  </div>

                  {}
                  <form onSubmit={handleAssignResident} className="space-y-1.5 pt-1.5 border-t border-slate-100 shrink-0">
                    <h3 className="text-[10px] font-bold text-slate-700">Assign Resident User</h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={residentUsername}
                        onChange={(e) => setResidentUsername(e.target.value)}
                        className="block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                        placeholder="Resident's username"
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 rounded text-xs font-bold transition-colors shrink-0"
                      >
                        Assign
                      </button>
                    </div>
                  </form>

                  {}
                  <form onSubmit={handleConfigureMeter} className="space-y-1.5 pt-2 border-t border-slate-100 flex-1 flex flex-col justify-between">
                    <h3 className="text-[10px] font-bold text-slate-700 shrink-0">Configure Water Meter</h3>
                    <div className="space-y-1.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <input
                          type="text"
                          required
                          value={meterNumber}
                          onChange={(e) => setMeterNumber(e.target.value)}
                          className="block w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                          placeholder="Meter Serial Number"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            required
                            value={initReading}
                            onChange={(e) => setInitReading(e.target.value)}
                            className="block w-full rounded border border-slate-350 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                            placeholder="Initial Reading"
                          />
                          <select
                            value={meterStatus}
                            onChange={(e) => setMeterStatus(e.target.value)}
                            className="block w-full rounded border border-slate-350 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none bg-white"
                          >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="INACTIVE">INACTIVE</option>
                            <option value="FAULTY">FAULTY</option>
                          </select>
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded py-1.5 text-xs font-bold transition-colors mt-2 shrink-0"
                      >
                        Configure Meter
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-400 h-[270px] flex flex-col items-center justify-center space-y-2">
                  <span className="text-2xl">⚙️</span>
                  <div className="text-xs font-bold text-slate-500">Manage Flat Options</div>
                  <p className="text-[10px] text-slate-400 max-w-[200px] leading-normal font-medium">
                    Select a household card from the list on the left and click "Manage" to configure its meter or assign a resident user.
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-400 h-[270px] flex flex-col items-center justify-center space-y-2">
                <span className="text-xl">🏠</span>
                <div className="text-xs font-bold text-slate-500">Add Household</div>
                <p className="text-[10px] text-slate-400 max-w-[180px] leading-normal">
                  Please select or onboard an apartment community to start adding flat numbers.
                </p>
              </div>
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-400 h-[270px] flex flex-col items-center justify-center space-y-2">
                <span className="text-xl">⚙️</span>
                <div className="text-xs font-bold text-slate-500">Manage Household</div>
                <p className="text-[10px] text-slate-400 max-w-[180px] leading-normal">
                  Please select or onboard an apartment community to access flat options.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {}
      {issuedCredentials && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🎉</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Resident Credentials Generated</h3>
                  <p className="text-xs text-slate-500">Share these login details with the resident</p>
                </div>
              </div>
              <button
                onClick={() => setIssuedCredentials(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 space-y-2.5 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-200/50">
                <span className="font-semibold text-slate-500">Resident Full Name</span>
                <span className="font-bold text-slate-800">{issuedCredentials.fullName}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/50">
                <span className="font-semibold text-slate-500">Login Username</span>
                <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {issuedCredentials.username}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/50">
                <span className="font-semibold text-slate-500">Assigned Password</span>
                <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                  {issuedCredentials.password}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/50">
                <span className="font-semibold text-slate-500">Registered Email</span>
                <span className="font-semibold text-slate-700">{issuedCredentials.email}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/50">
                <span className="font-semibold text-slate-500">Apartment & Flat</span>
                <span className="font-bold text-slate-800">
                  {issuedCredentials.apartmentName} — Flat {issuedCredentials.flatNumber}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="font-semibold text-slate-500">Water Meter Serial</span>
                <span className="font-mono font-bold text-slate-700">{issuedCredentials.meterNumber}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={copyCredentials}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <span>{copied ? '✅' : '📋'}</span>
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Resident Welcome Message'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIssuedCredentials(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Households;
