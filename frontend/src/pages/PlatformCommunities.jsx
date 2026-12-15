import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apartmentAPI, platformAdminAPI, householdAPI, billingAPI, purchasesAPI } from '../services/api';
import exportToCsv from '../utils/csvExport';

const PlatformCommunities = () => {
  const [apartments, setApartments] = useState([]);
  const [communityAdmins, setCommunityAdmins] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form: Onboard New Community
  const [newCommunity, setNewCommunity] = useState({
    name: '',
    address: '',
    totalFlats: 30,
  });
  const [creatingCommunity, setCreatingCommunity] = useState(false);

  // Form: Register Community Admin
  const [newAdmin, setNewAdmin] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    apartmentId: '',
  });
  const [registeringAdmin, setRegisteringAdmin] = useState(false);

  // Form: Quick Assign Admin
  const [assignAdminId, setAssignAdminId] = useState('');
  const [assigningAdmin, setAssigningAdmin] = useState(false);

  // Issued Credentials Receipt State
  const [issuedReceipt, setIssuedReceipt] = useState(null);
  const [copied, setCopied] = useState(false);

  // Read-only Community Oversight States
  const [activeTab, setActiveTab] = useState('RESIDENTS');
  const [communityHouseholds, setCommunityHouseholds] = useState([]);
  const [communityBills, setCommunityBills] = useState([]);
  const [communityPurchases, setCommunityPurchases] = useState([]);
  const [purchasesSummary, setPurchasesSummary] = useState(null);
  const [oversightLoading, setOversightLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBillForView, setSelectedBillForView] = useState(null);

  const loadCommunityOversight = async (aptId) => {
    if (!aptId) return;
    try {
      setOversightLoading(true);
      const [hhRes, billsRes, purchasesRes, summaryRes] = await Promise.allSettled([
        householdAPI.getByApartment(aptId),
        billingAPI.getApartmentBills(aptId),
        purchasesAPI.getAll(aptId),
        purchasesAPI.getSummary(aptId),
      ]);
      setCommunityHouseholds(hhRes.status === 'fulfilled' ? hhRes.value.data || [] : []);
      setCommunityBills(billsRes.status === 'fulfilled' ? billsRes.value.data || [] : []);
      setCommunityPurchases(purchasesRes.status === 'fulfilled' ? purchasesRes.value.data || [] : []);
      setPurchasesSummary(summaryRes.status === 'fulfilled' ? summaryRes.value.data : null);
    } catch (err) {
      console.error('Failed to load community oversight data:', err);
    } finally {
      setOversightLoading(false);
    }
  };

  useEffect(() => {
    if (selectedApartment?.id) {
      loadCommunityOversight(selectedApartment.id);
    }
  }, [selectedApartment?.id]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [aptsRes, adminsRes] = await Promise.all([
        apartmentAPI.getAll(),
        platformAdminAPI.getCommunityAdmins(),
      ]);

      const aptList = aptsRes.data || [];
      const adminList = adminsRes.data || [];

      setApartments(aptList);
      setCommunityAdmins(adminList);

      if (aptList.length > 0 && !selectedApartment) {
        setSelectedApartment(aptList[0]);
        setNewAdmin((prev) => ({ ...prev, apartmentId: aptList[0].id }));
      }
    } catch (err) {
      console.error('Failed to load communities or admins:', err);
      setError('Failed to load communities data. Please ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectApartment = (apt) => {
    setSelectedApartment(apt);
    setNewAdmin((prev) => ({ ...prev, apartmentId: apt.id }));
    setError('');
    setSuccess('');
    setIssuedReceipt(null);
  };

  // Find the community admin assigned to the selected apartment
  const getAssignedAdminForApartment = (aptId) => {
    if (!aptId) return null;
    return communityAdmins.find((admin) => admin.apartmentId === aptId) || null;
  };

  // Onboard New Community (Apartment)
  const handleOnboardCommunity = async (e) => {
    e.preventDefault();
    if (!newCommunity.name.trim() || !newCommunity.address.trim()) {
      setError('Please provide community name and address');
      return;
    }

    try {
      setCreatingCommunity(true);
      setError('');
      setSuccess('');
      const res = await apartmentAPI.create({
        name: newCommunity.name.trim(),
        address: newCommunity.address.trim(),
        totalFlats: Number(newCommunity.totalFlats) || 1,
      });

      setSuccess(`Community "${newCommunity.name}" onboarded successfully!`);
      setNewCommunity({ name: '', address: '', totalFlats: 30 });
      await loadData();
      if (res.data) {
        setSelectedApartment(res.data);
        setNewAdmin((prev) => ({ ...prev, apartmentId: res.data.id }));
      }
    } catch (err) {
      console.error('Failed to onboard community:', err);
      setError(err.response?.data?.message || 'Failed to onboard community');
    } finally {
      setCreatingCommunity(false);
    }
  };

  // Register Community Admin
  const handleRegisterCommunityAdmin = async (e) => {
    e.preventDefault();
    if (!newAdmin.fullName.trim() || !newAdmin.username.trim() || !newAdmin.email.trim() || !newAdmin.password) {
      setError('All fields are required to register a community administrator');
      return;
    }

    try {
      setRegisteringAdmin(true);
      setError('');
      setSuccess('');

      const payload = {
        fullName: newAdmin.fullName.trim(),
        username: newAdmin.username.trim(),
        email: newAdmin.email.trim(),
        password: newAdmin.password,
        assignType: newAdmin.apartmentId ? 'EXISTING' : 'NEW',
        apartmentId: newAdmin.apartmentId ? Number(newAdmin.apartmentId) : null,
      };

      const res = await platformAdminAPI.createCommunityAdmin(payload);
      const created = res.data;

      // Show credentials receipt
      setIssuedReceipt({
        fullName: created.fullName,
        username: created.username,
        email: created.email,
        password: newAdmin.password,
        apartmentName: created.apartmentName || (selectedApartment?.name || 'Assigned Society'),
      });

      setSuccess(`Community Admin @${created.username} registered successfully!`);
      setNewAdmin({
        fullName: '',
        username: '',
        email: '',
        password: '',
        apartmentId: selectedApartment?.id || '',
      });

      await loadData();
    } catch (err) {
      console.error('Failed to register community admin:', err);
      setError(err.response?.data?.message || 'Failed to register community administrator');
    } finally {
      setRegisteringAdmin(false);
    }
  };

  // Quick Assign Existing Admin to Selected Apartment
  const handleAssignAdminToApartment = async (e) => {
    e.preventDefault();
    if (!assignAdminId || !selectedApartment) {
      setError('Please select an administrator to assign');
      return;
    }

    try {
      setAssigningAdmin(true);
      setError('');
      setSuccess('');

      const adminToAssign = communityAdmins.find((a) => a.id === Number(assignAdminId));
      if (!adminToAssign) return;

      await platformAdminAPI.updateCommunityAdmin(adminToAssign.id, {
        fullName: adminToAssign.fullName,
        email: adminToAssign.email,
        apartmentId: selectedApartment.id,
        status: adminToAssign.status || 'ACTIVE',
      });

      setSuccess(`Administrator @${adminToAssign.username} assigned to ${selectedApartment.name}!`);
      setAssignAdminId('');
      await loadData();
    } catch (err) {
      console.error('Failed to assign admin:', err);
      setError(err.response?.data?.message || 'Failed to assign administrator');
    } finally {
      setAssigningAdmin(false);
    }
  };

  // Toggle Admin Status
  const handleToggleAdminStatus = async (admin) => {
    const newStatus = admin.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await platformAdminAPI.updateStatus(admin.id, newStatus);
      setSuccess(`Admin @${admin.username} status updated to ${newStatus}`);
      await loadData();
    } catch (err) {
      console.error('Failed to update status:', err);
      setError('Failed to update administrator status');
    }
  };

  const handleCopyReceipt = () => {
    if (!issuedReceipt) return;
    const text = `Community Admin Credentials\nName: ${issuedReceipt.fullName}\nUsername: ${issuedReceipt.username}\nEmail: ${issuedReceipt.email}\nPassword: ${issuedReceipt.password}\nCommunity: ${issuedReceipt.apartmentName}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const selectedAdmin = selectedApartment ? getAssignedAdminForApartment(selectedApartment.id) : null;

  // Filtered lists for oversight
  const filteredHouseholds = communityHouseholds.filter((h) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (h.flatNumber && h.flatNumber.toLowerCase().includes(term)) ||
      (h.residentName && h.residentName.toLowerCase().includes(term)) ||
      (h.residentUsername && h.residentUsername.toLowerCase().includes(term)) ||
      (h.residentEmail && h.residentEmail.toLowerCase().includes(term)) ||
      (h.meterNumber && h.meterNumber.toLowerCase().includes(term))
    );
  });

  const filteredBills = communityBills.filter((b) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (b.invoiceNumber && b.invoiceNumber.toLowerCase().includes(term)) ||
      (b.household?.flatNumber && b.household.flatNumber.toLowerCase().includes(term)) ||
      (b.residentName && b.residentName.toLowerCase().includes(term)) ||
      (b.status && b.status.toLowerCase().includes(term))
    );
  });

  const filteredPurchases = communityPurchases.filter((p) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (p.challanNumber && p.challanNumber.toLowerCase().includes(term)) ||
      (p.vendorName && p.vendorName.toLowerCase().includes(term)) ||
      (p.sourceType && p.sourceType.toLowerCase().includes(term)) ||
      (p.paymentStatus && p.paymentStatus.toLowerCase().includes(term))
    );
  });

  const totalBilled = communityBills.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
  const totalCollected = communityBills.filter(b => b.status === 'PAID').reduce((acc, b) => acc + (b.totalAmount || 0), 0);
  const totalOutstanding = communityBills.filter(b => b.status !== 'PAID').reduce((acc, b) => acc + (b.totalAmount || 0), 0);
  const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  const handleExportCommunityCsv = () => {
    const aptName = selectedApartment?.name || 'Community';
    const cleanApt = aptName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const dateStr = new Date().toISOString().split('T')[0];

    if (activeTab === 'RESIDENTS') {
      if (!filteredHouseholds.length) {
        alert('No residents data to export');
        return;
      }
      const headers = [
        'Flat Number', 'Size (Sq.Ft)', 'Occupancy', 'Resident Name',
        'Username', 'Email', 'Meter Number', 'Meter Status', 'Resident Status'
      ];
      const data = filteredHouseholds.map(h => [
        h.flatNumber || '',
        h.flatSizeSqft != null ? h.flatSizeSqft : '',
        h.occupancyCount != null ? h.occupancyCount : '',
        h.residentName || 'Unassigned',
        h.residentUsername || '',
        h.residentEmail || '',
        h.meterNumber || 'None',
        h.meterStatus || 'N/A',
        h.residentStatus ? (h.residentStatus === 'ACTIVE' ? 'Active' : 'Inactive') : (h.residentName ? 'Active' : 'Unassigned')
      ]);
      exportToCsv(`${cleanApt}_Residents_${dateStr}.csv`, headers, data);
    } else if (activeTab === 'BILLS') {
      if (!filteredBills.length) {
        alert('No billing records to export');
        return;
      }
      const headers = [
        'Invoice #', 'Flat #', 'Resident', 'Billing Cycle / Date',
        'Consumption (kL)', 'Base Charges (₹)', 'Excess Charges (₹)',
        'Water Charges (₹)', 'Fixed Charges (₹)', 'Shared Area (₹)',
        'Total Amount (₹)', 'Due Date', 'Status', 'Payment Method', 'Notes'
      ];
      const data = filteredBills.map(b => [
        b.invoiceNumber || `INV-${b.id}`,
        b.household?.flatNumber || '',
        b.residentName || b.household?.residentName || 'N/A',
        b.billingCycle?.name || b.billDate || '',
        b.totalConsumptionKl != null ? b.totalConsumptionKl : 0,
        b.baseCharges != null ? b.baseCharges : 0,
        b.excessCharges != null ? b.excessCharges : 0,
        b.waterCharges != null ? b.waterCharges : 0,
        b.fixedCharges != null ? b.fixedCharges : 0,
        b.sharedAreaAllocation != null ? b.sharedAreaAllocation : 0,
        b.totalAmount != null ? b.totalAmount : 0,
        b.dueDate || '',
        b.status || '',
        b.paymentMethod || '',
        b.notes || ''
      ]);
      exportToCsv(`${cleanApt}_Bills_${dateStr}.csv`, headers, data);
    } else if (activeTab === 'PURCHASES') {
      if (!filteredPurchases.length) {
        alert('No water procurement records to export');
        return;
      }
      const headers = [
        'Challan # / Invoice', 'Date', 'Source Type', 'Vendor',
        'Volume (kL)', 'Unit Rate (₹/kL)', 'Total Cost (₹)', 'Payment Status', 'Payment Method', 'Notes'
      ];
      const data = filteredPurchases.map(p => [
        p.challanNumber || `ORD-${p.id}`,
        p.purchaseDate || '',
        p.sourceType || 'TANKER_DELIVERY',
        p.vendorName || '',
        p.volumeKl != null ? p.volumeKl : 0,
        p.unitCostPerKl != null ? p.unitCostPerKl : 0,
        p.totalCost != null ? p.totalCost : 0,
        p.paymentStatus || '',
        p.paymentMethod || '',
        p.notes || ''
      ]);
      exportToCsv(`${cleanApt}_Water_Procurement_${dateStr}.csv`, headers, data);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏢</span>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">
              Communities & Community Admins Management
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Oversee apartment communities, assign community administrators, and manage society registration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/platform-admin/community-admins"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm transition-all"
          >
            <span>👥</span>
            <span>All Admins Roster</span>
          </Link>
          <Link
            to="/platform-admin/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700 shadow-sm transition-all"
          >
            <span>🌐</span>
            <span>Platform Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-400 hover:text-rose-600">✕</button>
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')} className="text-emerald-400 hover:text-emerald-600">✕</button>
        </div>
      )}

      {/* Top 3-Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 1: Apartment Communities */}
        <div className="rounded-3xl bg-white p-5 border border-slate-100 shadow-sm flex flex-col h-[380px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-800 tracking-tight">Apartment Communities</h3>
              <p className="text-[11px] text-slate-400 font-semibold">{apartments.length} societies enrolled</p>
            </div>
            <span className="text-lg">🏢</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pt-3 pr-1 custom-scrollbar">
            {loading ? (
              <div className="flex h-32 items-center justify-center text-xs text-slate-400">Loading communities...</div>
            ) : apartments.length === 0 ? (
              <div className="flex h-32 items-center justify-center text-xs text-slate-400">No communities found</div>
            ) : (
              apartments.map((apt) => {
                const isSelected = selectedApartment?.id === apt.id;
                const admin = getAssignedAdminForApartment(apt.id);
                return (
                  <div
                    key={apt.id}
                    onClick={() => handleSelectApartment(apt)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40 shadow-xs'
                        : 'border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-black text-xs text-slate-900 leading-tight">
                        {apt.name}
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {apt.totalFlats || 0} Flats
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 truncate">
                      {apt.address}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-slate-500">
                        Admin:{' '}
                        {admin ? (
                          <span className="font-bold text-blue-600">@{admin.username}</span>
                        ) : (
                          <span className="text-amber-500 font-bold">Unassigned</span>
                        )}
                      </span>
                      {admin && (
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black ${
                            admin.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {admin.status}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Column 2: Community Admins (For Selected Community) */}
        <div className="rounded-3xl bg-white p-5 border border-slate-100 shadow-sm flex flex-col h-[380px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-800 tracking-tight">Community Admin</h3>
              <p className="text-[11px] text-slate-400 font-semibold truncate">
                {selectedApartment ? selectedApartment.name : 'Select a community'}
              </p>
            </div>
            <span className="text-lg">👥</span>
          </div>

          <div className="flex-1 overflow-y-auto pt-3 pr-1 custom-scrollbar">
            {selectedAdmin ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50/60 to-indigo-50/40 border border-blue-100 space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-900">{selectedAdmin.fullName}</div>
                      <div className="text-xs font-bold text-blue-600">@{selectedAdmin.username}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{selectedAdmin.email}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        selectedAdmin.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {selectedAdmin.status || 'ACTIVE'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-blue-100/60 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded-xl bg-white/80">
                      <div className="text-slate-400 font-bold uppercase text-[9px]">Households</div>
                      <div className="font-extrabold text-slate-800 mt-0.5">
                        {selectedAdmin.householdCount ?? '—'}
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-white/80">
                      <div className="text-slate-400 font-bold uppercase text-[9px]">Active Meters</div>
                      <div className="font-extrabold text-slate-800 mt-0.5">
                        {selectedAdmin.activeMeterCount ?? '—'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status Toggle Action */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-700">Account Status</div>
                  <button
                    onClick={() => handleToggleAdminStatus(selectedAdmin)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      selectedAdmin.status === 'ACTIVE'
                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {selectedAdmin.status === 'ACTIVE' ? 'Suspend Admin' : 'Activate Admin'}
                  </button>
                </div>

                <div className="text-center pt-1">
                  <Link
                    to="/platform-admin/community-admins"
                    className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    <span>View in Full Admin Directory →</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400 space-y-2">
                <span className="text-3xl">⚠️</span>
                <div className="text-xs font-bold text-slate-700">No Admin Assigned</div>
                <p className="text-[11px] text-slate-500 max-w-[200px]">
                  This community does not have an active administrator. Register a new admin or assign an existing one.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Column 3: Quick Admin Assignment */}
        <div className="rounded-3xl bg-white p-5 border border-slate-100 shadow-sm flex flex-col h-[380px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-800 tracking-tight">Assign Community Admin</h3>
              <p className="text-[11px] text-slate-400 font-semibold truncate">
                Target: {selectedApartment?.name || 'None selected'}
              </p>
            </div>
            <span className="text-lg">🔗</span>
          </div>

          <form onSubmit={handleAssignAdminToApartment} className="pt-3 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              <p className="text-xs text-slate-500 leading-relaxed">
                Assign an existing community administrator to oversee <strong>{selectedApartment?.name}</strong>.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                  Select Administrator
                </label>
                <select
                  value={assignAdminId}
                  onChange={(e) => setAssignAdminId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">-- Choose Administrator --</option>
                  {communityAdmins.map((adm) => (
                    <option key={adm.id} value={adm.id}>
                      {adm.fullName} (@{adm.username}) - {adm.apartmentName ? `Currently: ${adm.apartmentName}` : 'Unassigned'}
                    </option>
                  ))}
                </select>
              </div>

              {selectedApartment && (
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-[11px] space-y-1">
                  <div className="text-slate-400 font-bold uppercase text-[9px]">Community Profile</div>
                  <div className="font-bold text-slate-800">{selectedApartment.name}</div>
                  <div className="text-slate-500 truncate">{selectedApartment.address}</div>
                  <div className="text-slate-500">Capacity: {selectedApartment.totalFlats || 0} Flats</div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={assigningAdmin || !assignAdminId || !selectedApartment}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all disabled:opacity-50 shadow-sm"
            >
              {assigningAdmin ? 'Assigning...' : 'Assign Admin to Society'}
            </button>
          </form>
        </div>
      </div>

      {/* Bottom 3-Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 4: Onboard New Community (Apartment Registration) */}
        <div className="rounded-3xl bg-white p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-800 tracking-tight">Onboard New Community</h3>
              <p className="text-[11px] text-slate-400 font-semibold">Society / Apartment Registration</p>
            </div>
            <span className="text-xl">➕</span>
          </div>

          <form onSubmit={handleOnboardCommunity} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Community Name
              </label>
              <input
                type="text"
                required
                value={newCommunity.name}
                onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Green Meadows Phase 1"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Physical Address
              </label>
              <input
                type="text"
                required
                value={newCommunity.address}
                onChange={(e) => setNewCommunity({ ...newCommunity, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Whitefield, Bengaluru"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Total Flats / Household Capacity
              </label>
              <input
                type="number"
                min="1"
                required
                value={newCommunity.totalFlats}
                onChange={(e) => setNewCommunity({ ...newCommunity, totalFlats: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="30"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={creatingCommunity}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all disabled:opacity-50 shadow-sm"
              >
                {creatingCommunity ? 'Onboarding...' : 'Onboard Community'}
              </button>
            </div>
          </form>
        </div>

        {/* Column 5: Register Community Admin (Admin Registration) */}
        <div className="rounded-3xl bg-white p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-800 tracking-tight">Register Community Admin</h3>
              <p className="text-[11px] text-slate-400 font-semibold">Provision administrator credentials</p>
            </div>
            <span className="text-xl">👤</span>
          </div>

          <form onSubmit={handleRegisterCommunityAdmin} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Admin Full Name
              </label>
              <input
                type="text"
                required
                value={newAdmin.fullName}
                onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. Arun Kumar"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={newAdmin.username}
                  onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="arun_kumar"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="arun@society.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Assign to Community
              </label>
              <select
                value={newAdmin.apartmentId}
                onChange={(e) => setNewAdmin({ ...newAdmin, apartmentId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">-- Leave Unassigned --</option>
                {apartments.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    {apt.name} ({apt.totalFlats || 0} Flats)
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={registeringAdmin}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all disabled:opacity-50 shadow-sm"
              >
                {registeringAdmin ? 'Registering...' : 'Register Community Admin'}
              </button>
            </div>
          </form>
        </div>

        {/* Column 6: Issued Credentials Receipt / Governance Status */}
        <div className="rounded-3xl bg-white p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight">
                  {issuedReceipt ? 'Issued Credentials Receipt' : 'Governance & Assignment Overview'}
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold">
                  {issuedReceipt ? 'Copy credentials for the admin' : 'Community Admin Management'}
                </p>
              </div>
              <span className="text-xl">{issuedReceipt ? '📋' : '⚙️'}</span>
            </div>

            {issuedReceipt ? (
              <div className="pt-4 space-y-3 animate-fade-in">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-emerald-800">New Admin Created</span>
                    <span className="text-[10px] bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded-full">
                      Success
                    </span>
                  </div>
                  <div className="space-y-1 pt-1 font-mono text-[11px]">
                    <div><strong>Name:</strong> {issuedReceipt.fullName}</div>
                    <div><strong>Username:</strong> {issuedReceipt.username}</div>
                    <div><strong>Password:</strong> {issuedReceipt.password}</div>
                    <div><strong>Community:</strong> {issuedReceipt.apartmentName}</div>
                  </div>
                </div>

                <button
                  onClick={handleCopyReceipt}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                >
                  <span>{copied ? '✅ Copied to Clipboard!' : '📄 Copy Credentials'}</span>
                </button>
              </div>
            ) : (
              <div className="pt-4 space-y-3.5">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span>🏢</span>
                    <span>Selected Society:</span>
                  </div>
                  <div className="text-xs font-black text-blue-600">
                    {selectedApartment?.name || 'None selected'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {selectedApartment?.address || 'Select a community from the list'}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-1.5">
                  <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                    <span>👑</span>
                    <span>Platform Admin Oversight</span>
                  </div>
                  <p className="text-[11px] text-indigo-700 leading-relaxed">
                    Platform Admins have overarching control to provision societies, assign community admins, and govern multi-tenant water billing without managing household residents.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-semibold">Need full roster?</span>
            <Link
              to="/platform-admin/community-admins"
              className="font-bold text-blue-600 hover:underline"
            >
              Manage All Admins →
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* READ-ONLY COMMUNITY OVERSIGHT: RESIDENTS & FINANCIAL RECORDS */}
      {/* ========================================================= */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-6 animate-fade-in">
        {/* Oversight Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">📊</span>
              <h2 className="text-lg font-black text-slate-800 tracking-tight">
                Community Oversight & Financial Records
              </h2>
              <span className="text-[10px] uppercase font-extrabold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full border border-blue-200">
                Read-Only Scope
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              View registered residents, billing invoices, and bulk water procurement for{' '}
              <strong className="text-blue-600">{selectedApartment?.name || 'Selected Community'}</strong>.
              (Platform Admin oversight mode — no direct household modification).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search flat, name, invoice..."
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1.5 pl-8 text-xs font-medium text-slate-700 placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none w-48 sm:w-56 transition-all"
              />
              <span className="absolute left-2.5 top-2 text-xs text-slate-400">🔍</span>
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1.5 text-xs text-slate-400 hover:text-slate-600"
                >
                  ×
                </button>
              )}
            </div>

            {/* CSV Export Button */}
            <button
              onClick={handleExportCommunityCsv}
              className="rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold px-3.5 py-2 shadow-sm transition-all flex items-center gap-1.5 active:scale-95"
              title="Export visible table data to CSV"
            >
              <span>📥</span> Export CSV
            </button>

            {/* Refresh Button */}
            <button
              onClick={() => selectedApartment?.id && loadCommunityOversight(selectedApartment.id)}
              disabled={oversightLoading}
              className="rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold px-3 py-2 shadow-sm transition-all flex items-center gap-1 active:scale-95 disabled:opacity-50"
              title="Refresh community records"
            >
              <span className={oversightLoading ? 'animate-spin' : ''}>🔄</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('RESIDENTS')}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'RESIDENTS'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>👥</span>
            <span>Residents Directory</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'RESIDENTS' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
            }`}>
              {communityHouseholds.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('BILLS')}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'BILLS'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>🧾</span>
            <span>Bills & Revenue Records</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'BILLS' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
            }`}>
              {communityBills.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('PURCHASES')}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'PURCHASES'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>🚚</span>
            <span>Bulk Water Purchases</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'PURCHASES' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
            }`}>
              {communityPurchases.length}
            </span>
          </button>
        </div>

        {/* Loading Spinner */}
        {oversightLoading ? (
          <div className="py-12 text-center text-slate-400 font-semibold text-xs animate-pulse">
            Loading community records...
          </div>
        ) : (
          <>
            {/* TAB 1: RESIDENTS DIRECTORY (READ-ONLY) */}
            {activeTab === 'RESIDENTS' && (
              <div className="space-y-4">
                <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-2xl text-xs text-blue-800 flex items-center gap-2">
                  <span>ℹ️</span>
                  <span>
                    <strong>Platform Admin Read-Only Notice:</strong> Resident details, flat allocations, and meter configurations are displayed for platform governance. Flat modifications are strictly managed by the Community Administrator.
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                        <th className="p-3">Flat #</th>
                        <th className="p-3">Size (Sq.Ft)</th>
                        <th className="p-3">Occupancy</th>
                        <th className="p-3">Assigned Resident</th>
                        <th className="p-3">Username & Email</th>
                        <th className="p-3">Water Meter</th>
                        <th className="p-3 text-right">Resident Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredHouseholds.map((hh) => (
                        <tr key={hh.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3 font-bold text-slate-800">{hh.flatNumber}</td>
                          <td className="p-3 text-slate-600">{hh.flatSizeSqft || '-'}</td>
                          <td className="p-3 text-slate-600">{hh.occupancyCount || '-'} pers.</td>
                          <td className="p-3 font-semibold text-slate-900">
                            {hh.residentName || <span className="text-slate-400 italic">Vacant / Unassigned</span>}
                          </td>
                          <td className="p-3 text-slate-500">
                            {hh.residentUsername ? (
                              <div className="space-y-0.5">
                                <div className="font-mono text-[11px] text-blue-600">@{hh.residentUsername}</div>
                                {hh.residentEmail && <div className="text-[10px] text-slate-400">{hh.residentEmail}</div>}
                              </div>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            {hh.meterNumber ? (
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[11px] font-bold text-slate-700">{hh.meterNumber}</span>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                  hh.meterStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                }`}>
                                  {hh.meterStatus}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">No Meter</span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            {hh.residentName ? (
                              <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                                hh.residentStatus === 'ACTIVE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}>
                                {hh.residentStatus === 'ACTIVE' ? '🟢 Active' : '🔴 Inactive'}
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                                ⚪ Unassigned
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {filteredHouseholds.length === 0 && (
                        <tr>
                          <td colSpan="7" className="p-6 text-center text-slate-400">
                            No households found for this community.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: BILLS & REVENUE RECORDS */}
            {activeTab === 'BILLS' && (
              <div className="space-y-6">
                {/* Financial KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Total Invoices</span>
                    <div className="text-2xl font-black text-slate-900 mt-1">{communityBills.length}</div>
                    <span className="text-[10px] text-slate-500 font-semibold">Generated to date</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Billed</span>
                    <div className="text-2xl font-black text-slate-900 mt-1">₹{totalBilled.toLocaleString()}</div>
                    <span className="text-[10px] text-slate-400 font-semibold">Gross receivables</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Total Collected</span>
                    <div className="text-2xl font-black text-emerald-700 mt-1">₹{totalCollected.toLocaleString()}</div>
                    <span className="text-[10px] text-emerald-600 font-semibold">{collectionRate}% collection rate</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Outstanding</span>
                    <div className="text-2xl font-black text-rose-700 mt-1">₹{totalOutstanding.toLocaleString()}</div>
                    <span className="text-[10px] text-rose-600 font-semibold">Unpaid balances</span>
                  </div>
                </div>

                {/* Bills Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                        <th className="p-3">Invoice #</th>
                        <th className="p-3">Flat & Resident</th>
                        <th className="p-3">Consumption</th>
                        <th className="p-3">Water Charges</th>
                        <th className="p-3">Fixed / Shared</th>
                        <th className="p-3">Total Amount</th>
                        <th className="p-3">Due Date</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBills.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3 font-mono font-bold text-slate-800">
                            {b.invoiceNumber || `INV-${b.id}`}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-800">Flat {b.household?.flatNumber}</div>
                            <div className="text-[11px] text-slate-500">
                              {b.residentName || b.household?.residentName || 'Unassigned'}
                            </div>
                          </td>
                          <td className="p-3 font-semibold text-slate-700">
                            {b.totalConsumptionKl != null ? `${b.totalConsumptionKl} kL` : '0 kL'}
                          </td>
                          <td className="p-3 text-slate-600">₹{b.waterCharges || 0}</td>
                          <td className="p-3 text-slate-500 text-[11px]">
                            ₹{(b.fixedCharges || 0) + (b.sharedAreaAllocation || 0)}
                          </td>
                          <td className="p-3 font-black text-slate-900">₹{b.totalAmount || 0}</td>
                          <td className="p-3 text-slate-500">{b.dueDate || '-'}</td>
                          <td className="p-3">
                            <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                              b.status === 'PAID'
                                ? 'bg-emerald-100 text-emerald-800'
                                : b.status === 'PENDING_VERIFICATION'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}>
                              {b.status === 'PAID'
                                ? 'PAID'
                                : b.status === 'PENDING_VERIFICATION'
                                ? 'PENDING VERIFY'
                                : 'UNPAID'}
                            </span>
                            {b.paymentMethod && (
                              <div className="text-[9px] text-slate-400 mt-0.5 font-semibold">
                                via {b.paymentMethod}
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => setSelectedBillForView(b)}
                              className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] transition-all"
                            >
                              👁️ View
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredBills.length === 0 && (
                        <tr>
                          <td colSpan="9" className="p-6 text-center text-slate-400">
                            No billing records generated for this community yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: BULK WATER PURCHASES */}
            {activeTab === 'PURCHASES' && (
              <div className="space-y-6">
                {/* Procurement Summary Cards */}
                {purchasesSummary && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                        Total Volume Delivered
                      </span>
                      <div className="text-2xl font-black text-slate-900 mt-1">
                        {purchasesSummary.totalVolumeKl?.toLocaleString() || 0} kL
                      </div>
                      <span className="text-[10px] text-slate-500 font-semibold">
                        {purchasesSummary.totalPurchasesCount || 0} Deliveries Recorded
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Total Procurement Spend
                      </span>
                      <div className="text-2xl font-black text-slate-900 mt-1">
                        ₹{purchasesSummary.totalCost?.toLocaleString() || 0}
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold">Tanker & bulk supply expense</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Avg. Procurement Rate
                      </span>
                      <div className="text-2xl font-black text-emerald-700 mt-1">
                        ₹{purchasesSummary.averageUnitCost ? Math.round(purchasesSummary.averageUnitCost * 100) / 100 : 0} / kL
                      </div>
                      <span className="text-[10px] text-emerald-600 font-semibold">Weighted cost per kilolitre</span>
                    </div>
                  </div>
                )}

                {/* Purchases Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                        <th className="p-3">Challan / Ref #</th>
                        <th className="p-3">Delivery Date</th>
                        <th className="p-3">Source Type</th>
                        <th className="p-3">Vendor / Supplier</th>
                        <th className="p-3">Volume</th>
                        <th className="p-3">Rate (₹/kL)</th>
                        <th className="p-3">Total Spend</th>
                        <th className="p-3">Payment Status</th>
                        <th className="p-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPurchases.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3 font-mono font-bold text-slate-800">
                            {p.challanNumber || `ORD-${p.id}`}
                          </td>
                          <td className="p-3 text-slate-700">{p.purchaseDate || '-'}</td>
                          <td className="p-3">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                              {p.sourceType || 'TANKER_DELIVERY'}
                            </span>
                          </td>
                          <td className="p-3 font-semibold text-slate-800">{p.vendorName || '-'}</td>
                          <td className="p-3 font-bold text-blue-600">{p.volumeKl} kL</td>
                          <td className="p-3 text-slate-600">₹{p.unitCostPerKl}</td>
                          <td className="p-3 font-black text-slate-900">₹{p.totalCost?.toLocaleString()}</td>
                          <td className="p-3">
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              p.paymentStatus === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {p.paymentStatus || 'PAID'}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500 max-w-[200px] truncate">{p.notes || '-'}</td>
                        </tr>
                      ))}
                      {filteredPurchases.length === 0 && (
                        <tr>
                          <td colSpan="9" className="p-6 text-center text-slate-400">
                            No bulk water deliveries logged for this community.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* READ-ONLY BILL DETAILS MODAL */}
      {selectedBillForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-800">
                  Invoice {selectedBillForView.invoiceNumber || `INV-${selectedBillForView.id}`}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Flat {selectedBillForView.household?.flatNumber} • {selectedBillForView.residentName || 'Resident'}
                </p>
              </div>
              <button
                onClick={() => setSelectedBillForView(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Bill Date:</span>
                <span className="font-semibold">{selectedBillForView.billDate || '-'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Due Date:</span>
                <span className="font-semibold">{selectedBillForView.dueDate || '-'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Total Consumption:</span>
                <span className="font-bold text-blue-600">{selectedBillForView.totalConsumptionKl || 0} kL</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Base Consumption Charges:</span>
                <span className="font-semibold">₹{selectedBillForView.baseCharges || 0}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Excess Consumption Charges:</span>
                <span className="font-semibold">₹{selectedBillForView.excessCharges || 0}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Fixed Maintenance Fee:</span>
                <span className="font-semibold">₹{selectedBillForView.fixedCharges || 0}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Shared Area Allocation:</span>
                <span className="font-semibold">₹{selectedBillForView.sharedAreaAllocation || 0}</span>
              </div>
              <div className="flex justify-between py-2 border-t-2 border-slate-200 text-sm font-black text-slate-900">
                <span>Total Amount:</span>
                <span className="text-blue-600">₹{selectedBillForView.totalAmount || 0}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-slate-500">Payment Status:</span>
                <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                  selectedBillForView.status === 'PAID'
                    ? 'bg-emerald-100 text-emerald-800'
                    : selectedBillForView.status === 'PENDING_VERIFICATION'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800'
                }`}>
                  {selectedBillForView.status}
                </span>
              </div>
              {selectedBillForView.notes && (
                <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-600 mt-2">
                  <strong>Notes:</strong> {selectedBillForView.notes}
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedBillForView(null)}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-2xl shadow-sm transition-all"
            >
              Close Breakdown
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlatformCommunities;
