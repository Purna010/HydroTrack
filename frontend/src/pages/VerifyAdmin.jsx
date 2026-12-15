import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const VerifyAdmin = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const initialEmail = searchParams.get('email') || user?.email || '';
  const initialUsername = searchParams.get('username') || user?.username || '';

  const [identifier, setIdentifier] = useState(initialEmail || initialUsername);
  const [activeTab, setActiveTab] = useState('DOCUMENTS');
  const [loading, setLoading] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [verificationDetails, setVerificationDetails] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);

  const [govtIdType, setGovtIdType] = useState('Aadhaar Card');
  const [govtIdNumber, setGovtIdNumber] = useState('');
  const [govtIdDocument, setGovtIdDocument] = useState('');
  const [govtIdFileName, setGovtIdFileName] = useState('');

  const [houseBondType, setHouseBondType] = useState('Sale Deed / Title Deed');
  const [houseBondNumber, setHouseBondNumber] = useState('');
  const [houseBondDocument, setHouseBondDocument] = useState('');
  const [houseBondFileName, setHouseBondFileName] = useState('');

  const [communityName, setCommunityName] = useState('');
  const [communityAddress, setCommunityAddress] = useState('');
  const [remarks, setRemarks] = useState('');

  const [otpCode, setOtpCode] = useState('');
  const [otpResending, setOtpResending] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    if (otpCooldown > 0) {
      const timer = setTimeout(() => setOtpCooldown(otpCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [otpCooldown]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      fetchVerificationDetails();
    }
  }, [user]);

  const fetchVerificationDetails = async () => {
    try {
      setLoadingDetails(true);
      const res = await authAPI.getVerificationDetails();
      if (res.data) {
        setVerificationDetails(res.data);
        if (res.data.govtIdType) setGovtIdType(res.data.govtIdType);
        if (res.data.govtIdNumber) setGovtIdNumber(res.data.govtIdNumber);
        if (res.data.govtIdDocument) {
          setGovtIdDocument(res.data.govtIdDocument);
          setGovtIdFileName('Attached Government ID Document');
        }
        if (res.data.houseBondType) setHouseBondType(res.data.houseBondType);
        if (res.data.houseBondNumber) setHouseBondNumber(res.data.houseBondNumber);
        if (res.data.houseBondDocument) {
          setHouseBondDocument(res.data.houseBondDocument);
          setHouseBondFileName('Attached House Bond / Certificate');
        }
        if (res.data.communityName) setCommunityName(res.data.communityName);
        if (res.data.communityAddress) setCommunityAddress(res.data.communityAddress);
        if (res.data.verificationRemarks) setRemarks(res.data.verificationRemarks);

        if (res.data.status === 'REJECTED') {
          setShowEditForm(true);
        }
      }
    } catch (err) {
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleFileUpload = (e, setDoc, setFileName) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setError('File size exceeds 8MB limit. Please upload a smaller document.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      setDoc(uploadEvent.target.result);
      setFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitDocuments = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!govtIdNumber.trim()) {
      setError('Please provide your Government ID number.');
      return;
    }
    if (!govtIdDocument) {
      setError('Please upload a scanned copy or clear image of your Government ID.');
      return;
    }
    if (!houseBondNumber.trim()) {
      setError('Please provide your House Bond or Property Certificate number.');
      return;
    }
    if (!houseBondDocument) {
      setError('Please upload a copy of your House Bond or Property Ownership Certificate.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        username: !identifier.includes('@') ? identifier.trim() : null,
        email: identifier.includes('@') ? identifier.trim() : null,
        govtIdType,
        govtIdNumber: govtIdNumber.trim(),
        govtIdDocument,
        houseBondType,
        houseBondNumber: houseBondNumber.trim(),
        houseBondDocument,
        communityName: communityName.trim(),
        communityAddress: communityAddress.trim(),
        remarks: remarks.trim(),
      };

      const res = await authAPI.submitVerificationDocuments(payload);
      setSuccess(res.data?.message || 'Verification documents submitted successfully! Platform administrator has been notified.');
      setShowEditForm(false);

      if (user) {
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        storedUser.status = 'PENDING_VERIFICATION';
        localStorage.setItem('user', JSON.stringify(storedUser));
        fetchVerificationDetails();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit verification documents. Please verify your inputs.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        email: identifier.includes('@') ? identifier.trim() : null,
        username: !identifier.includes('@') ? identifier.trim() : null,
        code: otpCode.trim(),
      };

      const res = await authAPI.verifyAdmin(payload);
      setSuccess(res.data?.message || 'Verification successful! Your Community Admin account is now active.');

      if (user) {
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        storedUser.status = 'ACTIVE';
        localStorage.setItem('user', JSON.stringify(storedUser));
      }

      setTimeout(() => {
        if (user) {
          navigate('/dashboard');
        } else {
          navigate('/login');
        }
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. Please check the code and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!identifier || identifier.trim().length === 0) {
      setError('Please enter your email or username to resend code.');
      return;
    }

    setOtpResending(true);
    setError('');
    setSuccess('');

    try {
      const res = await authAPI.resendVerification({ identifier: identifier.trim() });
      setSuccess(res.data?.message || 'A new verification code has been dispatched.');
      setOtpCooldown(45);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend code. Please verify your details.');
    } finally {
      setOtpResending(false);
    }
  };

  const currentStatus = verificationDetails?.status || user?.status || 'PENDING_VERIFICATION';
  const isApproved = currentStatus === 'ACTIVE';
  const isRejected = currentStatus === 'REJECTED';
  const isPendingReview = currentStatus === 'PENDING_VERIFICATION';
  const hasSubmittedDocs = Boolean(verificationDetails?.govtIdDocument || verificationDetails?.houseBondDocument);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-900 px-4 py-12 relative overflow-hidden font-sans">
      <div className="w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl absolute -top-20 -left-20 pointer-events-none" />
      <div className="w-96 h-96 bg-blue-600/10 rounded-full blur-3xl absolute -bottom-20 -right-20 pointer-events-none" />

      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-6 sm:p-10 relative z-10 border border-slate-100 animate-fade-in-up">
        
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 text-2xl shadow-inner">
              🛡️
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-800">
                Community Admin Verification
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Submit Government ID & Property Ownership Certificate for Platform Review
              </p>
            </div>
          </div>

          <div className="text-right">
            <span
              className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full ${
                isApproved
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : isRejected
                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}
            >
              {isApproved ? 'Approved & Active' : isRejected ? 'Action Required: Rejected' : 'Under Review'}
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-semibold text-rose-700 flex items-start gap-2.5">
            <span className="text-base leading-none">⚠️</span>
            <div className="space-y-0.5">
              <span className="font-bold block">Submission Alert:</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800 flex items-start gap-2.5">
            <span className="text-base leading-none">✅</span>
            <div className="space-y-0.5">
              <span className="font-bold block">Status Updated:</span>
              <span>{success}</span>
            </div>
          </div>
        )}

        {isApproved && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 text-center space-y-4 mb-6">
            <div className="text-4xl">🎉</div>
            <h3 className="text-lg font-black text-emerald-900">Your Account is Verified & Active!</h3>
            <p className="text-xs text-emerald-700 max-w-md mx-auto leading-relaxed">
              Your Government ID and House Bond documents have been approved by the platform administrator. You now have full authorization to onboard apartments, manage households, register smart meters, and manage billing.
            </p>
            {verificationDetails?.adminReviewComments && (
              <div className="bg-white/80 rounded-2xl p-3 max-w-md mx-auto text-left border border-emerald-200 text-xs">
                <span className="font-bold text-emerald-900 block mb-0.5">Reviewer Notes:</span>
                <span className="text-emerald-800">{verificationDetails.adminReviewComments}</span>
              </div>
            )}
            <div className="pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
              >
                <span>Go to Community Dashboard</span>
                <span>➔</span>
              </Link>
            </div>
          </div>
        )}

        {isRejected && (
          <div className="mb-6 rounded-3xl bg-rose-50 border-2 border-rose-300 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-900 font-black text-sm">
                <span className="text-lg">❌</span>
                <span>Application Rejected by Platform Administrator</span>
              </div>
              {verificationDetails?.reviewedAt && (
                <span className="text-[10px] text-rose-700 font-mono">
                  {new Date(verificationDetails.reviewedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-rose-200 text-xs text-rose-900">
              <span className="font-bold text-rose-800 uppercase tracking-wider text-[10px] block mb-1">
                Required Updates & Reason:
              </span>
              <p className="font-medium leading-relaxed">
                {verificationDetails?.adminReviewComments || 'The submitted documents could not be validated. Please provide a clear, valid Government ID and Property Ownership Certificate / House Bond.'}
              </p>
              {verificationDetails?.reviewedBy && (
                <div className="mt-2 text-[10px] text-rose-600">
                  Reviewed by: <strong className="text-rose-800">{verificationDetails.reviewedBy}</strong>
                </div>
              )}
            </div>

            <div className="text-xs text-rose-800">
              Please review the administrator comments above and re-upload clear, authentic copies of the requested documents below.
            </div>
          </div>
        )}

        {isPendingReview && hasSubmittedDocs && !showEditForm && !isApproved && (
          <div className="mb-6 rounded-3xl bg-amber-50/80 border border-amber-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">⏳</span>
              <div>
                <h3 className="text-sm font-black text-amber-900">Documents Submitted & Under Review</h3>
                <p className="text-xs text-amber-700">
                  Platform Administrators have been alerted to inspect your verification application.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-2xl border border-amber-100 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Government ID
                </span>
                <span className="font-black text-slate-800">{verificationDetails?.govtIdType}</span>
                <span className="text-slate-500 font-mono text-[11px] block">{verificationDetails?.govtIdNumber}</span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  House Bond / Certificate
                </span>
                <span className="font-black text-slate-800">{verificationDetails?.houseBondType}</span>
                <span className="text-slate-500 font-mono text-[11px] block">{verificationDetails?.houseBondNumber}</span>
              </div>

              {verificationDetails?.communityName && (
                <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Community Property
                  </span>
                  <span className="font-bold text-slate-800">{verificationDetails.communityName}</span>
                  {verificationDetails.communityAddress && (
                    <span className="text-slate-500 text-[11px] block">{verificationDetails.communityAddress}</span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-amber-800 font-medium">
                You will receive an automated email as soon as your application is approved.
              </span>
              <button
                type="button"
                onClick={() => setShowEditForm(true)}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs"
              >
                Update Documents ✏️
              </button>
            </div>
          </div>
        )}

        <div className="flex border-b border-slate-100 mb-6 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('DOCUMENTS')}
            className={`pb-3 px-4 transition-all relative ${
              activeTab === 'DOCUMENTS'
                ? 'text-blue-600 border-b-2 border-blue-600 font-black'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            📄 Document Verification (Govt ID & House Bond)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('OTP')}
            className={`pb-3 px-4 transition-all relative ${
              activeTab === 'OTP'
                ? 'text-blue-600 border-b-2 border-blue-600 font-black'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            🔐 6-Digit Email OTP
          </button>
        </div>

        {activeTab === 'DOCUMENTS' && (!hasSubmittedDocs || showEditForm || isRejected) && (
          <form onSubmit={handleSubmitDocuments} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Admin Username or Email
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. admin@society.com or your_username"
                required
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>

            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="flex items-center gap-2 text-xs font-black text-slate-800">
                <span className="text-base">🪪</span>
                <span>1. Government ID Verification</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Government ID Type
                  </label>
                  <select
                    value={govtIdType}
                    onChange={(e) => setGovtIdType(e.target.value)}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                  >
                    <option value="Aadhaar Card">Aadhaar Card</option>
                    <option value="PAN Card">Permanent Account Number (PAN)</option>
                    <option value="Voter ID">Voter ID Card</option>
                    <option value="Passport">Passport</option>
                    <option value="Driving License">Driving License</option>
                    <option value="Government Employee ID">Government Employee ID</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    ID Number / Identifier
                  </label>
                  <input
                    type="text"
                    required
                    value={govtIdNumber}
                    onChange={(e) => setGovtIdNumber(e.target.value)}
                    placeholder="e.g. 5421 8976 1234 or ABCDE1234F"
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Upload Scanned Government ID (Image / PDF)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,.pdf"
                    onChange={(e) => handleFileUpload(e, setGovtIdDocument, setGovtIdFileName)}
                    className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                </div>
                {govtIdFileName && (
                  <div className="mt-2 text-[11px] font-semibold text-emerald-600 flex items-center gap-1.5">
                    <span>📎</span>
                    <span>Attached: {govtIdFileName}</span>
                  </div>
                )}
                {govtIdDocument && govtIdDocument.startsWith('data:image') && (
                  <div className="mt-2 max-w-[200px] border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                    <img src={govtIdDocument} alt="Govt ID Preview" className="h-24 w-full object-cover" />
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="flex items-center gap-2 text-xs font-black text-slate-800">
                <span className="text-base">📜</span>
                <span>2. House Bond / Property Ownership Certificate</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Document / Certificate Type
                  </label>
                  <select
                    value={houseBondType}
                    onChange={(e) => setHouseBondType(e.target.value)}
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                  >
                    <option value="Sale Deed / Title Deed">Sale Deed / Title Deed</option>
                    <option value="Registered Society Agreement / Bond">Registered Society Agreement / House Bond</option>
                    <option value="Property Tax Assessment Receipt">Property Tax Assessment Receipt</option>
                    <option value="Possession / Allotment Letter">Possession / Allotment Letter</option>
                    <option value="Society Registration Certificate">Society Registration Certificate</option>
                    <option value="Society Share Certificate">Society Share Certificate</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Document / Registration Number
                  </label>
                  <input
                    type="text"
                    required
                    value={houseBondNumber}
                    onChange={(e) => setHouseBondNumber(e.target.value)}
                    placeholder="e.g. DOC-2024/9871 or BND-88421"
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Upload Scanned House Bond / Certificate (Image / PDF)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,.pdf"
                    onChange={(e) => handleFileUpload(e, setHouseBondDocument, setHouseBondFileName)}
                    className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                </div>
                {houseBondFileName && (
                  <div className="mt-2 text-[11px] font-semibold text-emerald-600 flex items-center gap-1.5">
                    <span>📎</span>
                    <span>Attached: {houseBondFileName}</span>
                  </div>
                )}
                {houseBondDocument && houseBondDocument.startsWith('data:image') && (
                  <div className="mt-2 max-w-[200px] border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                    <img src={houseBondDocument} alt="House Bond Preview" className="h-24 w-full object-cover" />
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="flex items-center gap-2 text-xs font-black text-slate-800">
                <span className="text-base">🏢</span>
                <span>3. Community & Property Details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Apartment / Community Name
                  </label>
                  <input
                    type="text"
                    value={communityName}
                    onChange={(e) => setCommunityName(e.target.value)}
                    placeholder="e.g. SP Apartments or Sunrise Heights"
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Property Address / Location
                  </label>
                  <input
                    type="text"
                    value={communityAddress}
                    onChange={(e) => setCommunityAddress(e.target.value)}
                    placeholder="e.g. 12th Cross, Indiranagar, Bengaluru"
                    className="w-full text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                  Additional Notes / Remarks for Platform Reviewer
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Provide any additional registration context or reference contact..."
                  className="w-full text-xs font-medium text-slate-800 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Submitting Documents...</span>
                  </>
                ) : (
                  <>
                    <span>📤</span>
                    <span>Submit Documents for Platform Admin Review</span>
                  </>
                )}
              </button>

              {showEditForm && hasSubmittedDocs && (
                <button
                  type="button"
                  onClick={() => setShowEditForm(false)}
                  className="px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}

        {activeTab === 'OTP' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Registered Email or Username
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. admin@society.com or your_username"
                required
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                required
                className="w-full text-center tracking-[0.5em] text-2xl font-mono font-bold px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:tracking-normal placeholder:text-sm"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Check your registered inbox or spam folder for your 6-digit verification code.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? 'Verifying Account...' : 'Verify Admin Account via OTP'}
            </button>

            <div className="pt-2 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={otpResending || otpCooldown > 0}
                className="font-bold text-blue-600 hover:text-blue-700 disabled:text-slate-400 transition-colors"
              >
                {otpCooldown > 0 ? `Resend code in ${otpCooldown}s` : otpResending ? 'Dispatching...' : 'Resend OTP Code'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
          <Link
            to={user ? '/dashboard' : '/login'}
            className="font-bold text-slate-500 hover:text-slate-800 transition-colors"
          >
            {user ? '← Back to Dashboard' : '← Back to Login'}
          </Link>

          <span className="text-[11px] text-slate-400">
            HydroTrack Smart Water Platform
          </span>
        </div>
      </div>
    </div>
  );
};

export default VerifyAdmin;
