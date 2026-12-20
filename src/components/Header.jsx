import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Search, ChevronDown, Crown, ShoppingBag, ReceiptText, X, User, Star, Clock } from 'lucide-react';
import { api } from '../api.js';

export default function Header({
  cities,
  selectedCity,
  onSelectCity,
  searchQuery,
  onSearchChange,
  view,
  onChangeView,
  cartCount,
  onOpenCart,
  activePass,
  ordersCount,
  profile,
  onJumpToRestaurant,
}) {
  const [cityOpen, setCityOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [suggestions, setSuggestions] = useState({ restaurants: [], dishes: [] });
  const dropRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setCityOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocused(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Debounced live autocomplete search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions({ restaurants: [], dishes: [] });
      return;
    }
    const t = setTimeout(async () => {
      const res = await api.search(searchQuery.trim());
      if (res.ok) setSuggestions(res.data);
    }, 180);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const initials = (profile?.name || 'U')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const hasSuggestions = suggestions.restaurants.length > 0 || suggestions.dishes.length > 0;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E8E8E8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center gap-3 sm:gap-4">
        {/* Wordmark */}
        <button
          onClick={() => onChangeView('home')}
          className="flex items-center shrink-0 group cursor-pointer"
          aria-label="Zomato Home"
        >
          <span className="font-display text-2xl sm:text-[34px] font-extrabold italic tracking-tight text-[#E23744] leading-none group-hover:text-[#CB202D] transition-colors">
            zomato
          </span>
        </button>

        {/* Mobile City Button */}
        <div className="relative md:hidden" ref={dropRef}>
          <button
            onClick={() => setCityOpen((v) => !v)}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F8F8F8] text-xs font-bold text-[#1C1C1C] cursor-pointer max-w-[130px]"
          >
            <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0" />
            <span className="truncate">{selectedCity?.name || 'Bengaluru'}</span>
            <ChevronDown className="w-3 h-3 text-[#696969] shrink-0" />
          </button>
          {cityOpen && (
            <div className="absolute left-0 top-10 w-64 bg-white border border-[#E8E8E8] rounded-xl shadow-xl py-2 z-50 animate-slide-up">
              {cities.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    onSelectCity(c);
                    setCityOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 flex items-start gap-2 hover:bg-rose-50 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-[#E23744] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#1C1C1C]">{c.name}</div>
                    <div className="text-[11px] text-[#696969]">{c.area}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Location + Autocomplete Search Bar */}
        <div className="hidden md:flex flex-1 max-w-2xl relative" ref={searchRef}>
          <div className="w-full flex items-center bg-white border border-[#E2E2E2] rounded-xl shadow-[0_2px_8px_rgba(28,28,28,0.06)] hover:shadow-[0_4px_14px_rgba(28,28,28,0.09)] transition-shadow h-12 px-2">
            {/* City Picker */}
            <div className="relative">
              <button
                onClick={() => setCityOpen((v) => !v)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer max-w-[185px]"
              >
                <MapPin className="w-4 h-4 text-[#E23744] shrink-0" />
                <span className="text-sm font-medium text-[#1C1C1C] truncate">{selectedCity?.name || 'Bengaluru'}</span>
                <ChevronDown className={`w-4 h-4 text-[#696969] shrink-0 transition-transform ${cityOpen ? 'rotate-180' : ''}`} />
              </button>

              {cityOpen && (
                <div className="absolute left-0 top-12 w-72 bg-white border border-[#E8E8E8] rounded-xl shadow-xl py-2 z-50 animate-slide-up">
                  <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C8C8C]">
                    Select Delivery Location
                  </div>
                  {cities.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        onSelectCity(c);
                        setCityOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 hover:bg-rose-50/70 transition-colors cursor-pointer ${
                        selectedCity?.id === c.id ? 'bg-rose-50/60' : ''
                      }`}
                    >
                      <MapPin className={`w-4 h-4 mt-0.5 shrink-0 ${selectedCity?.id === c.id ? 'text-[#E23744]' : 'text-[#8C8C8C]'}`} />
                      <div>
                        <div className="text-sm font-semibold text-[#1C1C1C]">{c.name}</div>
                        <div className="text-xs text-[#696969]">{c.area}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="w-px h-6 bg-[#E2E2E2] mx-1.5" />

            {/* Search Input */}
            <div className="flex-1 flex items-center gap-2 px-2">
              <Search className="w-4 h-4 text-[#828282] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setSearchFocused(true);
                  if (view !== 'home') onChangeView('home');
                }}
                placeholder="Search for restaurant, cuisine or a dish"
                className="w-full text-sm text-[#1C1C1C] placeholder:text-[#9C9C9C] bg-transparent outline-none"
              />
              {searchQuery && (
                <button onClick={() => onSearchChange('')} className="text-[#828282] hover:text-[#1C1C1C] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Live Autocomplete Dropdown */}
          {searchFocused && searchQuery.trim() && hasSuggestions && (
            <div className="absolute left-0 right-0 top-14 bg-white border border-[#E8E8E8] rounded-2xl shadow-2xl p-2 z-50 max-h-96 overflow-y-auto animate-slide-up">
              {suggestions.restaurants.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8C8C8C]">Restaurants</div>
                  {suggestions.restaurants.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSearchFocused(false);
                        onJumpToRestaurant(r);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-rose-50/70 text-left cursor-pointer"
                    >
                      <img src={r.image} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#1C1C1C] truncate">{r.name}</div>
                        <div className="text-xs text-[#696969] truncate">{r.cuisine}</div>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold bg-[#267E3E] text-white px-1.5 py-0.5 rounded shrink-0">
                        {r.rating} <Star className="w-2.5 h-2.5 fill-white" />
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {suggestions.dishes.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8C8C8C]">Dishes</div>
                  {suggestions.dishes.map((d) => (
                    <button
                      key={`${d.restaurantId}-${d.id}`}
                      onClick={() => {
                        setSearchFocused(false);
                        onJumpToRestaurant({ id: d.restaurantId });
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-rose-50/70 text-left cursor-pointer"
                    >
                      <img src={d.image} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#1C1C1C] truncate">{d.name}</div>
                        <div className="text-[11px] text-[#696969] truncate">{d.restaurantName} • ₹{d.price}</div>
                      </div>
                      <span className="text-[11px] text-[#696969] inline-flex items-center gap-0.5 shrink-0">
                        <Clock className="w-3 h-3" /> {d.deliveryTime}m
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Desktop Nav */}
        <nav className="ml-auto hidden sm:flex items-center gap-1.5">
          <button
            onClick={() => onChangeView('pass')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer border ${
              view === 'pass'
                ? 'bg-[#1C1C1C] text-[#F5D076] border-[#1C1C1C]'
                : activePass
                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                : 'bg-white text-[#1C1C1C] border-transparent hover:bg-neutral-100'
            }`}
          >
            <Crown className={`w-4 h-4 ${activePass || view === 'pass' ? 'text-[#D4AF37]' : 'text-[#B58900]'}`} />
            <span className="hidden lg:inline">{activePass ? 'Gold Active' : 'Gold'}</span>
          </button>

          <button
            onClick={() => onChangeView('orders')}
            className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              view === 'orders' ? 'bg-rose-50 text-[#E23744]' : 'text-[#1C1C1C] hover:bg-neutral-100'
            }`}
          >
            <ReceiptText className="w-4 h-4" />
            <span>Orders</span>
            {ordersCount > 0 && (
              <span className="text-[11px] font-bold bg-neutral-100 text-[#1C1C1C] px-1.5 py-0.5 rounded-full">
                {ordersCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onChangeView('profile')}
            className={`flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl text-sm font-semibold transition-all cursor-pointer border ${
              view === 'profile' ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white text-[#1C1C1C] border-[#E8E8E8] hover:bg-neutral-50'
            }`}
          >
            <span
              className="w-7 h-7 rounded-full text-white text-xs font-extrabold flex items-center justify-center shrink-0"
              style={{ backgroundColor: profile?.avatarColor || '#E23744' }}
            >
              {profile ? initials : <User className="w-3.5 h-3.5" />}
            </span>
            <span className="hidden md:inline max-w-[90px] truncate">{profile?.name?.split(' ')[0] || 'Profile'}</span>
          </button>

          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-[#E23744] text-white hover:bg-[#CB202D] transition-colors cursor-pointer shadow-sm"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            {cartCount > 0 && (
              <span className="bg-white text-[#E23744] text-xs font-extrabold min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </nav>

        {/* Mobile Quick Cart */}
        <button
          onClick={onOpenCart}
          className="ml-auto sm:hidden relative p-2.5 rounded-xl bg-[#E23744] text-white cursor-pointer"
          aria-label="Open Cart"
        >
          <ShoppingBag className="w-4 h-4" />
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-[#1C1C1C] text-white text-[10px] font-extrabold min-w-[18px] h-[18px] rounded-full flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Search */}
      <div className="md:hidden px-4 pb-2.5">
        <div className="flex items-center gap-2 bg-[#F8F8F8] border border-[#E8E8E8] rounded-xl h-10 px-3">
          <Search className="w-4 h-4 text-[#828282]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (view !== 'home') onChangeView('home');
            }}
            placeholder="Search restaurants or dishes..."
            className="w-full text-sm bg-transparent outline-none"
          />
          {searchQuery && (
            <button onClick={() => onSearchChange('')} className="text-[#828282] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
