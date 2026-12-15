import React, { useState } from 'react';
import { billingAPI } from '../services/api';

const RazorpayPaymentModal = ({ bill, onClose, onSuccess }) => {
  const [activeTab, setActiveTab] = useState('UPI'); // UPI, CARD, NETBANKING
  const [upiId, setUpiId] = useState('sripurna@okhdfcbank');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [cardCvv, setCardCvv] = useState('888');
  const [cardName, setCardName] = useState(bill.residentName || 'Sripurna');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  
  const [status, setStatus] = useState('IDLE'); // IDLE, PROCESSING, SUCCESS, ERROR
  const [processStep, setProcessStep] = useState('');
  const [paymentResult, setPaymentResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  if (!bill) return null;

  const popularBanks = [
    { name: 'HDFC Bank', code: 'HDFC', icon: '🏦' },
    { name: 'State Bank of India', code: 'SBI', icon: '🏛️' },
    { name: 'ICICI Bank', code: 'ICICI', icon: '💳' },
    { name: 'Axis Bank', code: 'UTIB', icon: '🏢' },
    { name: 'Kotak Mahindra', code: 'KKBK', icon: '💼' },
    { name: 'Punjab National Bank', code: 'PUNB', icon: '🏦' },
  ];

  const handlePay = async (e) => {
    e?.preventDefault();
    setStatus('PROCESSING');
    setErrorMessage('');
    
    // Generate dummy Razorpay payment ID (format: pay_XXXXX)
    const randomSuffix = Math.random().toString(36).substring(2, 10).toUpperCase();
    const generatedPaymentId = `pay_RzP${randomSuffix}`;
    const methodString = `RAZORPAY_${activeTab}`;

    try {
      setProcessStep('Connecting to Razorpay gateway...');
      await new Promise((r) => setTimeout(r, 600));

      setProcessStep('Verifying payment credentials with issuing bank...');
      await new Promise((r) => setTimeout(r, 700));

      setProcessStep('Authorizing payment...');
      await new Promise((r) => setTimeout(r, 600));

      const payload = {
        status: 'PAID',
        paymentMethod: methodString,
        notes: `Razorpay Online Payment (Ref: ${generatedPaymentId})`,
        verifiedByAdmin: false,
      };

      const res = await billingAPI.payRazorpay(bill.id, payload);

      setPaymentResult({
        paymentId: generatedPaymentId,
        amount: bill.totalAmount,
        method: methodString,
        bill: res.data,
      });
      setStatus('SUCCESS');

      if (onSuccess) {
        onSuccess(res.data);
      }
    } catch (err) {
      console.error('Payment error:', err);
      const msg = err.response?.data?.message || err.response?.data || 'Failed to process Razorpay payment.';
      setErrorMessage(typeof msg === 'string' ? msg : 'Payment authorization failed.');
      setStatus('ERROR');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
      <div className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-md w-full border border-slate-200">
        
        {/* Razorpay Authentic Brand Header */}
        <div className="bg-[#0c2340] text-white p-5 relative">
          <button
            onClick={onClose}
            disabled={status === 'PROCESSING'}
            className="absolute top-4 right-4 text-slate-400 hover:text-white text-lg transition-colors leading-none disabled:opacity-30"
          >
            ✕
          </button>

          <div className="flex items-center gap-2 mb-1">
            {/* Razorpay Brand Badge */}
            <div className="flex items-center gap-1.5 bg-[#02042b] border border-blue-400/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-blue-400 tracking-wide uppercase">
              <span className="text-xs">⚡</span> Razorpay Gateway
            </div>
            <span className="bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">
              Demo Mode
            </span>
          </div>

          <div className="mt-2 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-100">HydroTrack Water Association</h2>
              <p className="text-[11px] text-slate-300">
                Invoice #{bill.invoiceNumber} • Flat {bill.household?.flatNumber || 'SP-101'}
              </p>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Amount Due</div>
              <div className="text-2xl font-black text-emerald-400">₹{bill.totalAmount.toFixed(2)}</div>
            </div>
          </div>
        </div>

        {/* Modal Content Body */}
        <div className="p-6">
          {status === 'IDLE' && (
            <div className="space-y-5">
              {/* Payment Mode Navigation Tabs */}
              <div className="flex rounded-2xl bg-slate-100 p-1 gap-1 text-xs font-bold text-slate-600">
                <button
                  type="button"
                  onClick={() => setActiveTab('UPI')}
                  className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'UPI' ? 'bg-white text-blue-600 shadow-sm' : 'hover:text-slate-900'
                  }`}
                >
                  <span>📱</span> UPI / QR
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('CARD')}
                  className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'CARD' ? 'bg-white text-blue-600 shadow-sm' : 'hover:text-slate-900'
                  }`}
                >
                  <span>💳</span> Card
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('NETBANKING')}
                  className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'NETBANKING' ? 'bg-white text-blue-600 shadow-sm' : 'hover:text-slate-900'
                  }`}
                >
                  <span>🏛️</span> NetBanking
                </button>
              </div>

              {/* Tab 1: UPI / QR */}
              {activeTab === 'UPI' && (
                <div className="space-y-4">
                  {/* Simulated QR Box */}
                  <div className="border border-dashed border-blue-200 bg-blue-50/50 rounded-2xl p-4 text-center flex flex-col items-center">
                    <div className="w-24 h-24 bg-white p-2 rounded-xl shadow-inner border border-slate-200 flex items-center justify-center">
                      <div className="w-20 h-20 bg-slate-900 rounded-lg p-1 grid grid-cols-5 gap-0.5">
                        {Array.from({ length: 25 }).map((_, i) => (
                          <div
                            key={i}
                            className={`${
                              (i % 2 === 0 || i % 3 === 0) && i !== 12 ? 'bg-white' : 'bg-slate-900'
                            } rounded-xs`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="mt-2 text-[11px] font-bold text-slate-800">
                      Scan QR with Google Pay, PhonePe, Paytm, or BHIM
                    </div>
                    <p className="text-[10px] text-slate-500">Or enter your UPI ID below to pay directly</p>
                  </div>

                  {/* UPI ID Input */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">UPI ID / VPA</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@bank"
                        className="w-full text-xs rounded-xl border border-slate-200 p-2.5 pr-20 font-medium focus:border-blue-500 focus:outline-none"
                      />
                      <span className="absolute right-2 top-2 text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                        ✓ Verified
                      </span>
                    </div>
                    {/* Quick UPI tags */}
                    <div className="flex gap-1.5 mt-2 flex-wrap text-[10px]">
                      {['@okhdfcbank', '@okaxis', '@paytm', '@ybl'].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setUpiId((prev) => (prev.includes('@') ? prev.split('@')[0] + tag : prev + tag))}
                          className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold transition-colors"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Credit / Debit Card */}
              {activeTab === 'CARD' && (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-slate-700">Card Number</label>
                      <button
                        type="button"
                        onClick={() => {
                          setCardNumber('4242 4242 4242 4242');
                          setCardExpiry('08/29');
                          setCardCvv('789');
                        }}
                        className="text-[10px] text-blue-600 hover:underline font-bold"
                      >
                        Auto-fill Test Card
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 •••• •••• 4242"
                        className="w-full text-xs font-mono rounded-xl border border-slate-200 p-2.5 pl-9 focus:border-blue-500 focus:outline-none"
                      />
                      <span className="absolute left-2.5 top-2.5 text-sm">💳</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full text-xs font-mono rounded-xl border border-slate-200 p-2.5 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">CVV</label>
                      <input
                        type="password"
                        maxLength="3"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="•••"
                        className="w-full text-xs font-mono rounded-xl border border-slate-200 p-2.5 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Cardholder Name</label>
                    <input
                      type="text"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="Name on Card"
                      className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Tab 3: NetBanking */}
              {activeTab === 'NETBANKING' && (
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-700">Select Bank</label>
                  <div className="grid grid-cols-2 gap-2">
                    {popularBanks.map((bank) => (
                      <button
                        key={bank.code}
                        type="button"
                        onClick={() => setSelectedBank(bank.name)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                          selectedBank === bank.name
                            ? 'border-blue-600 bg-blue-50/70 shadow-xs'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-base">{bank.icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 truncate">{bank.name}</div>
                          <div className="text-[9px] text-slate-400">{bank.code}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="button"
                onClick={handlePay}
                className="w-full bg-[#0c2340] hover:bg-[#13335c] text-white font-bold py-3.5 px-4 rounded-2xl text-xs transition-all shadow-md flex items-center justify-center gap-2 group"
              >
                <span>🔒</span>
                <span>Pay ₹{bill.totalAmount.toFixed(2)} Securely</span>
                <span className="group-hover:translate-x-0.5 transition-transform">→</span>
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 font-medium">
                <span>🛡️ 256-bit End-to-End SSL Encrypted</span>
                <span>•</span>
                <span>Razorpay Demo Simulation</span>
              </div>
            </div>
          )}

          {/* Processing State */}
          {status === 'PROCESSING' && (
            <div className="py-10 text-center space-y-4">
              <div className="inline-block relative">
                <div className="w-14 h-14 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center text-sm">💧</div>
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Processing Payment</h3>
                <p className="text-xs text-blue-600 font-semibold mt-1 animate-pulse">{processStep}</p>
                <p className="text-[10px] text-slate-400 mt-2">Please do not close or refresh this window.</p>
              </div>
            </div>
          )}

          {/* Success State */}
          {status === 'SUCCESS' && paymentResult && (
            <div className="py-6 text-center space-y-4 animate-fade-in-up">
              <div className="w-16 h-16 bg-emerald-100 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center text-2xl mx-auto shadow-sm">
                ✓
              </div>
              <div>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full">
                  Payment Captured
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">Payment Successful!</h3>
                <p className="text-xs text-slate-600 mt-1">
                  ₹{paymentResult.amount.toFixed(2)} has been recorded for Flat {bill.household?.flatNumber || 'SP-101'}.
                </p>
              </div>

              {/* Transaction Receipt Box */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-left text-xs space-y-1.5 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans text-[10px]">Payment ID:</span>
                  <span className="font-bold text-slate-800">{paymentResult.paymentId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans text-[10px]">Method:</span>
                  <span className="font-bold text-blue-600">{paymentResult.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans text-[10px]">Invoice:</span>
                  <span className="font-bold text-slate-800">#{bill.invoiceNumber}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-slate-400 font-sans text-[10px]">Verification:</span>
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                    ⏳ Awaiting Admin Verification
                  </span>
                </div>
              </div>

              <p className="text-[10px] text-slate-500">
                Building management has been notified. The administrator will manually verify your payment.
              </p>

              <button
                type="button"
                onClick={onClose}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-2xl text-xs transition-all shadow-sm"
              >
                Done / View Updated Status
              </button>
            </div>
          )}

          {/* Error State */}
          {status === 'ERROR' && (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-2xl mx-auto">
                ⚠️
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Payment Failed</h3>
                <p className="text-xs text-red-600 mt-1">{errorMessage}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStatus('IDLE')}
                  className="flex-1 bg-slate-900 text-white font-bold py-2.5 rounded-xl text-xs hover:bg-slate-800"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RazorpayPaymentModal;