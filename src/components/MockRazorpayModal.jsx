import React, { useEffect, useState } from 'react';
import {
  X,
  Smartphone,
  CreditCard,
  Building2,
  Wallet,
  Clock,
  Lock,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  XCircle,
  ChevronRight,
  QrCode,
  ArrowLeft,
} from 'lucide-react';
import { api } from '../api.js';

const SIDEBAR_METHODS = [
  { id: 'upi', label: 'UPI / QR', sub: 'GPay, PhonePe, Paytm', icon: Smartphone },
  { id: 'card', label: 'Card', sub: 'Visa, MasterCard, RuPay', icon: CreditCard },
  { id: 'netbanking', label: 'Netbanking', sub: 'All Indian banks', icon: Building2 },
  { id: 'wallet', label: 'Wallet', sub: 'Amazon Pay, Paytm & more', icon: Wallet },
  { id: 'paylater', label: 'Pay Later', sub: 'Simpl, LazyPay', icon: Clock },
];

const BANKS = ['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank', 'Kotak Mahindra', 'Yes Bank'];
const WALLETS = ['Amazon Pay', 'Paytm Wallet', 'Mobikwik', 'Freecharge'];

function detectCardBrand(num) {
  const clean = num.replace(/\D/g, '');
  if (clean.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(clean) || /^2[2-7]/.test(clean)) return 'Mastercard';
  if (/^6/.test(clean)) return 'RuPay';
  return 'CARD';
}

function formatCardNumber(val) {
  return val
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');
}

function MockQrSvg() {
  // Deterministic crisp QR-like vector matrix for visual realism
  const size = 21;
  const cells = [];
  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) {
        const lr = r < 7 ? r : r - (size - 7);
        const lc = c < 7 ? c : c - (size - 7);
        const on =
          lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
        if (on) cells.push(<rect key={`${r}-${c}`} x={c * 6} y={r * 6} width={6} height={6} fill="#0F172A" />);
      } else {
        const hash = (r * 37 + c * 17 + r * c) % 5;
        if (hash === 0 || hash === 2) {
          cells.push(<rect key={`${r}-${c}`} x={c * 6} y={r * 6} width={6} height={6} fill="#0F172A" />);
        }
      }
    }
  }
  return (
    <svg viewBox={`0 0 ${size * 6} ${size * 6}`} className="w-28 h-28 rounded-lg bg-white p-1.5 border border-slate-200">
      {cells}
    </svg>
  );
}

export default function MockRazorpayModal({
  open,
  amount = 0,
  merchantName = 'Zomato',
  description = 'Food Order Payment',
  customer = {},
  initialMethod = 'upi',
  onSuccess,
  onClose,
}) {
  const [rzpOrder, setRzpOrder] = useState(null);
  const [method, setMethod] = useState(initialMethod);
  const [step, setStep] = useState('select'); // 'select' | 'verify_otp' | 'verify_upi' | 'verify_bank' | 'processing' | 'success' | 'failed'

  // Method inputs
  const [upiId, setUpiId] = useState(customer?.upiId || 'aarav@okaxis');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('424');
  const [cardName, setCardName] = useState(customer?.name || 'Aarav Sharma');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [selectedWallet, setSelectedWallet] = useState('Amazon Pay');
  const [payLaterProvider, setPayLaterProvider] = useState('Simpl');

  // Verification inputs
  const [otp, setOtp] = useState('');
  const [upiTimer, setUpiTimer] = useState(300);
  const [errorInfo, setErrorInfo] = useState(null);
  const [successData, setSuccessData] = useState(null);

  // Create real Razorpay-shaped mock order on open
  useEffect(() => {
    if (!open) return;
    setStep('select');
    setMethod(initialMethod === 'cod' ? 'upi' : initialMethod || 'upi');
    setOtp('');
    setUpiTimer(300);
    setErrorInfo(null);
    setSuccessData(null);
    setRzpOrder(null);

    api.createRazorpayOrder({ amount, notes: { description, merchant: merchantName } }).then((res) => {
      if (res.ok) setRzpOrder(res.data.order);
    });
  }, [open, amount, initialMethod, description, merchantName]);

  // Countdown timer on UPI approval step
  useEffect(() => {
    if (step !== 'verify_upi') return;
    const id = setInterval(() => setUpiTimer((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [step]);

  // Close on Esc during selection
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && step !== 'processing') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, step, onClose]);

  if (!open) return null;

  const formatTimer = (secs) =>
    `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  const getMethodLabel = () => {
    if (method === 'upi') return `Razorpay UPI (${upiId})`;
    if (method === 'card') return `Razorpay ${detectCardBrand(cardNumber)} •••• ${cardNumber.replace(/\s/g, '').slice(-4)}`;
    if (method === 'netbanking') return `Razorpay Netbanking (${selectedBank})`;
    if (method === 'wallet') return `Razorpay ${selectedWallet}`;
    return `Razorpay Pay Later (${payLaterProvider})`;
  };

  const executeVerify = async (simulateOutcome = 'auto') => {
    setStep('processing');
    const orderId = rzpOrder?.id || `order_RZP_${Date.now()}`;
    const res = await api.verifyRazorpayPayment({
      razorpayOrderId: orderId,
      method,
      simulateOutcome,
      upiId,
      cardNumber,
    });

    await new Promise((r) => setTimeout(r, 750));

    if (!res.ok) {
      setErrorInfo(res.data?.error || { reason: 'Payment Failed', description: 'Bank declined this transaction.' });
      setStep('failed');
      return;
    }

    const payload = {
      ...res.data,
      method,
      methodLabel: getMethodLabel(),
    };
    setSuccessData(payload);
    setStep('success');

    setTimeout(() => {
      onSuccess(payload);
    }, 1100);
  };

  const handleContinue = () => {
    if (method === 'card') {
      if (cardNumber.replace(/\D/g, '').length < 12) return;
      setOtp('');
      setStep('verify_otp');
    } else if (method === 'upi') {
      if (!upiId.includes('@')) return;
      setUpiTimer(300);
      setStep('verify_upi');
    } else {
      setStep('verify_bank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm" onClick={() => step !== 'processing' && onClose()} />

      <div className="relative z-10 w-full sm:max-w-[740px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-slide-up flex flex-col max-h-[92vh]">
        {/* Authentic Razorpay-Style Navy Header */}
        <div className="bg-gradient-to-r from-[#072654] via-[#0B3573] to-[#124894] text-white px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#E23744] text-white font-display font-extrabold text-2xl italic flex items-center justify-center shadow-lg shrink-0">
              z
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display font-bold text-base truncate">{merchantName}</span>
                <span className="text-[9.5px] font-extrabold uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded">
                  TEST MODE
                </span>
              </div>
              <div className="text-xs text-blue-100/90 truncate">{description}</div>
              <div className="font-display text-xl font-extrabold mt-0.5 tracking-tight">₹{amount.toLocaleString('en-IN')}</div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            {step !== 'processing' && step !== 'success' && (
              <button
                onClick={onClose}
                aria-label="Close payment"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <div className="hidden sm:flex items-center gap-1 text-[10px] text-blue-100/80 font-mono">
              <Lock className="w-3 h-3" /> {rzpOrder?.id || 'Creating order...'}
            </div>
          </div>
        </div>

        {/* Customer Contact Strip */}
        <div className="bg-[#EEF4FC] border-b border-[#D8E5F8] px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#1E3A5F]">
          <span className="font-semibold">
            {customer?.phone || '+91 98765 43210'} &nbsp;•&nbsp; {customer?.email || 'customer@example.com'}
          </span>
          <span className="font-bold text-[#0B3573] flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Razorpay Trusted Business
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {step === 'select' && (
            <div className="grid sm:grid-cols-12 min-h-[370px]">
              {/* Left Payment Method Tabs */}
              <div className="sm:col-span-4 bg-[#F7F9FC] border-b sm:border-b-0 sm:border-r border-[#E6ECF5] p-2 sm:p-2.5 flex sm:flex-col gap-1 overflow-x-auto no-scrollbar">
                <div className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 pt-1.5 pb-1">
                  Payment Options
                </div>
                {SIDEBAR_METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setMethod(m.id)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer shrink-0 sm:w-full ${
                        active
                          ? 'bg-white text-[#072654] shadow-sm border border-[#CBD8EC] font-bold'
                          : 'text-slate-600 hover:bg-white/70 border border-transparent'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#2B84EA]' : 'text-slate-400'}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-tight whitespace-nowrap">{m.label}</div>
                        <div className="hidden sm:block text-[10px] text-slate-400 truncate mt-0.5">{m.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Active Method Form */}
              <div className="sm:col-span-8 p-5 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  {/* UPI / QR */}
                  {method === 'upi' && (
                    <>
                      <div className="flex items-center gap-4 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-3.5">
                        <MockQrSvg />
                        <div className="space-y-1.5">
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-[#072654]">
                            <QrCode className="w-4 h-4 text-[#2B84EA]" /> Scan with any UPI App
                          </div>
                          <p className="text-[11px] text-slate-500">GPay, PhonePe, Paytm, BHIM &amp; more</p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {['okaxis', 'ybl', 'paytm'].map((handle) => (
                              <button
                                key={handle}
                                type="button"
                                onClick={() => setUpiId(`aarav@${handle}`)}
                                className="text-[10px] font-bold bg-white border border-slate-300 px-2 py-1 rounded-lg hover:border-[#2B84EA] cursor-pointer"
                              >
                                @{handle}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Or Pay using UPI ID</label>
                        <input
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="username@okaxis"
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#2B84EA] focus:ring-2 focus:ring-[#2B84EA]/15"
                        />
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <button
                            type="button"
                            onClick={() => setUpiId('aarav@okaxis')}
                            className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md cursor-pointer"
                          >
                            Test Success UPI
                          </button>
                          <button
                            type="button"
                            onClick={() => setUpiId('fail@upi')}
                            className="text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-md cursor-pointer"
                          >
                            Test Timeout UPI
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Card */}
                  {method === 'card' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">Enter Card Details</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCardNumber('4242 4242 4242 4242')}
                            className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded cursor-pointer"
                          >
                            Success Card
                          </button>
                          <button
                            type="button"
                            onClick={() => setCardNumber('4000 0000 0000 0002')}
                            className="text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded cursor-pointer"
                          >
                            Decline Card
                          </button>
                        </div>
                      </div>

                      <div className="relative">
                        <input
                          value={cardNumber}
                          onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                          placeholder="Card Number"
                          className="w-full px-3.5 py-2.5 pr-20 border border-slate-300 rounded-xl text-sm font-mono outline-none focus:border-[#2B84EA]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-extrabold bg-slate-100 text-[#072654] px-2 py-0.5 rounded">
                          {detectCardBrand(cardNumber)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <input
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM / YY"
                          className="px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono outline-none focus:border-[#2B84EA]"
                        />
                        <input
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="CVV"
                          type="password"
                          className="px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono outline-none focus:border-[#2B84EA]"
                        />
                      </div>
                      <input
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Cardholder Name"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#2B84EA]"
                      />
                    </div>
                  )}

                  {/* Netbanking */}
                  {method === 'netbanking' && (
                    <div className="space-y-3">
                      <div className="text-xs font-bold text-slate-700">Popular Indian Banks</div>
                      <div className="grid grid-cols-2 gap-2">
                        {BANKS.map((b) => (
                          <button
                            key={b}
                            onClick={() => setSelectedBank(b)}
                            className={`p-3 rounded-xl border text-xs font-bold text-left cursor-pointer transition-colors ${
                              selectedBank === b
                                ? 'border-[#2B84EA] bg-blue-50 text-[#072654]'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Wallets */}
                  {method === 'wallet' && (
                    <div className="space-y-3">
                      <div className="text-xs font-bold text-slate-700">Choose Wallet</div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {WALLETS.map((w) => (
                          <button
                            key={w}
                            onClick={() => setSelectedWallet(w)}
                            className={`p-3.5 rounded-xl border text-xs font-bold text-left cursor-pointer transition-colors ${
                              selectedWallet === w
                                ? 'border-[#2B84EA] bg-blue-50 text-[#072654]'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pay Later */}
                  {method === 'paylater' && (
                    <div className="space-y-3">
                      <div className="text-xs font-bold text-slate-700">Buy Now, Pay Later</div>
                      <div className="space-y-2">
                        {['Simpl', 'LazyPay', 'Amazon Pay Later'].map((p) => (
                          <button
                            key={p}
                            onClick={() => setPayLaterProvider(p)}
                            className={`w-full p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                              payLaterProvider === p
                                ? 'border-[#2B84EA] bg-blue-50 text-[#072654]'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span>{p}</span>
                            <span className="text-[10px] font-semibold text-emerald-700">0% interest</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleContinue}
                  className="w-full py-3.5 rounded-xl bg-[#2B84EA] hover:bg-[#1E6FD0] text-white font-extrabold text-sm shadow-lg shadow-blue-200 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  Pay Now ₹{amount.toLocaleString('en-IN')} <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2A: Mock 3DS Bank OTP Verification */}
          {step === 'verify_otp' && (
            <div className="p-6 sm:p-8 max-w-md mx-auto text-center space-y-5">
              <button onClick={() => setStep('select')} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> Change Payment Method
              </button>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#2B84EA]">3D Secure Bank Verification</div>
                <h3 className="font-display text-xl font-extrabold text-slate-900 mt-1">Enter One-Time Password</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Sent to {customer?.phone || '+91 98765 43210'} for card •••• {cardNumber.replace(/\s/g, '').slice(-4)}
                </p>
              </div>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="• • • • • •"
                className="w-52 mx-auto block text-center tracking-[0.5em] text-2xl font-mono font-bold py-3 border-2 border-slate-300 rounded-xl outline-none focus:border-[#2B84EA]"
              />
              <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg inline-block">
                Test OTP: <span className="font-mono font-bold">123456</span> (or click Verify directly)
              </div>
              <div className="flex gap-2.5">
                <button
                  onClick={() => executeVerify('fail')}
                  className="flex-1 py-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                >
                  Simulate Fail
                </button>
                <button
                  onClick={() => executeVerify('auto')}
                  className="flex-[1.6] py-3 rounded-xl bg-[#2B84EA] hover:bg-[#1E6FD0] text-white text-xs font-extrabold cursor-pointer"
                >
                  Verify &amp; Pay ₹{amount}
                </button>
              </div>
            </div>
          )}

          {/* Step 2B: Mock UPI Approval Countdown */}
          {step === 'verify_upi' && (
            <div className="p-6 sm:p-8 max-w-md mx-auto text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-blue-50 border border-blue-200 text-[#2B84EA] flex items-center justify-center mx-auto animate-pulse">
                <Smartphone className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-display text-xl font-extrabold text-slate-900">Approve Request in Your UPI App</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Collect request sent to <span className="font-mono font-bold text-slate-800">{upiId}</span>
                </p>
              </div>
              <div className="font-mono text-2xl font-extrabold text-[#072654] bg-slate-100 inline-block px-5 py-2 rounded-xl">
                {formatTimer(upiTimer)}
              </div>
              <div className="flex gap-2.5">
                <button
                  onClick={() => executeVerify('fail')}
                  className="flex-1 py-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                >
                  Simulate Decline
                </button>
                <button
                  onClick={() => executeVerify('auto')}
                  className="flex-[1.6] py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Approve Payment
                </button>
              </div>
            </div>
          )}

          {/* Step 2C: Mock Netbanking / Wallet Authorization */}
          {step === 'verify_bank' && (
            <div className="p-6 sm:p-8 max-w-md mx-auto text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-blue-50 border border-blue-200 text-[#072654] flex items-center justify-center mx-auto">
                <Building2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-display text-xl font-extrabold text-slate-900">
                  Mock {method === 'netbanking' ? selectedBank : method === 'wallet' ? selectedWallet : payLaterProvider} Portal
                </h3>
                <p className="text-xs text-slate-500 mt-1">Authorize ₹{amount.toLocaleString('en-IN')} for {merchantName}</p>
              </div>
              <div className="flex gap-2.5">
                <button
                  onClick={() => executeVerify('fail')}
                  className="flex-1 py-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                >
                  Failure
                </button>
                <button
                  onClick={() => executeVerify('auto')}
                  className="flex-[1.6] py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Success (Authorize)
                </button>
              </div>
            </div>
          )}

          {/* Processing */}
          {step === 'processing' && (
            <div className="p-12 text-center space-y-4">
              <Loader2 className="w-12 h-12 text-[#2B84EA] animate-spin mx-auto" />
              <div className="font-display font-bold text-lg text-slate-900">Processing Payment...</div>
              <p className="text-xs text-slate-500">Verifying signature with bank switch</p>
            </div>
          )}

          {/* Success */}
          {step === 'success' && successData && (
            <div className="p-10 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="font-display text-2xl font-extrabold text-emerald-700">Payment Successful!</h3>
              <p className="text-xs text-slate-500">₹{amount.toLocaleString('en-IN')} received securely</p>
              <div className="text-[11px] font-mono bg-slate-100 text-slate-700 inline-block px-3 py-1.5 rounded-lg">
                {successData.razorpay_payment_id}
              </div>
              <div className="text-xs text-slate-400">Confirming your order with restaurant...</div>
            </div>
          )}

          {/* Failed */}
          {step === 'failed' && (
            <div className="p-8 text-center space-y-4 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <XCircle className="w-10 h-10" />
              </div>
              <h3 className="font-display text-xl font-extrabold text-slate-900">
                {errorInfo?.reason || 'Payment Failed'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {errorInfo?.description || 'We could not complete your payment. Any held amount will be reversed automatically.'}
              </p>
              {errorInfo?.referenceId && (
                <div className="text-[10.5px] font-mono text-slate-500">Ref: {errorInfo.referenceId}</div>
              )}
              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={() => setStep('select')}
                  className="flex-1 py-3 rounded-xl bg-[#2B84EA] hover:bg-[#1E6FD0] text-white text-xs font-extrabold cursor-pointer"
                >
                  Retry / Switch Method
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#F8FAFC] border-t border-slate-200 px-5 py-2.5 flex items-center justify-between text-[10.5px] text-slate-500">
          <span>Mock Sandbox • No real money charged</span>
          <span className="font-extrabold text-[#072654] tracking-tight">
            Secured by <span className="text-[#2B84EA]">Razorpay</span>
          </span>
        </div>
      </div>
    </div>
  );
}
