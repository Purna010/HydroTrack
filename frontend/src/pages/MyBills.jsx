import React, { useState, useEffect } from 'react';
import { billingAPI, notificationAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import RazorpayPaymentModal from '../components/RazorpayPaymentModal';

const MyBills = () => {
  const { user } = useAuth();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedBill, setSelectedBill] = useState(null);
  const [razorpayBill, setRazorpayBill] = useState(null);
  const [sendingEmailId, setSendingEmailId] = useState(null);

  const handleSendBillEmail = async (billId) => {
    try {
      setSendingEmailId(billId);
      setError('');
      setSuccessMessage('');
      const res = await notificationAPI.sendBillNotification(billId);
      setSuccessMessage(`Invoice successfully dispatched via Brevo to your registered email (${res.data?.recipient})!`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dispatch invoice to your email.');
    } finally {
      setSendingEmailId(null);
    }
  };

  useEffect(() => {
    fetchResidentBills(true);

    const pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        billingAPI.getResidentBills()
          .then((res) => {
            setBills(res.data || []);
          })
          .catch(() => {});
      }
    }, 3500);

    const onFocus = () => {
      fetchResidentBills(false);
    };
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const fetchResidentBills = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const res = await billingAPI.getResidentBills();
      setBills(res.data || []);
    } catch (err) {
      setError('Failed to load your bills.');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const handleDownloadPdf = async (bill) => {
    try {
      await billingAPI.downloadInvoicePdf(bill.id, bill.invoiceNumber);
    } catch (err) {
      setError('Failed to download PDF invoice.');
    }
  };

  const pendingBill = bills.find((b) => b.status === 'UNPAID');
  const paidBills = bills.filter((b) => b.status === 'PAID');
  const latestPaidBill = paidBills.length > 0 ? paidBills[0] : null;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Water Invoices & Bills</h1>
        <p className="text-sm text-slate-500">
          Review your water consumption charges, pending dues, and pay online with Razorpay for Flat {user?.flatNumber || 'N/A'}.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 p-4 text-xs font-semibold text-red-600 border border-red-100">
          ⚠️ {error}
        </div>
      )}

      {successMessage && (
        <div className="rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 border border-emerald-200 animate-fade-in-up flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>🎉</span>
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage('')} className="text-emerald-600 font-bold hover:text-emerald-900">
            ✕
          </button>
        </div>
      )}

      {pendingBill ? (
        <div className="rounded-3xl border border-amber-300 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="bg-amber-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full tracking-wider">
                🔴 Payment Due
              </span>
              <span className="text-xs font-mono font-bold text-slate-500">
                #{pendingBill.invoiceNumber}
              </span>
            </div>
            <h2 className="text-3xl font-black text-slate-900">
              ₹{pendingBill.totalAmount.toFixed(2)}{' '}
              <span className="text-xs font-normal text-slate-500">Total Payable</span>
            </h2>
            <p className="text-xs text-slate-600">
              Due Date: <strong className="text-amber-800">{pendingBill.dueDate}</strong> • Consumption: <strong>{pendingBill.totalConsumptionKl} kL</strong> (Water: ₹{pendingBill.waterCharges} + Fixed: ₹{pendingBill.fixedCharges})
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setRazorpayBill(pendingBill)}
              className="bg-gradient-to-r from-blue-700 to-[#0c2340] hover:from-blue-800 hover:to-[#08182b] text-white text-xs font-bold px-5 py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group"
            >
              <span className="text-amber-300 font-black">⚡</span>
              <span>Pay with Razorpay</span>
              <span className="group-hover:translate-x-0.5 transition-transform text-slate-300">→</span>
            </button>
            <button
              onClick={() => setSelectedBill(pendingBill)}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold px-4 py-3 rounded-xl shadow-xs transition-all text-center"
            >
              📄 View Breakdown
            </button>
            <button
              onClick={() => handleDownloadPdf(pendingBill)}
              className="bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold px-4 py-3 rounded-xl shadow-xs transition-all text-center flex items-center justify-center gap-1.5"
              title="Download PDF Invoice"
            >
              <span>📥</span>
              <span>PDF</span>
            </button>
            <button
              onClick={() => handleSendBillEmail(pendingBill.id)}
              disabled={sendingEmailId === pendingBill.id}
              className="bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold px-4 py-3 rounded-xl shadow-xs transition-all text-center flex items-center justify-center gap-1.5 disabled:opacity-50"
              title="Dispatch invoice via Brevo to your registered email"
            >
              <span>📧</span>
              <span>{sendingEmailId === pendingBill.id ? 'Sending...' : 'Email Invoice'}</span>
            </button>
          </div>
        </div>
      ) : latestPaidBill && !latestPaidBill.verifiedByAdmin ? (
        <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent p-6 shadow-sm flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">⏳</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-blue-600 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                  ⚡ Razorpay Payment Submitted
                </span>
                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                  Awaiting Admin Verification
                </span>
              </div>
              <h2 className="text-sm font-bold text-slate-900 mt-1">
                Bill #{latestPaidBill.invoiceNumber} paid via Razorpay (₹{latestPaidBill.totalAmount.toFixed(2)})
              </h2>
              <p className="text-xs text-slate-600">
                Your payment reference has been recorded. The apartment administrator will manually verify your payment shortly.
              </p>
            </div>
          </div>
          <button
            onClick={() => setSelectedBill(latestPaidBill)}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold px-4 py-2 rounded-xl shadow-sm"
          >
            📄 View Receipt
          </button>
        </div>
      ) : (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-sm flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🎉</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-emerald-600 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                  ✓ Verified by Admin
                </span>
              </div>
              <h2 className="text-sm font-bold text-emerald-900 mt-1">All Caught Up!</h2>
              <p className="text-xs text-emerald-700">
                You have no pending unpaid water bills. Thank you for your timely payments!
              </p>
            </div>
          </div>
          {latestPaidBill && (
            <button
              onClick={() => setSelectedBill(latestPaidBill)}
              className="bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-800 text-xs font-bold px-4 py-2 rounded-xl shadow-sm"
            >
              📄 View Receipt
            </button>
          )}
        </div>
      )}

      <div className="rounded-3xl bg-white border border-slate-100 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Billing & Invoice History</h2>
            <p className="text-xs text-slate-400">All generated water bills and payment status for your flat</p>
          </div>
          <span className="text-[10px] text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full font-semibold">
            🔄 Live Synchronized
          </span>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-3">Invoice #</th>
                <th className="py-3 px-3">Bill Date</th>
                <th className="py-3 px-3">Consumption</th>
                <th className="py-3 px-3">Charges Breakdown</th>
                <th className="py-3 px-3">Total Amount</th>
                <th className="py-3 px-3">Payment Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {bills.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-3 font-mono font-bold text-slate-800">
                    {b.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-3 text-slate-600 font-medium">
                    {b.billDate}
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="font-bold text-blue-600">{b.totalConsumptionKl} kL</span>
                  </td>
                  <td className="py-3.5 px-3 text-slate-500">
                    ₹{b.waterCharges} (Water) + ₹{b.fixedCharges} (Fixed)
                  </td>
                  <td className="py-3.5 px-3 font-bold text-slate-900 text-sm">
                    ₹{b.totalAmount.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-3">
                    {b.status === 'PAID' ? (
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                          <span>🟢</span>
                          <span>PAID</span>
                          {b.paymentMethod?.includes('RAZORPAY') && (
                            <span className="text-blue-600 font-black text-[9px] bg-blue-100/80 px-1 rounded">
                              ⚡ RAZORPAY
                            </span>
                          )}
                        </span>
                        <div>
                          {b.verifiedByAdmin ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                              ✓ Verified by Admin
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-md animate-pulse">
                              ⏳ Awaiting Admin Verification
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full text-[10px] font-bold">
                        <span>🔴</span>
                        <span>UNPAID</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {b.status === 'UNPAID' && (
                        <button
                          onClick={() => setRazorpayBill(b)}
                          className="text-[10px] font-bold text-white bg-[#0c2340] hover:bg-[#13335c] px-2.5 py-1.5 rounded-xl transition-all shadow-xs flex items-center gap-1"
                        >
                          <span>⚡</span> Pay (Razorpay)
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedBill(b)}
                        className="text-[10px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-2.5 py-1.5 rounded-xl transition-all"
                      >
                        {b.status === 'PAID' ? 'Receipt 📄' : 'View'}
                      </button>
                      <button
                        onClick={() => handleDownloadPdf(b)}
                        className="text-[10px] font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2 py-1.5 rounded-xl transition-all flex items-center gap-1"
                        title="Download PDF Invoice"
                      >
                        <span>📥</span> PDF
                      </button>
                      <button
                        onClick={() => handleSendBillEmail(b.id)}
                        disabled={sendingEmailId === b.id}
                        className="text-[10px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-1.5 rounded-xl transition-all flex items-center gap-1 disabled:opacity-50"
                        title="Dispatch invoice via Brevo to your email"
                      >
                        <span>📧</span> {sendingEmailId === b.id ? '...' : 'Email'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {bills.length === 0 && !loading && (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-slate-400 text-xs">
                    No billing records found for your flat yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBill && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">💧</span>
                <div>
                  <h3 className="text-base font-black tracking-tight text-slate-800 uppercase">HydroTrack Tax Invoice</h3>
                  <p className="text-[10px] text-slate-400 font-mono font-bold">#{selectedBill.invoiceNumber}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedBill(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Resident Details</span>
                <div className="font-bold text-slate-900 mt-0.5">Flat {selectedBill.household?.flatNumber}</div>
                <div className="text-xs font-bold text-slate-800 mt-0.5">{selectedBill.residentName || selectedBill.household?.residentName || user?.fullName || 'Resident'}</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Payment Status</span>
                <div className="mt-0.5">
                  {selectedBill.status === 'PAID' ? (
                    <div className="space-y-0.5">
                      <span className="inline-block bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                        🟢 PAID ({selectedBill.paymentMethod || 'ONLINE'})
                      </span>
                      <div>
                        {selectedBill.verifiedByAdmin ? (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                            ✓ Verified by Admin
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                            ⏳ Verification Pending
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <span className="inline-block bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                      🔴 UNPAID (Due: {selectedBill.dueDate})
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">Invoice Date: {selectedBill.billDate}</div>
              </div>
            </div>

            <div className="border border-slate-100 rounded-2xl overflow-hidden text-xs">
              <table className="w-full">
                <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase">
                  <tr>
                    <th className="py-2 px-3 text-left">Tariff Plan Description</th>
                    <th className="py-2 px-3 text-right">Qty / Reading</th>
                    <th className="py-2 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {selectedBill.excessConsumptionKl > 0 ? (
                    <>
                      <tr>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-emerald-700">🟢 Tariff Plan: Base Slab</div>
                          <div className="text-[10px] text-slate-400">@ ₹{selectedBill.baseRatePerKl || selectedBill.ratePerKl}/kL (Base Slab)</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                          {selectedBill.baseConsumptionKl} kL
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          ₹{selectedBill.baseCharges?.toFixed(2) || (selectedBill.baseConsumptionKl * selectedBill.ratePerKl).toFixed(2)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-amber-700">🔴 Tariff Plan: Excess Slab</div>
                          <div className="text-[10px] text-slate-400">@ ₹{selectedBill.excessRatePerKl}/kL (Excess Tariff)</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-600">
                          {selectedBill.excessConsumptionKl} kL
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-700">
                          ₹{selectedBill.excessCharges?.toFixed(2)}
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-emerald-700">🟢 Tariff Plan: Base Slab</div>
                        <div className="text-[10px] text-slate-400">@ ₹{selectedBill.baseRatePerKl || selectedBill.ratePerKl}/kL (Base Slab)</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {selectedBill.totalConsumptionKl} kL
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold">
                        ₹{selectedBill.waterCharges.toFixed(2)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold">Fixed Community Maintenance</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">1</td>
                    <td className="py-2.5 px-3 text-right font-bold">
                      ₹{selectedBill.fixedCharges.toFixed(2)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-bold text-slate-900 text-sm">
                    <td colSpan="2" className="py-3 px-3">Total Amount</td>
                    <td className="py-3 px-3 text-right text-blue-600">
                      ₹{selectedBill.totalAmount.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {selectedBill.notes && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[10px] text-slate-600 font-mono">
                <span className="font-sans font-bold text-slate-700">Transaction Notes: </span>
                {selectedBill.notes}
              </div>
            )}

            <div className="flex gap-3">
              {selectedBill.status === 'UNPAID' ? (
                <button
                  type="button"
                  onClick={() => {
                    const b = selectedBill;
                    setSelectedBill(null);
                    setRazorpayBill(b);
                  }}
                  className="flex-1 bg-gradient-to-r from-blue-700 to-[#0c2340] hover:from-blue-800 hover:to-[#08182b] text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <span className="text-amber-300">⚡</span>
                  <span>Pay ₹{selectedBill.totalAmount.toFixed(2)} with Razorpay</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <span>🖨️</span>
                  <span>Print Invoice Receipt</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDownloadPdf(selectedBill)}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-1.5"
                title="Download Official PDF Invoice"
              >
                <span>📥</span>
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedBill(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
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
          onSuccess={(updatedBill) => {
            fetchResidentBills(false);
            setSuccessMessage(`Payment for Invoice #${updatedBill.invoiceNumber} recorded via Razorpay!`);
            setTimeout(() => setSuccessMessage(''), 6000);
          }}
        />
      )}
    </div>
  );
};

export default MyBills;