import React, { useState, useEffect } from 'react';
import {
  User,
  MapPin,
  CreditCard,
  Heart,
  Crown,
  Bell,
  Wallet,
  Sparkles,
  Trash2,
  Plus,
  Check,
  AlertCircle,
  ArrowLeft,
  Smartphone,
  Star,
  Clock,
  ReceiptText,
  Users,
} from 'lucide-react';
import { api } from '../api.js';

export default function ProfileView({
  profile,
  profiles,
  addresses,
  restaurants,
  activePass,
  ordersCount,
  onProfileUpdated,
  onSwitchProfile,
  onAddressesUpdated,
  onOpenRestaurant,
  onOpenGoldPass,
  onOpenOrders,
  onBack,
}) {
  const [section, setSection] = useState('account'); // 'account' | 'addresses' | 'payments' | 'favorites' | 'notifications'
  const [name, setName] = useState(profile?.name || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [diet, setDiet] = useState(profile?.dietaryPreference || 'All');
  const [notifs, setNotifs] = useState(profile?.notifications || { orderUpdates: true, smsAlerts: true, offers: false, whatsapp: true });

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Add address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLine2, setAddrLine2] = useState('');

  // Add payment method form
  const [showPayForm, setShowPayForm] = useState(false);
  const [payType, setPayType] = useState('upi');
  const [payLabel, setPayLabel] = useState('');
  const [payDetail, setPayDetail] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setEmail(profile.email);
      setPhone(profile.phone);
      setDiet(profile.dietaryPreference || 'All');
      setNotifs(profile.notifications || { orderUpdates: true, smsAlerts: true, offers: false, whatsapp: true });
    }
  }, [profile]);

  const showNotice = (type, text, refId = null) => {
    setFeedback({ type, text, refId });
    setTimeout(() => setFeedback(null), 4500);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await api.updateProfile({ name, email, phone, dietaryPreference: diet, notifications: notifs });
    setSaving(false);
    if (!res.ok) {
      showNotice('error', res.data?.message || 'Could not update profile right now. Please try again.', res.data?.referenceId);
      return;
    }
    onProfileUpdated(res.data.profile);
    showNotice('success', 'Profile preferences saved successfully.');
  };

  const handleToggleNotif = async (key) => {
    const next = { ...notifs, [key]: !notifs[key] };
    setNotifs(next);
    const res = await api.updateProfile({ notifications: next });
    if (!res.ok) {
      setNotifs(notifs);
      showNotice('error', res.data?.message || 'Failed updating notification preference.', res.data?.referenceId);
      return;
    }
    onProfileUpdated(res.data.profile);
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!addrLine1.trim()) return;
    setSaving(true);
    const res = await api.addAddress({ label: addrLabel, line1: addrLine1, line2: addrLine2 || 'Bengaluru' });
    setSaving(false);
    if (!res.ok) {
      showNotice('error', res.data?.message || 'Could not save address right now.', res.data?.referenceId);
      return;
    }
    onAddressesUpdated(res.data.addresses);
    setAddrLine1('');
    setAddrLine2('');
    setShowAddrForm(false);
    showNotice('success', 'New delivery address saved.');
  };

  const handleDeleteAddress = async (id) => {
    const res = await api.deleteAddress(id);
    if (!res.ok) {
      showNotice('error', res.data?.error || 'Could not delete address.');
      return;
    }
    onAddressesUpdated(res.data.addresses);
  };

  const handleAddPayment = async (e) => {
    e.preventDefault();
    if (!payLabel.trim() || !payDetail.trim()) return;
    setSaving(true);
    const res = await api.addPaymentMethod({ type: payType, label: payLabel, detail: payDetail });
    setSaving(false);
    if (!res.ok) {
      showNotice('error', res.data?.message || 'Could not verify payment method.', res.data?.referenceId);
      return;
    }
    onProfileUpdated({ ...profile, savedPayments: res.data.savedPayments });
    setPayLabel('');
    setPayDetail('');
    setShowPayForm(false);
    showNotice('success', 'Payment method saved securely.');
  };

  const handleDeletePayment = async (id) => {
    const res = await api.deletePaymentMethod(id);
    if (res.ok) onProfileUpdated({ ...profile, savedPayments: res.data.savedPayments });
  };

  const favoriteRestaurants = restaurants.filter((r) => profile?.favorites?.includes(r.id));
  const initials = (profile?.name || 'U')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-slide-up">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#696969] hover:text-[#1C1C1C] mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Restaurants
      </button>

      {/* Profile Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1E1E24] via-[#2A1A1D] to-[#1C1C1C] text-white p-6 sm:p-8 shadow-lg mb-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div
              className="w-20 h-20 rounded-full text-white font-display font-extrabold text-2xl flex items-center justify-center ring-4 ring-white/20 shrink-0"
              style={{ backgroundColor: profile?.avatarColor || '#E23744' }}
            >
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{profile?.name}</h1>
                {activePass && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#D4AF37] text-[#141414] px-2.5 py-0.5 rounded-full">
                    <Crown className="w-3 h-3" /> GOLD
                  </span>
                )}
              </div>
              <p className="text-sm text-neutral-300 mt-0.5">{profile?.email} • {profile?.phone}</p>
              <p className="text-xs text-neutral-400 mt-1">Member since {profile?.memberSince}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <button onClick={onOpenOrders} className="bg-white/10 hover:bg-white/15 rounded-2xl px-4 py-3 cursor-pointer transition-colors">
              <div className="font-display text-xl font-extrabold">{ordersCount}</div>
              <div className="text-[11px] text-neutral-300">Orders</div>
            </button>
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <div className="font-display text-xl font-extrabold text-emerald-300">₹{profile?.zomatoCredits || 0}</div>
              <div className="text-[11px] text-neutral-300">Credits</div>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <div className="font-display text-xl font-extrabold text-amber-300">{profile?.loyaltyPoints || 0}</div>
              <div className="text-[11px] text-neutral-300">Points</div>
            </div>
          </div>
        </div>

        {/* Account Switcher Strip */}
        {profiles?.length > 1 && (
          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-neutral-300 font-semibold mr-1">
              <Users className="w-3.5 h-3.5" /> Switch Account:
            </span>
            {profiles.map((p) => (
              <button
                key={p.id}
                onClick={() => onSwitchProfile(p.id)}
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border cursor-pointer transition-colors ${
                  p.id === profile?.id
                    ? 'bg-white text-[#1C1C1C] border-white font-bold'
                    : 'bg-white/5 text-neutral-200 border-white/20 hover:bg-white/15'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.avatarColor }} />
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mb-6 rounded-2xl p-4 border flex items-start gap-3 text-sm ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-semibold">{feedback.text}</div>
            {feedback.refId && <div className="text-[11px] font-mono opacity-75 mt-0.5">Reference: {feedback.refId}</div>}
          </div>
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <aside className="space-y-1.5">
          {[
            { id: 'account', label: 'Edit Profile', icon: User },
            { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
            { id: 'payments', label: `Payment Methods (${profile?.savedPayments?.length || 0})`, icon: CreditCard },
            { id: 'favorites', label: `Favorites (${favoriteRestaurants.length})`, icon: Heart },
            { id: 'notifications', label: 'Notifications', icon: Bell },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-left transition-colors cursor-pointer ${
                  section === item.id
                    ? 'bg-rose-50 text-[#E23744] border border-rose-200'
                    : 'text-[#52525B] hover:bg-neutral-100 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}

          <div className="pt-4 space-y-2">
            <button
              onClick={onOpenGoldPass}
              className="w-full p-4 rounded-2xl bg-gradient-to-br from-[#1C1A10] to-[#302612] text-[#F5D076] text-left border border-[#D4AF37]/30 cursor-pointer hover:brightness-110 transition-all"
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                <Crown className="w-4 h-4" />
                {activePass ? 'Gold Pass Active' : 'Join Zomato Gold'}
              </div>
              <div className="text-xs text-amber-100/80 mt-1">
                {activePass ? `${activePass.name}` : 'Unlock free delivery & extra 30% OFF'}
              </div>
            </button>

            <button
              onClick={onOpenOrders}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#F8F8F8] hover:bg-neutral-100 border border-[#E8E8E8] text-sm font-semibold text-[#1C1C1C] cursor-pointer"
            >
              <span className="flex items-center gap-2"><ReceiptText className="w-4 h-4 text-[#E23744]" /> View Order History</span>
              <span className="text-xs font-bold text-[#696969]">{ordersCount}</span>
            </button>
          </div>
        </aside>

        {/* Right Panel */}
        <div className="lg:col-span-3">
          {section === 'account' && (
            <form onSubmit={handleSaveProfile} className="bg-white border border-[#E8E8E8] rounded-3xl p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1C1C1C]">Account Information</h2>
                <p className="text-xs text-[#696969] mt-0.5">Manage your personal details and dining preferences</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#52525B] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DCDCDC] text-sm outline-none focus:border-[#E23744]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#52525B] mb-1.5">Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DCDCDC] text-sm outline-none focus:border-[#E23744]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#52525B] mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DCDCDC] text-sm outline-none focus:border-[#E23744]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#52525B] mb-2">Dietary Preference</label>
                <div className="flex flex-wrap gap-2">
                  {['All', 'Pure Veg', 'Eggetarian', 'Jain'].map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setDiet(d)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                        diet === d ? 'bg-[#E23744] text-white border-[#E23744]' : 'bg-white border-[#DCDCDC] text-[#52525B] hover:bg-neutral-50'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#F8F8F8] border border-[#E8E8E8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Wallet className="w-6 h-6 text-emerald-600" />
                  <div>
                    <div className="text-sm font-bold text-[#1C1C1C]">Zomato Money &amp; Credits</div>
                    <div className="text-xs text-[#696969]">Earned from refunds, cashback &amp; Gold perks</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-xl font-extrabold text-emerald-700">₹{profile?.zomatoCredits || 0}</div>
                  <div className="text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> {profile?.loyaltyPoints || 0} reward pts
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-sm cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {section === 'addresses' && (
            <div className="bg-white border border-[#E8E8E8] rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#1C1C1C]">Saved Addresses</h2>
                  <p className="text-xs text-[#696969]">Manage delivery locations for faster checkout</p>
                </div>
                <button
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Address
                </button>
              </div>

              {showAddrForm && (
                <form onSubmit={handleAddAddress} className="bg-[#F8F8F8] border border-[#E8E8E8] rounded-2xl p-4 space-y-3">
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
                    placeholder="Flat / House No., Building, Street"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm outline-none focus:border-[#E23744]"
                  />
                  <input
                    value={addrLine2}
                    onChange={(e) => setAddrLine2(e.target.value)}
                    placeholder="Landmark, Area, City & Pincode"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm outline-none focus:border-[#E23744]"
                  />
                  <div className="flex gap-2">
                    <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer">
                      {saving ? 'Saving...' : 'Save Address'}
                    </button>
                    <button type="button" onClick={() => setShowAddrForm(false)} className="px-4 py-2 rounded-xl bg-white border border-[#DCDCDC] text-xs font-bold cursor-pointer">
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="border border-[#E8E8E8] rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-bold text-sm text-[#1C1C1C]">
                          <MapPin className="w-4 h-4 text-[#E23744]" /> {addr.label}
                        </span>
                        <span className="text-[11px] text-[#696969] bg-neutral-100 px-2 py-0.5 rounded-full">
                          {addr.distanceKm} km away
                        </span>
                      </div>
                      <p className="text-xs text-[#52525B] mt-2 leading-relaxed">{addr.line1}<br />{addr.line2}</p>
                      <p className="text-[11px] text-[#8C8C8C] mt-1.5">Phone: {addr.phone}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="self-start inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'payments' && (
            <div className="bg-white border border-[#E8E8E8] rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#1C1C1C]">Saved Payment Methods</h2>
                  <p className="text-xs text-[#696969]">Add UPI IDs, cards, or wallets for one-tap checkout</p>
                </div>
                <button
                  onClick={() => setShowPayForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Method
                </button>
              </div>

              {showPayForm && (
                <form onSubmit={handleAddPayment} className="bg-[#F8F8F8] border border-[#E8E8E8] rounded-2xl p-4 space-y-3">
                  <div className="flex gap-2">
                    {['upi', 'card', 'wallet'].map((t) => (
                      <button
                        type="button"
                        key={t}
                        onClick={() => setPayType(t)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                          payType === t ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]' : 'bg-white border-[#DCDCDC]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      required
                      value={payLabel}
                      onChange={(e) => setPayLabel(e.target.value)}
                      placeholder={payType === 'upi' ? 'Label (e.g. Personal PhonePe)' : 'Label (e.g. ICICI Coral)'}
                      className="px-3.5 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm outline-none focus:border-[#E23744]"
                    />
                    <input
                      required
                      value={payDetail}
                      onChange={(e) => setPayDetail(e.target.value)}
                      placeholder={payType === 'upi' ? 'yourname@ybl' : '•••• •••• •••• 1234'}
                      className="px-3.5 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm font-mono outline-none focus:border-[#E23744]"
                    />
                  </div>
                  <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer">
                    {saving ? 'Verifying...' : 'Verify & Save'}
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {(profile?.savedPayments || []).map((pm) => (
                  <div key={pm.id} className="border border-[#E8E8E8] rounded-2xl p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#E23744] flex items-center justify-center shrink-0">
                        {pm.type === 'upi' ? <Smartphone className="w-5 h-5" /> : pm.type === 'wallet' ? <Wallet className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-[#1C1C1C] flex items-center gap-2">
                          {pm.label}
                          {pm.isDefault && <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Default</span>}
                        </div>
                        <div className="text-xs text-[#696969] font-mono">{pm.detail}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeletePayment(pm.id)}
                      className="p-2 text-[#8C8C8C] hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'favorites' && (
            <div className="bg-white border border-[#E8E8E8] rounded-3xl p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1C1C1C]">Favorite Restaurants</h2>
                <p className="text-xs text-[#696969]">Quickly reorder from places you love</p>
              </div>
              {favoriteRestaurants.length === 0 ? (
                <div className="text-center py-12 bg-[#F8F8F8] rounded-2xl border border-dashed border-[#D4D4D8]">
                  <Heart className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                  <div className="text-sm font-bold text-[#1C1C1C]">No favorites yet</div>
                  <p className="text-xs text-[#696969] mt-1">Tap the heart icon on any restaurant card to save it here.</p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {favoriteRestaurants.map((rest) => (
                    <button
                      key={rest.id}
                      onClick={() => onOpenRestaurant(rest)}
                      className="text-left border border-[#E8E8E8] hover:border-[#E23744]/50 rounded-2xl p-3 flex gap-3.5 transition-all cursor-pointer hover:shadow-md"
                    >
                      <img src={rest.image} alt={rest.name} className="w-20 h-20 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#1C1C1C] truncate">{rest.name}</div>
                        <div className="text-xs text-[#696969] truncate mt-0.5">{rest.cuisine}</div>
                        <div className="flex items-center gap-2 mt-2 text-xs">
                          <span className="inline-flex items-center gap-0.5 bg-[#267E3E] text-white font-bold px-1.5 py-0.5 rounded">
                            {rest.rating} <Star className="w-2.5 h-2.5 fill-white" />
                          </span>
                          <span className="text-[#696969] inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {rest.deliveryTime}m
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'notifications' && (
            <div className="bg-white border border-[#E8E8E8] rounded-3xl p-6 sm:p-8 space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1C1C1C]">Notification Preferences</h2>
                <p className="text-xs text-[#696969]">Control how we keep you updated about your orders</p>
              </div>
              {[
                { key: 'orderUpdates', title: 'Live Order & Rider Updates', desc: 'Instant push alerts when your food is accepted, prepared & out for delivery' },
                { key: 'whatsapp', title: 'WhatsApp Delivery Alerts', desc: 'Receive order bills & arrival updates on WhatsApp' },
                { key: 'smsAlerts', title: 'SMS Status Updates', desc: 'Fallback text notifications when internet is low' },
                { key: 'offers', title: 'Deals & Gold Promotions', desc: 'Curated weekend discounts and partner coupons' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-4 p-4 border border-[#E8E8E8] rounded-2xl cursor-pointer hover:bg-[#FAFAFA]"
                >
                  <div>
                    <div className="font-bold text-sm text-[#1C1C1C]">{item.title}</div>
                    <div className="text-xs text-[#696969] mt-0.5">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(notifs[item.key])}
                    onChange={() => handleToggleNotif(item.key)}
                    className="w-5 h-5 accent-[#E23744] shrink-0"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
