import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { platformAdminAPI, apartmentAPI } from '../services/api';

const ManageCommunityAdmins = () => {
  const location = useLocation();
  const [admins, setAdmins] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);

  const [reviewingAdmin, setReviewingAdmin] = useState(null);
  const [reviewComments, setReviewComments] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [docPreviewModal, setDocPreviewModal] = useState({ open: false, title: '', url: '' });

  const [createForm, setCreateForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    assignType: 'NEW',
    apartmentId: '',
    apartmentName: '',
    apartmentAddress: '',
    totalFlats: 20,
  });

  const [editForm, setEditForm] = useState({
    fullName: '',
    email: '',
    password: '',
    apartmentId: '',
    status: 'ACTIVE',
  });

  useEffect(() => {
    loadData();
    if (location.search.includes('action=create')) {
      setShowCreateModal(true);
    }
  }, [location.search]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [adminsRes, aptsRes] = await Promise.all([
        platformAdminAPI.getCommunityAdmins(),
        apartmentAPI.getAll(),
      ]);
      setAdmins(adminsRes.data || []);
      setApartments(aptsRes.data || []);
    } catch (err) {
      setError('Failed to load community administrators.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const payload = {
        fullName: createForm.fullName,
        username: createForm.username,
        email: createForm.email,
        password: createForm.password,
        apartmentId: createForm.assignType === 'EXISTING' ? parseInt(createForm.apartmentId) : null,
        apartmentName: createForm.assignType === 'NEW' ? createForm.apartmentName : null,
        apartmentAddress: createForm.assignType === 'NEW' ? createForm.apartmentAddress : null,
        totalFlats: createForm.assignType === 'NEW' ? parseInt(createForm.totalFlats) : null,
      };

      await platformAdminAPI.createCommunityAdmin(payload);
      setSuccess(`Community Admin "${createForm.fullName}" successfully onboarded!`);
      setShowCreateModal(false);
      setCreateForm({
        fullName: '',
        username: '',
        email: '',
        password: '',
        assignType: 'NEW',
        apartmentId: '',
        apartmentName: '',
        apartmentAddress: '',
        totalFlats: 20,
      });
      loadData();
    } catch (err) {
      const msg = typeof err.response?.data === 'string' ? err.response.data : (err.response?.data?.message || 'Failed to create community admin.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingAdmin) return;
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const payload = {
        fullName: editForm.fullName,
        email: editForm.email,
        password: editForm.password ? editForm.password : null,
        apartmentId: editForm.apartmentId ? parseInt(editForm.apartmentId) : null,
        status: editForm.status,
      };

      await platformAdminAPI.updateCommunityAdmin(editingAdmin.id, payload);
      setSuccess(`Admin "${editForm.fullName}" updated successfully!`);
      setEditingAdmin(null);
      loadData();
    } catch (err) {
      const msg = typeof err.response?.data === 'string' ? err.response.data : (err.response?.data?.message || 'Failed to update admin.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAdmin = async (id) => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      await platformAdminAPI.approveCommunityAdmin(id);
      setSuccess('Community admin successfully verified and activated!');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to verify community admin');
    } finally {
      setLoading(false);
    }
  };

  const openReviewModal = (admin) => {
    setReviewingAdmin(admin);
    setReviewComments(admin.adminReviewComments || '');
  };

  const handleReviewSubmit = async (decision) => {
    if (!reviewingAdmin) return;

    if (decision === 'REJECT' && !reviewComments.trim()) {
      setError('Please provide comments explaining the reason for rejection so the community admin knows what to correct.');
      return;
    }

    try {
      setReviewSubmitting(true);
      setError('');
      setSuccess('');

      const payload = {
        decision,
        comments: reviewComments.trim(),
      };

      await platformAdminAPI.reviewVerification(reviewingAdmin.id, payload);

      if (decision === 'ACCEPT') {
        setSuccess(`Community Admin "${reviewingAdmin.fullName}" has been approved and activated! Approval email dispatched.`);
      } else {
        setSuccess(`Registration for "${reviewingAdmin.fullName}" has been marked as REJECTED. Email sent with comments.`);
      }

      setReviewingAdmin(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review decision.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleToggleStatus = async (admin) => {
    const nextStatus = admin.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (!window.confirm(`Are you sure you want to mark ${admin.fullName} as ${nextStatus}?`)) return;

    try {
      setError('');
      setSuccess('');
      await platformAdminAPI.updateStatus(admin.id, nextStatus);
      setSuccess(`Admin ${admin.fullName} marked as ${nextStatus}.`);
      loadData();
    } catch (err) {
      setError('Failed to update admin status.');
    }
  };

  const openEditModal = (admin) => {
    setEditingAdmin(admin);
    setEditForm({
      fullName: admin.fullName || '',
      email: admin.email || '',
      password: '',
      apartmentId: admin.apartmentId ? admin.apartmentId.toString() : '',
      status: admin.status || 'ACTIVE',
    });
  };

  const filteredAdmins = admins.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const fn = a.fullName?.toLowerCase() || '';
      const un = a.username?.toLowerCase() || '';
      const em = a.email?.toLowerCase() || '';
      const ap = a.apartmentName?.toLowerCase() || '';
      return fn.includes(q) || un.includes(q) || em.includes(q) || ap.includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">👥</span>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">
              Community Administrators Management
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Oversee society administrators, inspect submitted Government ID & House Bond verification documents, and manage platform authorization.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm transition-all"
        >
          <span>➕</span>
          <span>Onboard Community Admin</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl text-xs font-bold">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold">
          {success}
        </div>
      )}

      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap bg-slate-100 p-1 rounded-2xl gap-1 text-xs font-bold">
          {['ALL', 'PENDING_VERIFICATION', 'ACTIVE', 'REJECTED', 'SUSPENDED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm font-black'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {st === 'PENDING_VERIFICATION' ? 'PENDING' : st} ({admins.filter((a) => (st === 'ALL' ? true : a.status === st)).length})
            </button>
          ))}
        </div>

        <div className="relative max-w-xs w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search admin, email, community..."
            className="w-full text-xs rounded-2xl border border-slate-200 bg-slate-50/50 pl-8 pr-4 py-2 focus:outline-none focus:border-blue-600 font-medium"
          />
          <span className="absolute left-2.5 top-2.5 text-xs text-slate-400">🔍</span>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAdmins.map((admin) => (
            <div
              key={admin.id}
              className={`bg-white rounded-3xl border p-5 shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${
                admin.status === 'SUSPENDED'
                  ? 'border-rose-200 bg-rose-50/20'
                  : admin.status === 'REJECTED'
                  ? 'border-rose-300 bg-rose-50/10'
                  : admin.status === 'PENDING_VERIFICATION'
                  ? 'border-amber-300 bg-amber-50/10'
                  : 'border-slate-100'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-10 w-10 rounded-2xl bg-blue-100 text-blue-800 font-black text-sm flex items-center justify-center shadow-xs">
                      {admin.fullName?.charAt(0).toUpperCase() || 'A'}
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 leading-snug">{admin.fullName}</h3>
                      <div className="text-[11px] text-slate-400 font-mono">@{admin.username}</div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      admin.status === 'ACTIVE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : admin.status === 'PENDING_VERIFICATION'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : admin.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {admin.status === 'PENDING_VERIFICATION' ? 'PENDING' : admin.status}
                  </span>
                </div>

                <div className="text-xs text-slate-600 font-medium flex items-center gap-1.5">
                  <span>✉️</span>
                  <span className="truncate">{admin.email}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100/80 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Community Property
                  </div>
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    <span>🏢</span>
                    <span>{admin.apartmentName || admin.communityName || 'Not Assigned'}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {admin.apartmentAddress || admin.communityAddress || '-'}
                  </div>
                </div>

                <div className="p-2.5 rounded-2xl bg-blue-50/50 border border-blue-100/60 text-[11px] space-y-1">
                  <div className="font-bold text-blue-900 flex items-center justify-between">
                    <span>🪪 Documents:</span>
                    <span className="text-[10px] font-mono text-blue-700">
                      {admin.govtIdDocument && admin.houseBondDocument ? '✅ 2 Attached' : admin.govtIdDocument || admin.houseBondDocument ? '⚠️ 1 Attached' : '❌ None'}
                    </span>
                  </div>
                  <div className="text-slate-600 truncate">
                    Govt ID: <strong>{admin.govtIdType || 'Pending'}</strong> {admin.govtIdNumber ? `(${admin.govtIdNumber})` : ''}
                  </div>
                  <div className="text-slate-600 truncate">
                    Bond/Cert: <strong>{admin.houseBondType || 'Pending'}</strong> {admin.houseBondNumber ? `(${admin.houseBondNumber})` : ''}
                  </div>
                  {admin.adminReviewComments && (
                    <div className="pt-1 border-t border-blue-100 text-[10px] text-slate-500 italic truncate">
                      "{admin.adminReviewComments}"
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-center">
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Flats</div>
                    <div className="text-xs font-black text-slate-800 mt-0.5">
                      {admin.householdCount} <span className="text-[10px] text-slate-400 font-normal">/ {admin.totalFlats || 0}</span>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Meters</div>
                    <div className="text-xs font-black text-emerald-600 mt-0.5">
                      {admin.activeMeterCount}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-slate-100 space-y-2">
                <button
                  onClick={() => openReviewModal(admin)}
                  className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 border border-indigo-200 shadow-xs"
                >
                  <span>🔍</span>
                  <span>Review Application & Documents</span>
                </button>

                <div className="flex items-center justify-between gap-2">
                  {admin.status === 'PENDING_VERIFICATION' && (
                    <button
                      onClick={() => handleApproveAdmin(admin.id)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-1 shadow-xs"
                      title="Quick Verify Admin"
                    >
                      <span>✅</span>
                      <span>Quick Approve</span>
                    </button>
                  )}
                  <button
                    onClick={() => openEditModal(admin)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-1"
                  >
                    <span>✏️</span>
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleToggleStatus(admin)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                      admin.status === 'ACTIVE'
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                    title={admin.status === 'ACTIVE' ? 'Suspend Admin' : 'Activate Admin'}
                  >
                    {admin.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {reviewingAdmin && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">📋</span>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Review Verification Application
                  </h3>
                  <p className="text-xs text-slate-500">
                    {reviewingAdmin.fullName} (@{reviewingAdmin.username}) • {reviewingAdmin.email}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReviewingAdmin(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/70 text-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Proposed Community
                </span>
                <span className="font-black text-slate-800">
                  {reviewingAdmin.communityName || reviewingAdmin.apartmentName || 'Not Specified'}
                </span>
                <span className="text-slate-500 text-[11px] block">
                  {reviewingAdmin.communityAddress || reviewingAdmin.apartmentAddress || '-'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Current Status & Submitted Remarks
                </span>
                <span className={`inline-block font-bold px-2 py-0.5 rounded-full text-[10px] mb-1 ${
                  reviewingAdmin.status === 'ACTIVE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : reviewingAdmin.status === 'REJECTED'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {reviewingAdmin.status}
                </span>
                <span className="text-slate-600 italic block text-[11px]">
                  {reviewingAdmin.verificationRemarks ? `"${reviewingAdmin.verificationRemarks}"` : 'No additional applicant remarks.'}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🪪</span>
                    <div>
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                        1. Government ID: {reviewingAdmin.govtIdType || 'Not Provided'}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-600">
                        Number: <strong>{reviewingAdmin.govtIdNumber || 'N/A'}</strong>
                      </p>
                    </div>
                  </div>

                  {reviewingAdmin.govtIdDocument && (
                    <button
                      type="button"
                      onClick={() => setDocPreviewModal({
                        open: true,
                        title: `Government ID (${reviewingAdmin.govtIdType || 'Govt ID'}) - ${reviewingAdmin.fullName}`,
                        url: reviewingAdmin.govtIdDocument,
                      })}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                    >
                      Enlarge / Inspect 🔍
                    </button>
                  )}
                </div>

                {reviewingAdmin.govtIdDocument ? (
                  reviewingAdmin.govtIdDocument.startsWith('data:image') ? (
                    <div className="mt-2 border border-slate-200 rounded-xl overflow-hidden bg-white max-h-48 flex items-center justify-center p-2">
                      <img
                        src={reviewingAdmin.govtIdDocument}
                        alt="Govt ID Scan"
                        className="max-h-44 object-contain rounded-lg"
                      />
                    </div>
                  ) : (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                      <span className="text-xs text-slate-700 font-medium">Attached PDF / Digital Document</span>
                      <a
                        href={reviewingAdmin.govtIdDocument}
                        download={`GovtID-${reviewingAdmin.username}.pdf`}
                        className="text-xs font-bold text-blue-600 hover:underline"
                      >
                        Download PDF Document ⬇️
                      </a>
                    </div>
                  )
                ) : (
                  <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs font-medium">
                    ⚠️ No Government ID document file was attached.
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">📜</span>
                    <div>
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                        2. House Bond / Certificate: {reviewingAdmin.houseBondType || 'Not Provided'}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-600">
                        Registration/Doc Number: <strong>{reviewingAdmin.houseBondNumber || 'N/A'}</strong>
                      </p>
                    </div>
                  </div>

                  {reviewingAdmin.houseBondDocument && (
                    <button
                      type="button"
                      onClick={() => setDocPreviewModal({
                        open: true,
                        title: `House Bond / Certificate (${reviewingAdmin.houseBondType || 'Bond'}) - ${reviewingAdmin.fullName}`,
                        url: reviewingAdmin.houseBondDocument,
                      })}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                    >
                      Enlarge / Inspect 🔍
                    </button>
                  )}
                </div>

                {reviewingAdmin.houseBondDocument ? (
                  reviewingAdmin.houseBondDocument.startsWith('data:image') ? (
                    <div className="mt-2 border border-slate-200 rounded-xl overflow-hidden bg-white max-h-48 flex items-center justify-center p-2">
                      <img
                        src={reviewingAdmin.houseBondDocument}
                        alt="House Bond Scan"
                        className="max-h-44 object-contain rounded-lg"
                      />
                    </div>
                  ) : (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                      <span className="text-xs text-slate-700 font-medium">Attached PDF / Digital Certificate</span>
                      <a
                        href={reviewingAdmin.houseBondDocument}
                        download={`HouseBond-${reviewingAdmin.username}.pdf`}
                        className="text-xs font-bold text-blue-600 hover:underline"
                      >
                        Download PDF Certificate ⬇️
                      </a>
                    </div>
                  )
                ) : (
                  <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs font-medium">
                    ⚠️ No House Bond or Ownership Certificate file was attached.
                  </div>
                )}
              </div>
            </div>

            {reviewingAdmin.reviewedBy && (
              <div className="p-3 bg-slate-100 rounded-2xl text-[11px] text-slate-600 flex items-center justify-between">
                <span>Previous Reviewer: <strong>{reviewingAdmin.reviewedBy}</strong></span>
                <span>Date: <strong>{new Date(reviewingAdmin.reviewedAt || Date.now()).toLocaleString()}</strong></span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div>
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wide mb-1">
                  Administrator Review Comments (Required for rejection, included in email):
                </label>
                <textarea
                  rows={3}
                  value={reviewComments}
                  onChange={(e) => setReviewComments(e.target.value)}
                  placeholder="Enter evaluation notes, document authenticity remarks, or reason for rejection/approval..."
                  className="w-full text-xs font-medium text-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  disabled={reviewSubmitting}
                  onClick={() => handleReviewSubmit('ACCEPT')}
                  className="flex-1 w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-1.5"
                >
                  <span>✅</span>
                  <span>{reviewSubmitting ? 'Processing...' : 'Accept & Approve Registration'}</span>
                </button>

                <button
                  type="button"
                  disabled={reviewSubmitting}
                  onClick={() => handleReviewSubmit('REJECT')}
                  className="flex-1 w-full bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-1.5"
                >
                  <span>❌</span>
                  <span>{reviewSubmitting ? 'Processing...' : 'Reject Registration (Comments Required)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReviewingAdmin(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {docPreviewModal.open && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-[60] animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-4xl w-full p-6 space-y-4 max-h-[95vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 truncate">
                {docPreviewModal.title}
              </h3>
              <button
                onClick={() => setDocPreviewModal({ open: false, title: '', url: '' })}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold px-2"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-auto flex items-center justify-center bg-slate-50 rounded-2xl p-4 min-h-[300px]">
              {docPreviewModal.url.startsWith('data:image') ? (
                <img
                  src={docPreviewModal.url}
                  alt="Full Document Preview"
                  className="max-h-[70vh] object-contain rounded-xl shadow-md"
                />
              ) : (
                <iframe
                  src={docPreviewModal.url}
                  title="Document Preview"
                  className="w-full h-[70vh] rounded-xl border border-slate-200"
                />
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setDocPreviewModal({ open: false, title: '', url: '' })}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">➕</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Onboard Community Admin</h3>
                  <p className="text-xs text-slate-500">Create new society administrator & provision community</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.fullName}
                    onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.username}
                    onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                    placeholder="e.g. ramesh_admin"
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    placeholder="ramesh@society.com"
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    placeholder="Min. 6 characters"
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2">
                  Community Assignment Method
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setCreateForm({ ...createForm, assignType: 'NEW' })}
                    className={`py-2 px-3 rounded-xl border transition-all text-center ${
                      createForm.assignType === 'NEW'
                        ? 'bg-blue-50 border-blue-600 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    🏢 Provision New Property
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateForm({ ...createForm, assignType: 'EXISTING' })}
                    className={`py-2 px-3 rounded-xl border transition-all text-center ${
                      createForm.assignType === 'EXISTING'
                        ? 'bg-blue-50 border-blue-600 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    🔗 Assign Existing Property
                  </button>
                </div>
              </div>

              {createForm.assignType === 'NEW' ? (
                <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/60">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                        Apartment Name
                      </label>
                      <input
                        type="text"
                        required={createForm.assignType === 'NEW'}
                        value={createForm.apartmentName}
                        onChange={(e) => setCreateForm({ ...createForm, apartmentName: e.target.value })}
                        placeholder="e.g. Palm Grove Residency"
                        className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                        Total Flats Capacity
                      </label>
                      <input
                        type="number"
                        value={createForm.totalFlats}
                        onChange={(e) => setCreateForm({ ...createForm, totalFlats: e.target.value })}
                        placeholder="20"
                        className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Property Address / Location
                    </label>
                    <input
                      type="text"
                      value={createForm.apartmentAddress}
                      onChange={(e) => setCreateForm({ ...createForm, apartmentAddress: e.target.value })}
                      placeholder="e.g. 14th Main, Sector 4, HSR Layout"
                      className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/60">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Select Existing Property
                  </label>
                  <select
                    required={createForm.assignType === 'EXISTING'}
                    value={createForm.apartmentId}
                    onChange={(e) => setCreateForm({ ...createForm, apartmentId: e.target.value })}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                  >
                    <option value="">-- Choose Apartment --</option>
                    {apartments.map((apt) => (
                      <option key={apt.id} value={apt.id}>
                        {apt.name} ({apt.address})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm"
                >
                  {loading ? 'Creating...' : 'Onboard Administrator'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingAdmin && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">✏️</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Edit Community Admin</h3>
                  <p className="text-xs text-slate-500">@{editingAdmin.username}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingAdmin(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Reset Password (Leave blank to keep current)
                </label>
                <input
                  type="password"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="New password (optional)"
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Reassign Community Property
                </label>
                <select
                  value={editForm.apartmentId}
                  onChange={(e) => setEditForm({ ...editForm, apartmentId: e.target.value })}
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                >
                  <option value="">-- No Assigned Apartment --</option>
                  {apartments.map((apt) => (
                    <option key={apt.id} value={apt.id}>
                      {apt.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Account Status
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                >
                  <option value="ACTIVE">ACTIVE (Full Access)</option>
                  <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="SUSPENDED">SUSPENDED (Access Locked)</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingAdmin(null)}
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

export default ManageCommunityAdmins;
