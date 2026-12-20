import React, { useState } from 'react';
import { Crown, Check, Sparkles, ShieldCheck, Truck, Zap, XCircle, Loader2, ArrowLeft } from 'lucide-react';
import { api } from '../api.js';
import MockRazorpayModal from './MockRazorpayModal.jsx';

export default function GoldPassView({ plans, activePass, onPassUpdated, onBack }) {
  const [selectedPlan, setSelectedPlan] = useState(plans[1]?.id || 'gold-quarterly');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [rzpOpen, setRzpOpen] = useState(false);

  const selectedPlanObj = plans.find((p) => p.id === selectedPlan) || plans[0];

  const handleSubscribe = () => {
    setFeedback(null);
    setRzpOpen(true);
  };

  const finalizeSubscribe = async (rzpPayload) => {
    setRzpOpen(false);
    setLoading(true);
    setFeedback(null);
    const res = await api.subscribePass({
      planId: selectedPlan,
      paymentMethod: rzpPayload?.method || paymentMethod,
      razorpayPaymentId: rzpPayload?.razorpay_payment_id,
    });
    setLoading(false);

    if (!res.ok) {
      setFeedback({
        type: 'error',
        title: res.data?.error || 'Could Not Activate Gold Pass',
        message: res.data?.message || 'Something went wrong while processing your membership. Please try again.',
        refId: res.data?.referenceId,
      });
      return;
    }

    onPassUpdated(res.data.activePass);
    setFeedback({
      type: 'success',
      title: `${res.data.activePass.name} Activated!`,
      message: 'Free delivery, zero surge fees, and extra Gold partner discounts are now active across your cart.',
    });
  };

  const handleCancel = async () => {
    setLoading(true);
    await api.cancelPass();
    setLoading(false);
    onPassUpdated(null);
    setFeedback({
      type: 'info',
      title: 'Membership Cancelled',
      message: 'Your Zomato Gold Delivery Pass has been deactivated.',
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-slide-up">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#696969] hover:text-[#1C1C1C] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Restaurants
      </button>

      {/* Gold Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#141414] via-[#211C10] to-[#111111] text-white p-8 sm:p-12 border border-[#D4AF37]/30 shadow-xl">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#D4AF37]/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F5D076] text-xs font-bold uppercase tracking-wider mb-4">
              <Crown className="w-3.5 h-3.5" />
              Zomato Gold Membership
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Unlimited <span className="text-[#F5D076]">Free Delivery</span> & Extra 30% OFF
            </h1>
            <p className="text-neutral-300 mt-4 text-base sm:text-lg leading-relaxed">
              Say goodbye to peak-hour surge fees and delivery charges across thousands of partner restaurants in your city.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4 max-w-md">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <Truck className="w-5 h-5 text-[#F5D076] mb-1" />
                <div className="text-xs font-semibold">Free Delivery</div>
                <div className="text-[11px] text-neutral-400">Above ₹149</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <Sparkles className="w-5 h-5 text-[#F5D076] mb-1" />
                <div className="text-xs font-semibold">Up to 30% OFF</div>
                <div className="text-[11px] text-neutral-400">Gold partners</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <Zap className="w-5 h-5 text-[#F5D076] mb-1" />
                <div className="text-xs font-semibold">Zero Surge</div>
                <div className="text-[11px] text-neutral-400">Peak & rain</div>
              </div>
            </div>
          </div>

          {activePass && (
            <div className="bg-[#D4AF37]/15 border border-[#D4AF37]/40 rounded-2xl p-6 min-w-[260px]">
              <div className="flex items-center gap-2 text-[#F5D076] font-bold text-sm uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                Membership Active
              </div>
              <div className="font-display text-2xl font-extrabold mt-2">{activePass.name}</div>
              <div className="text-xs text-neutral-300 mt-1">
                Valid until {new Date(activePass.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
              <button
                onClick={handleCancel}
                disabled={loading}
                className="mt-4 w-full py-2 rounded-xl border border-white/20 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Cancel Membership
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mt-6 rounded-2xl p-4 border flex items-start gap-3 ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-neutral-50 border-neutral-200 text-neutral-800'
          }`}
        >
          {feedback.type === 'error' ? (
            <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-bold text-sm">{feedback.title}</div>
            <div className="text-xs mt-0.5 opacity-90">{feedback.message}</div>
            {feedback.refId && (
              <div className="mt-1 text-[11px] font-mono opacity-70">Reference ID: {feedback.refId}</div>
            )}
          </div>
        </div>
      )}

      {/* Plans */}
      <h2 className="font-display text-2xl font-bold text-[#1C1C1C] mt-10 mb-5">Choose Your Plan</h2>
      <div className="grid md:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id;
          return (
            <button
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id)}
              className={`relative text-left rounded-2xl p-6 border-2 transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#D4AF37] bg-amber-50/40 shadow-lg shadow-amber-100/60'
                  : 'border-[#E8E8E8] bg-white hover:border-[#D4AF37]/50'
              }`}
            >
              {plan.recommended && (
                <span className="absolute -top-3 left-5 px-3 py-0.5 rounded-full bg-[#1C1C1C] text-[#F5D076] text-[11px] font-bold uppercase tracking-wider">
                  {plan.badge}
                </span>
              )}
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-lg text-[#1C1C1C]">{plan.name}</span>
                <span className="text-xs font-semibold text-[#696969]">{plan.duration}</span>
              </div>
              <div className="flex items-baseline gap-2 mt-3">
                <span className="font-display text-3xl font-extrabold text-[#1C1C1C]">₹{plan.price}</span>
                <span className="text-sm text-[#8C8C8C] line-through">₹{plan.originalPrice}</span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Save {Math.round((1 - plan.price / plan.originalPrice) * 100)}%
                </span>
              </div>
              <ul className="mt-5 space-y-2.5">
                {plan.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-sm text-[#3F3F46]">
                    <Check className="w-4 h-4 text-[#B58900] shrink-0 mt-0.5" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      {/* Payment Bar */}
      <div className="mt-8 bg-[#F8F8F8] border border-[#E8E8E8] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2.5">
          <div className="text-sm font-bold text-[#1C1C1C]">Select Payment Method</div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'upi', label: 'UPI (GPay / PhonePe)' },
              { id: 'card', label: 'Credit / Debit Card' },
              { id: 'wallet', label: 'Wallet' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setPaymentMethod(m.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  paymentMethod === m.id
                    ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]'
                    : 'bg-white text-[#1C1C1C] border-[#DCDCDC] hover:bg-neutral-50'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleSubscribe}
          disabled={loading}
          className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-[#B58900] text-[#141414] font-extrabold text-sm shadow-lg hover:brightness-105 transition-all cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2 shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crown className="w-4 h-4" />}
          {activePass ? 'Switch / Renew via Razorpay' : 'Pay with Razorpay & Join Gold'}
        </button>
      </div>

      <MockRazorpayModal
        open={rzpOpen}
        amount={selectedPlanObj?.price || 249}
        merchantName="Zomato Gold"
        description={`${selectedPlanObj?.name || 'Gold Pass'} Membership`}
        initialMethod={paymentMethod}
        onSuccess={finalizeSubscribe}
        onClose={() => setRzpOpen(false)}
      />
    </div>
  );
}
