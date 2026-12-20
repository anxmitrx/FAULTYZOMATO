import React, { useState } from 'react';
import {
  ArrowLeft,
  MapPin,
  Plus,
  Minus,
  Tag,
  Crown,
  CreditCard,
  Smartphone,
  Building2,
  Wallet,
  Banknote,
  ShieldCheck,
  Loader2,
  XCircle,
  RotateCcw,
  UtensilsCrossed,
  ChevronRight,
  AlertCircle,
  Check,
  Lock,
} from 'lucide-react';
import { api } from '../api.js';
import MockRazorpayModal from './MockRazorpayModal.jsx';

const PAY_METHODS = [
  { id: 'upi', label: 'UPI', desc: 'GPay, PhonePe, Paytm', icon: Smartphone },
  { id: 'card', label: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay', icon: CreditCard },
  { id: 'netbanking', label: 'NetBanking', desc: 'All major Indian banks', icon: Building2 },
  { id: 'wallet', label: 'Wallets', desc: 'Amazon Pay, Paytm, Mobikwik', icon: Wallet },
  { id: 'cod', label: 'Cash on Delivery', desc: 'Pay cash or UPI at door', icon: Banknote },
];

export default function CheckoutView({
  restaurant,
  items,
  onUpdateQty,
  quote,
  coupons,
  appliedCouponCode,
  onApplyCoupon,
  activePass,
  onOpenGoldPass,
  addresses,
  selectedAddress,
  onSelectAddress,
  onAddAddress,
  profile,
  tip,
  onSetTip,
  instructions,
  onSetInstructions,
  cityId,
  onOrderSuccess,
  onOrderFailed,
  onBack,
}) {
  const [cutlery, setCutlery] = useState(false);
  const [showCoupons, setShowCoupons] = useState(false);
  const [couponInput, setCouponInput] = useState('');

  // Inline add address
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLine2, setAddrLine2] = useState('');

  // Payment method state
  const [payMethod, setPayMethod] = useState('upi');
  const [upiId, setUpiId] = useState(profile?.savedPayments?.find((p) => p.type === 'upi')?.detail || 'aarav@okaxis');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('424');
  const [bank, setBank] = useState('HDFC Bank');
  const [wallet, setWallet] = useState('Amazon Pay');

  // Checkout execution state
  const [phase, setPhase] = useState('form'); // 'form' | 'processing' | 'failed'
  const [processingStep, setProcessingStep] = useState(0);
  const [failedInfo, setFailedInfo] = useState(null);
  const [rzpOpen, setRzpOpen] = useState(false);

  if (!items.length) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1C1C1C]">Your cart is empty</h1>
        <p className="text-sm text-[#696969] mt-2">Add items from a restaurant to proceed to checkout.</p>
        <button onClick={onBack} className="mt-6 px-6 py-2.5 rounded-xl bg-[#E23744] text-white text-sm font-bold cursor-pointer">
          Explore Restaurants
        </button>
      </div>
    );
  }

  const handleSaveAddr = async (e) => {
    e.preventDefault();
    if (!addrLine1.trim()) return;
    await onAddAddress({ label: addrLabel, line1: addrLine1, line2: addrLine2 || 'Bengaluru' });
    setAddrLine1('');
    setAddrLine2('');
    setShowNewAddr(false);
  };

  const finalizeOrder = async (rzpPayload = null) => {
    setRzpOpen(false);
    setPhase('processing');
    setProcessingStep(0);
    setFailedInfo(null);

    const timer = setInterval(() => {
      setProcessingStep((s) => Math.min(3, s + 1));
    }, 320);

    const effectiveMethod = rzpPayload?.method || payMethod;
    const label = rzpPayload?.methodLabel
      ? rzpPayload.methodLabel
      : effectiveMethod === 'cod'
      ? 'Cash on Delivery'
      : effectiveMethod.toUpperCase();

    const res = await api.placeOrder({
      restaurantId: restaurant?.id,
      items,
      addressId: selectedAddress?.id,
      couponCode: appliedCouponCode,
      paymentMethod: effectiveMethod,
      paymentDetail: { upiId, cardNumber, cardExpiry, bank, wallet, label },
      razorpayOrderId: rzpPayload?.razorpay_order_id || null,
      razorpayPaymentId: rzpPayload?.razorpay_payment_id || null,
      razorpaySignature: rzpPayload?.razorpay_signature || null,
      tip,
      instructions,
      cutlery,
      cityId,
    });

    await new Promise((r) => setTimeout(r, 900));
    clearInterval(timer);

    if (res.ok && res.data?.order?.status === 'CONFIRMED') {
      onOrderSuccess(res.data.order, res.data.loyaltyPoints);
    } else {
      setFailedInfo({
        title: res.data?.error || 'Order Could Not Be Placed',
        message: res.data?.message || 'Something went wrong while completing your order. Please try again.',
        referenceId: res.data?.referenceId,
        paymentStatus: res.data?.order?.paymentStatus,
      });
      setPhase('failed');
      if (res.data?.order) onOrderFailed(res.data.order);
    }
  };

  const handlePlaceOrder = () => {
    if (payMethod === 'cod') {
      finalizeOrder(null);
    } else {
      setRzpOpen(true);
    }
  };

  // Processing Overlay Screen
  if (phase === 'processing') {
    const steps = [
      'Confirming items & offers with restaurant',
      payMethod === 'cod' ? 'Reserving order slot' : `Authorizing ₹${quote?.grandTotal || 0} via ${payMethod.toUpperCase()}`,
      'Sending ticket to kitchen',
      'Assigning nearby delivery partner',
    ];
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center animate-slide-up">
        <div className="bg-white border border-[#E8E8E8] rounded-3xl p-8 sm:p-10 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center mx-auto mb-5">
            <Loader2 className="w-8 h-8 text-[#E23744] animate-spin" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-[#1C1C1C]">Placing your order...</h2>
          <p className="text-sm text-[#696969] mt-1">Please do not refresh or close this page</p>
          <div className="mt-7 space-y-2.5 text-left">
            {steps.map((s, idx) => (
              <div
                key={s}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  idx < processingStep
                    ? 'bg-emerald-50 text-emerald-800'
                    : idx === processingStep
                    ? 'bg-rose-50 text-[#E23744]'
                    : 'bg-neutral-50 text-neutral-400'
                }`}
              >
                {idx < processingStep ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : idx === processingStep ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <span className="w-4 h-4 rounded-full border border-neutral-300 shrink-0" />
                )}
                {s}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Realistic Order Failure Screen
  if (phase === 'failed' && failedInfo) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center animate-slide-up">
        <div className="bg-white border border-red-200 rounded-3xl p-8 sm:p-10 shadow-xl space-y-5">
          <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <XCircle className="w-9 h-9" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#1C1C1C]">{failedInfo.title}</h2>
            <p className="text-sm text-[#52525B] mt-2 leading-relaxed">{failedInfo.message}</p>
          </div>
          <div className="bg-[#F8F8F8] border border-[#E8E8E8] rounded-2xl p-3.5 text-xs space-y-1 text-[#52525B]">
            <div className="flex justify-between">
              <span>Order Value</span>
              <span className="font-bold text-[#1C1C1C]">₹{quote?.grandTotal || 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Payment Status</span>
              <span className="font-bold text-emerald-700">
                {failedInfo.paymentStatus === 'REFUND_INITIATED' ? 'Auto-Refund Initiated' : 'Not Charged'}
              </span>
            </div>
            {failedInfo.referenceId && (
              <div className="flex justify-between font-mono text-[11px] pt-1 border-t border-[#E8E8E8]">
                <span>Reference ID</span>
                <span>{failedInfo.referenceId}</span>
              </div>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              onClick={() => setPhase('form')}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Try Another Method / Retry
            </button>
            <button
              onClick={onBack}
              className="px-5 py-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-[#1C1C1C] text-sm font-bold cursor-pointer"
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F5F7] min-h-[calc(100vh-80px)] py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 animate-slide-up">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#696969] hover:text-[#1C1C1C] mb-1 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Menu
            </button>
            <h1 className="font-display text-3xl font-extrabold text-[#1C1C1C]">Secure Checkout</h1>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
            <Lock className="w-3.5 h-3.5" /> 256-bit SSL Encrypted
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Delivery Address, Instructions, Payment */}
          <div className="lg:col-span-7 space-y-5">
            {/* Step 1: Address */}
            <section className="bg-white rounded-3xl border border-[#E8E8E8] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#1C1C1C] flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-[#E23744] text-white text-xs font-extrabold flex items-center justify-center">1</span>
                  Delivery Address
                </h2>
                <button
                  onClick={() => setShowNewAddr((v) => !v)}
                  className="text-xs font-bold text-[#E23744] hover:underline cursor-pointer"
                >
                  {showNewAddr ? 'Cancel' : '+ Add New Address'}
                </button>
              </div>

              {showNewAddr ? (
                <form onSubmit={handleSaveAddr} className="bg-[#F8F8F8] border border-[#E8E8E8] rounded-2xl p-4 space-y-3">
                  <div className="flex gap-2">
                    {['Home', 'Work', 'Other'].map((l) => (
                      <button
                        type="button"
                        key={l}
                        onClick={() => setAddrLabel(l)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          addrLabel === l ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]' : 'bg-white border-[#DCDCDC]'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <input
                    required
                    value={addrLine1}
                    onChange={(e) => setAddrLine1(e.target.value)}
                    placeholder="Flat / House No., Street & Building"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm outline-none focus:border-[#E23744]"
                  />
                  <input
                    value={addrLine2}
                    onChange={(e) => setAddrLine2(e.target.value)}
                    placeholder="Area, City & Pincode"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm outline-none focus:border-[#E23744]"
                  />
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer">
                    Save &amp; Select
                  </button>
                </form>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => {
                    const active = selectedAddress?.id === addr.id;
                    return (
                      <button
                        key={addr.id}
                        onClick={() => onSelectAddress(addr)}
                        className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          active ? 'border-[#E23744] bg-rose-50/40' : 'border-[#EAEAEA] hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1C1C1C]">
                            <MapPin className={`w-4 h-4 ${active ? 'text-[#E23744]' : 'text-[#8C8C8C]'}`} />
                            {addr.label}
                          </span>
                          <span className="text-[11px] font-semibold text-[#696969]">{quote?.etaMinutes || 25} mins</span>
                        </div>
                        <p className="text-xs text-[#52525B] mt-2 leading-relaxed">{addr.line1}<br />{addr.line2}</p>
                        {active && (
                          <span className="inline-block mt-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            Delivering Here
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Instructions & Cutlery */}
              <div className="pt-2 space-y-3">
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => onSetInstructions(e.target.value)}
                  placeholder="Delivery instructions (e.g. Avoid ringing bell, leave with security)"
                  className="w-full px-4 py-2.5 bg-[#F8F8F8] border border-[#E8E8E8] rounded-xl text-sm outline-none focus:border-[#E23744]"
                />
                <label className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F8F8F8] border border-[#E8E8E8] rounded-xl cursor-pointer">
                  <span className="flex items-center gap-2.5 text-xs font-semibold text-[#1C1C1C]">
                    <UtensilsCrossed className="w-4 h-4 text-[#696969]" />
                    Send cutlery, tissues &amp; straws with this order
                  </span>
                  <input type="checkbox" checked={cutlery} onChange={(e) => setCutlery(e.target.checked)} className="w-4 h-4 accent-[#E23744]" />
                </label>
              </div>
            </section>

            {/* Step 2: Tip */}
            <section className="bg-white rounded-3xl border border-[#E8E8E8] p-6 space-y-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1C1C1C]">Tip your delivery partner</h2>
                <p className="text-xs text-[#696969]">100% of the tip goes directly to your rider</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {[0, 20, 30, 50, 75].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => onSetTip(amt)}
                    className={`px-5 py-2.5 rounded-xl text-sm font-bold border cursor-pointer transition-colors ${
                      tip === amt ? 'bg-[#E23744] text-white border-[#E23744] shadow-sm' : 'bg-white border-[#DCDCDC] text-[#1C1C1C] hover:bg-neutral-50'
                    }`}
                  >
                    {amt === 0 ? 'No Tip' : `₹${amt}`}
                    {amt === 30 && tip !== 30 && <span className="ml-1.5 text-[10px] font-bold text-amber-600">Popular</span>}
                  </button>
                ))}
              </div>
            </section>

            {/* Step 3: Payment Gateway */}
            <section className="bg-white rounded-3xl border border-[#E8E8E8] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#1C1C1C] flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#E23744] text-white text-xs font-extrabold flex items-center justify-center">2</span>
                Payment Method
              </h2>

              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {PAY_METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = payMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setPayMethod(m.id)}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        active ? 'border-[#E23744] bg-rose-50/50' : 'border-[#EAEAEA] hover:border-neutral-300'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mb-1.5 ${active ? 'text-[#E23744]' : 'text-[#696969]'}`} />
                      <div className="text-xs font-bold text-[#1C1C1C]">{m.label}</div>
                      <div className="text-[11px] text-[#696969] mt-0.5">{m.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="bg-[#F8F8F8] border border-[#E8E8E8] rounded-2xl p-4 space-y-3">
                {payMethod === 'upi' && (
                  <>
                    <div className="text-xs font-bold text-[#1C1C1C]">Enter UPI ID</div>
                    <input
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="username@okaxis"
                      className="w-full px-4 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm outline-none focus:border-[#E23744]"
                    />
                    <div className="flex flex-wrap gap-2">
                      {['Google Pay', 'PhonePe', 'Paytm UPI'].map((app) => (
                        <button
                          key={app}
                          type="button"
                          onClick={() => setUpiId(`${(profile?.name || 'user').split(' ')[0].toLowerCase()}@${app === 'PhonePe' ? 'ybl' : app === 'Paytm UPI' ? 'paytm' : 'okaxis'}`)}
                          className="text-xs font-semibold bg-white border border-[#DCDCDC] px-3 py-1.5 rounded-lg hover:bg-rose-50 cursor-pointer"
                        >
                          {app}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {payMethod === 'card' && (
                  <div className="space-y-3">
                    <div className="text-xs font-bold text-[#1C1C1C]">Card Details</div>
                    <input
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="Card Number"
                      className="w-full px-4 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm font-mono outline-none focus:border-[#E23744]"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="px-4 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm font-mono outline-none focus:border-[#E23744]"
                      />
                      <input
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="CVV"
                        className="px-4 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm font-mono outline-none focus:border-[#E23744]"
                      />
                    </div>
                  </div>
                )}

                {payMethod === 'netbanking' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank'].map((b) => (
                      <button
                        key={b}
                        onClick={() => setBank(b)}
                        className={`p-3 rounded-xl text-xs font-bold border cursor-pointer ${
                          bank === b ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]' : 'bg-white border-[#DCDCDC]'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                )}

                {payMethod === 'wallet' && (
                  <div className="grid grid-cols-3 gap-2.5">
                    {['Amazon Pay', 'Paytm Wallet', 'Mobikwik'].map((w) => (
                      <button
                        key={w}
                        onClick={() => setWallet(w)}
                        className={`p-3 rounded-xl text-xs font-bold border cursor-pointer ${
                          wallet === w ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]' : 'bg-white border-[#DCDCDC]'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                )}

                {payMethod === 'cod' && (
                  <p className="text-xs text-[#52525B]">
                    Pay with cash or scan the delivery partner&apos;s UPI QR when your food arrives.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Order Summary, Coupons, Gold Upsell, Bill */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="bg-white rounded-3xl border border-[#E8E8E8] p-5 space-y-4">
              {restaurant && (
                <div className="flex items-center gap-3 pb-3 border-b border-[#F0F0F0]">
                  <img src={restaurant.image} alt={restaurant.name} className="w-14 h-14 rounded-xl object-cover" />
                  <div>
                    <div className="font-display font-bold text-base text-[#1C1C1C]">{restaurant.name}</div>
                    <div className="text-xs text-[#696969]">{restaurant.area} • {quote?.etaMinutes || restaurant.deliveryTime} mins</div>
                  </div>
                </div>
              )}

              {/* Items */}
              <div className="divide-y divide-[#F5F5F5]">
                {items.map((item) => {
                  const key = item.cartKey || item.id;
                  return (
                    <div key={key} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-start gap-2 min-w-0">
                        <span className={`mt-1 w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 ${item.veg ? 'border-emerald-600' : 'border-red-600'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${item.veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#1C1C1C] truncate">{item.name}</div>
                          {item.customizationText && (
                            <div className="text-[11px] text-[#8C8C8C] line-clamp-2">{item.customizationText}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="flex items-center border border-[#E23744]/30 bg-rose-50/50 rounded-lg">
                          <button onClick={() => onUpdateQty(key, item.qty - 1)} className="p-1 text-[#E23744] cursor-pointer"><Minus className="w-3 h-3" /></button>
                          <span className="px-1.5 text-xs font-extrabold">{item.qty}</span>
                          <button onClick={() => onUpdateQty(key, item.qty + 1)} className="p-1 text-[#E23744] cursor-pointer"><Plus className="w-3 h-3" /></button>
                        </div>
                        <span className="text-xs font-bold w-11 text-right">₹{item.price * item.qty}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Coupons */}
              <div className="pt-2 border-t border-[#F0F0F0]">
                <button
                  onClick={() => setShowCoupons((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-bold text-[#1C1C1C] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#E23744]" />
                    {quote?.appliedCoupon ? (
                      <span className="text-emerald-700">{quote.appliedCoupon.code} applied (-₹{quote.couponDiscount})</span>
                    ) : (
                      'Apply Coupon'
                    )}
                  </span>
                  <ChevronRight className={`w-4 h-4 text-[#696969] transition-transform ${showCoupons ? 'rotate-90' : ''}`} />
                </button>
                {quote?.couponError && (
                  <div className="mt-1.5 flex items-center gap-1 text-[11px] text-red-600">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {quote.couponError}
                  </div>
                )}
                {showCoupons && (
                  <div className="mt-3 space-y-2">
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Enter code (ZOMATO50)"
                        className="flex-1 px-3 py-1.5 border border-[#DCDCDC] rounded-lg text-xs font-mono outline-none"
                      />
                      <button
                        onClick={() => couponInput.trim() && onApplyCoupon(couponInput.trim())}
                        className="px-3 py-1.5 bg-[#1C1C1C] text-white rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {coupons.map((c) => (
                        <button
                          key={c.code}
                          onClick={() => {
                            onApplyCoupon(c.code);
                            setCouponInput(c.code);
                          }}
                          className="w-full text-left p-2 rounded-xl border border-[#EAEAEA] hover:border-[#E23744]/40 bg-[#FAFAFA] cursor-pointer"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-[11px] text-[#E23744]">{c.code}</span>
                            {c.goldOnly && <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 rounded">GOLD</span>}
                          </div>
                          <div className="text-[11px] font-semibold text-[#1C1C1C]">{c.title}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Gold Upsell */}
              {!activePass ? (
                <button
                  onClick={onOpenGoldPass}
                  className="w-full text-left bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-2xl p-3 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[#B58900]" />
                    <span className="text-xs font-bold text-amber-950">Add Zomato Gold for Free Delivery</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#B58900]" />
                </button>
              ) : (
                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-2.5 text-xs font-bold text-amber-900 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#B58900]" /> Gold benefits applied automatically
                </div>
              )}

              {/* Detailed Bill */}
              {quote && (
                <div className="space-y-2 text-xs pt-2 border-t border-[#F0F0F0]">
                  <div className="flex justify-between text-[#52525B]"><span>Item Total</span><span>₹{quote.itemTotal}</span></div>
                  <div className="flex justify-between text-[#52525B]">
                    <span>Delivery Fee</span>
                    <span>
                      {quote.deliveryFee === 0 ? (
                        <span className="text-emerald-700 font-bold"><span className="line-through text-neutral-400 mr-1 font-normal">₹{quote.baseDeliveryFee}</span>FREE</span>
                      ) : `₹${quote.deliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#52525B]">
                    <span>Peak Surge Fee</span>
                    <span>{quote.surgeFee === 0 ? <span className="text-emerald-700 font-bold">WAIVED</span> : `₹${quote.surgeFee}`}</span>
                  </div>
                  <div className="flex justify-between text-[#52525B]"><span>Platform Fee</span><span>₹{quote.platformFee}</span></div>
                  <div className="flex justify-between text-[#52525B]"><span>GST &amp; Charges (5%)</span><span>₹{quote.gst}</span></div>
                  {quote.goldDiscount > 0 && (
                    <div className="flex justify-between text-amber-800 font-semibold"><span>Gold Partner Discount</span><span>-₹{quote.goldDiscount}</span></div>
                  )}
                  {quote.couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold"><span>Coupon Discount</span><span>-₹{quote.couponDiscount}</span></div>
                  )}
                  {tip > 0 && (
                    <div className="flex justify-between text-[#52525B]"><span>Partner Tip</span><span>₹{tip}</span></div>
                  )}
                  <div className="pt-2.5 border-t border-[#E8E8E8] flex justify-between text-base font-extrabold text-[#1C1C1C]">
                    <span>To Pay</span>
                    <span>₹{quote.grandTotal}</span>
                  </div>
                  {quote.totalSavings > 0 && (
                    <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 rounded-xl py-1.5 text-center">
                      Yay! You saved ₹{quote.totalSavings} on this order
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={handlePlaceOrder}
                className="w-full py-4 rounded-2xl bg-[#E23744] hover:bg-[#CB202D] text-white font-extrabold text-sm shadow-lg shadow-rose-200/80 transition-all cursor-pointer flex items-center justify-between px-5"
              >
                <span>₹{quote?.grandTotal || 0}</span>
                <span>{payMethod === 'cod' ? 'Place COD Order →' : 'Pay with Razorpay →'}</span>
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#696969]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                {payMethod === 'cod' ? 'Cash or UPI at doorstep' : 'Secured by Razorpay (Test Mode)'}
              </div>
            </div>
          </aside>
        </div>
      </div>

      <MockRazorpayModal
        open={rzpOpen}
        amount={quote?.grandTotal || 0}
        merchantName="Zomato"
        description={`Order from ${restaurant?.name || 'Restaurant'}`}
        customer={{ name: profile?.name, email: profile?.email, phone: profile?.phone, upiId }}
        initialMethod={payMethod}
        onSuccess={(rzpPayload) => finalizeOrder(rzpPayload)}
        onClose={() => setRzpOpen(false)}
      />
    </div>
  );
}
