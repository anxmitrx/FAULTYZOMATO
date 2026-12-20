import React, { useEffect, useState, useCallback } from 'react';
import {
  Star,
  Clock,
  SlidersHorizontal,
  Crown,
  Leaf,
  Tag,
  Plus,
  Minus,
  ShoppingBag,
  ArrowLeft,
  Heart,
  X,
  CheckCircle2,
  XCircle,
  Search,
  Home,
  ReceiptText,
  User,
  Bike,
  ArrowUpDown,
  MessageSquare,
} from 'lucide-react';
import { api } from './api.js';
import Header from './components/Header.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import CheckoutView from './components/CheckoutView.jsx';
import GoldPassView from './components/GoldPassView.jsx';
import ProfileView from './components/ProfileView.jsx';
import DeliveryStatusView from './components/DeliveryStatusView.jsx';
import DishCustomizeModal from './components/DishCustomizeModal.jsx';

const CART_STORAGE_KEY = 'zomato_cart_v1';

function loadSavedCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function App() {
  const savedCart = loadSavedCart();

  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(null);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [passPlans, setPassPlans] = useState([]);
  const [activePass, setActivePass] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profiles, setProfiles] = useState([]);

  // Discovery Filters & Sorting
  const [restaurants, setRestaurants] = useState([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [restaurantsError, setRestaurantsError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [filterVeg, setFilterVeg] = useState(false);
  const [filterGold, setFilterGold] = useState(false);
  const [filterRating, setFilterRating] = useState(false);
  const [filterFast, setFilterFast] = useState(false);
  const [filterUnder300, setFilterUnder300] = useState(false);
  const [sortBy, setSortBy] = useState('');

  // Views & Restaurant Detail
  const [view, setView] = useState('home'); // 'home' | 'restaurant' | 'checkout' | 'pass' | 'orders' | 'profile'
  const [activeRestaurant, setActiveRestaurant] = useState(null);
  const [restTab, setRestTab] = useState('menu'); // 'menu' | 'reviews'
  const [restReviews, setRestReviews] = useState([]);
  const [menuSearch, setMenuSearch] = useState('');
  const [menuFilter, setMenuFilter] = useState('all'); // 'all' | 'bestseller' | 'veg' | 'nonveg'
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevText, setNewRevText] = useState('');
  const [postingRev, setPostingRev] = useState(false);

  // Dish Customization Modal
  const [customizeItem, setCustomizeItem] = useState(null);

  // Persisted Cart & Checkout
  const [cartRestaurant, setCartRestaurant] = useState(savedCart?.restaurant || null);
  const [cartItems, setCartItems] = useState(savedCart?.items || []);
  const [cartOpen, setCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(savedCart?.coupon || '');
  const [tip, setTip] = useState(0);
  const [instructions, setInstructions] = useState('');
  const [quote, setQuote] = useState(null);

  // Orders & Toast
  const [orders, setOrders] = useState([]);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, title, subtitle) => {
    setToast({ type, title, subtitle, id: Date.now() });
    setTimeout(() => setToast(null), 3800);
  }, []);

  // Persist cart in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({ restaurant: cartRestaurant, items: cartItems, coupon: appliedCoupon })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [cartRestaurant, cartItems, appliedCoupon]);

  useEffect(() => {
    (async () => {
      const [metaRes, ordRes] = await Promise.all([api.getMeta(), api.getOrders()]);
      if (metaRes.ok) {
        setCities(metaRes.data.cities || []);
        setSelectedCity(metaRes.data.cities?.[0] || null);
        setCategories(metaRes.data.categories || []);
        setCoupons(metaRes.data.coupons || []);
        setPassPlans(metaRes.data.passPlans || []);
        setActivePass(metaRes.data.activePass || null);
        setAddresses(metaRes.data.addresses || []);
        setSelectedAddress(metaRes.data.addresses?.[0] || null);
        setProfile(metaRes.data.profile || null);
        setProfiles(metaRes.data.profiles || []);
      }
      if (ordRes.ok) setOrders(ordRes.data.orders || []);
    })();
  }, []);

  const fetchRestaurants = useCallback(async (attempt = 0) => {
    setLoadingRestaurants(true);
    setRestaurantsError(null);
    const params = {
      category: selectedCategory,
      q: searchQuery,
      veg: filterVeg,
      gold: filterGold,
      minRating: filterRating ? 4.4 : undefined,
      fast: filterFast,
      under300: filterUnder300,
      sort: sortBy || undefined,
    };
    const res = await api.getRestaurants(params);
    if (!res.ok) {
      if (attempt < 1) {
        setTimeout(() => fetchRestaurants(attempt + 1), 600);
        return;
      }
      setLoadingRestaurants(false);
      setRestaurantsError('Could not load restaurants right now. Click Retry.');
      return;
    }
    setLoadingRestaurants(false);
    setRestaurants(res.data.restaurants || []);
  }, [selectedCategory, searchQuery, filterVeg, filterGold, filterRating, filterFast, filterUnder300, sortBy]);

  const handleClearFilters = () => {
    setSelectedCategory('all');
    setFilterVeg(false);
    setFilterGold(false);
    setFilterRating(false);
    setFilterFast(false);
    setFilterUnder300(false);
    setSortBy('');
    setSearchQuery('');
  };

  useEffect(() => {
    const t = setTimeout(() => fetchRestaurants(0), 140);
    return () => clearTimeout(t);
  }, [fetchRestaurants]);

  useEffect(() => {
    if (!cartItems.length) {
      setQuote(null);
      return;
    }
    api
      .quoteCart({
        items: cartItems,
        restaurantId: cartRestaurant?.id,
        couponCode: appliedCoupon,
        distanceKm: selectedAddress?.distanceKm || 2.8,
        tip,
        cityId: selectedCity?.id || 'bengaluru',
      })
      .then((res) => {
        if (res.ok) setQuote(res.data.quote);
      });
  }, [cartItems, cartRestaurant, appliedCoupon, activePass, selectedAddress, tip, selectedCity]);

  const openRestaurant = async (rest) => {
    const res = await api.getRestaurant(rest.id);
    if (res.ok) {
      setActiveRestaurant(res.data.restaurant);
      setRestReviews(res.data.reviews || []);
      setRestTab('menu');
      setMenuSearch('');
      setMenuFilter('all');
      setView('restaurant');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleFav = async (e, restId) => {
    e.stopPropagation();
    const res = await api.toggleFavorite(restId);
    if (res.ok) {
      setProfile((p) => (p ? { ...p, favorites: res.data.favorites } : p));
      showToast('info', res.data.isFavorite ? 'Added to Favorites' : 'Removed from Favorites');
    }
  };

  const addItemToCart = (restaurant, item) => {
    const incomingKey = item.cartKey || item.id;
    const incomingQty = item.qty || 1;
    if (cartRestaurant && cartRestaurant.id !== restaurant.id && cartItems.length > 0) {
      const ok = window.confirm(`Your cart has items from ${cartRestaurant.name}. Clear it and add items from ${restaurant.name}?`);
      if (!ok) return;
      setCartItems([{ ...item, cartKey: incomingKey, qty: incomingQty }]);
      setCartRestaurant(restaurant);
      setAppliedCoupon('');
      showToast('success', 'Added to Cart', `${incomingQty}× ${item.name}`);
      return;
    }
    setCartRestaurant(restaurant);
    setCartItems((prev) => {
      const existing = prev.find((i) => (i.cartKey || i.id) === incomingKey);
      if (existing) {
        return prev.map((i) => ((i.cartKey || i.id) === incomingKey ? { ...i, qty: i.qty + incomingQty } : i));
      }
      return [...prev, { ...item, cartKey: incomingKey, qty: incomingQty }];
    });
    showToast('success', 'Added to Cart', `${incomingQty}× ${item.name}`);
  };

  const updateItemQty = (itemKey, newQty) => {
    if (newQty <= 0) {
      setCartItems((prev) => {
        const next = prev.filter((i) => (i.cartKey || i.id) !== itemKey);
        if (next.length === 0) {
          setCartRestaurant(null);
          setAppliedCoupon('');
        }
        return next;
      });
    } else {
      setCartItems((prev) => prev.map((i) => ((i.cartKey || i.id) === itemKey ? { ...i, qty: newQty } : i)));
    }
  };

  const handlePostReview = async (e) => {
    e.preventDefault();
    if (!newRevText.trim() || !activeRestaurant) return;
    setPostingRev(true);
    const res = await api.postReview(activeRestaurant.id, { rating: newRevRating, text: newRevText });
    setPostingRev(false);
    if (res.ok) {
      setRestReviews(res.data.reviews || []);
      setNewRevText('');
      setNewRevRating(5);
      showToast('success', 'Review Posted!', 'Thank you for sharing your feedback.');
    }
  };

  const handleAddAddress = async (payload) => {
    const res = await api.addAddress(payload);
    if (res.ok) {
      setAddresses(res.data.addresses);
      setSelectedAddress(res.data.address);
      showToast('success', 'Address Saved');
    } else {
      showToast('error', 'Could not save address', res.data?.message);
    }
  };

  const handleSwitchProfile = async (profileId) => {
    const res = await api.switchProfile(profileId);
    if (res.ok) {
      setProfile(res.data.profile);
      showToast('success', `Switched to ${res.data.profile.name}`);
    }
  };

  const handleReorder = (oldOrder) => {
    const found = restaurants.find((r) => r.id === oldOrder.restaurant?.id) || oldOrder.restaurant;
    setCartRestaurant(found);
    setCartItems(oldOrder.items || []);
    setView('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const getDishTotalQty = (dishId) =>
    cartRestaurant?.id === activeRestaurant?.id
      ? cartItems.filter((i) => i.id === dishId).reduce((s, i) => s + i.qty, 0)
      : 0;

  const activeLiveOrder = orders.find((o) => o.status === 'CONFIRMED');
  const filtersActive =
    selectedCategory !== 'all' || filterVeg || filterGold || filterRating || filterFast || filterUnder300 || searchQuery || sortBy;

  const filteredMenu = (activeRestaurant?.menu || []).filter((m) => {
    if (menuFilter === 'bestseller' && !m.bestseller) return false;
    if (menuFilter === 'veg' && !m.veg) return false;
    if (menuFilter === 'nonveg' && m.veg) return false;
    if (menuSearch.trim()) {
      const q = menuSearch.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-white pb-20 sm:pb-0">
      <Header
        cities={cities}
        selectedCity={selectedCity}
        onSelectCity={setSelectedCity}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        view={view}
        onChangeView={(v) => {
          setView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        activePass={activePass}
        ordersCount={orders.length}
        profile={profile}
        onJumpToRestaurant={openRestaurant}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 sm:top-24 right-4 sm:right-5 z-50 max-w-xs sm:max-w-sm animate-slide-up">
          <div
            className={`rounded-2xl shadow-xl border px-4 py-3 flex items-start gap-3 ${
              toast.type === 'error'
                ? 'bg-red-700 border-red-500 text-white'
                : toast.type === 'success'
                ? 'bg-emerald-700 border-emerald-500 text-white'
                : 'bg-[#1C1C1C] border-neutral-700 text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <XCircle className="w-5 h-5 text-red-200 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <div className="font-bold">{toast.title}</div>
              {toast.subtitle && <div className="opacity-85 mt-0.5">{toast.subtitle}</div>}
            </div>
            <button onClick={() => setToast(null)} className="ml-auto opacity-70 hover:opacity-100 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* HOME / DISCOVERY */}
        {view === 'home' && (
          <>
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-4">
              <div className="relative h-52 sm:h-64 md:h-72 rounded-3xl overflow-hidden shadow-lg">
                <img src="/images/hero-feast.jpg" alt="Delicious feast" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent flex items-center px-5 sm:px-12">
                  <div className="max-w-lg text-white">
                    <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-extrabold leading-tight">
                      Discover the best food &amp; drinks in {selectedCity?.name || 'Bengaluru'}
                    </h1>
                    <p className="text-xs sm:text-base text-neutral-200 mt-2 sm:mt-3">
                      Freshly cooked meals, customizable dishes &amp; live doorstep tracking.
                    </p>
                    <button
                      onClick={() => {
                        setAppliedCoupon('ZOMATO50');
                        showToast('success', 'Coupon ZOMATO50 Saved!', '50% OFF up to ₹100 will apply at checkout.');
                      }}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold shadow cursor-pointer"
                    >
                      <Tag className="w-3.5 h-3.5" /> Tap to Apply ZOMATO50 (50% OFF)
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Category Rail */}
            <section className="bg-[#F8F8F8] border-y border-[#EFEFEF] py-6 sm:py-7 mt-2">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="font-display text-lg sm:text-2xl font-bold text-[#1C1C1C] mb-4 sm:mb-5">
                  Inspiration for your first order
                </h2>
                <div className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2">
                  {categories.map((cat) => {
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
                      >
                        <div
                          className={`w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-[3px] transition-all shadow-sm ${
                            active ? 'border-[#E23744] scale-105 shadow-md' : 'border-white group-hover:border-rose-200'
                          }`}
                        >
                          <img src={cat.image} alt={cat.label} className="w-full h-full object-cover" />
                        </div>
                        <span className={`text-xs sm:text-sm font-semibold ${active ? 'text-[#E23744]' : 'text-[#363636]'}`}>
                          {cat.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Filters, Sort & Grid */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCDCDC] text-xs font-semibold text-[#696969] shrink-0">
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
                </span>

                {/* Sort Select */}
                <div className="relative inline-flex items-center shrink-0">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#696969] absolute left-3 pointer-events-none" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="pl-8 pr-3 py-2 rounded-xl border border-[#DCDCDC] text-xs font-semibold text-[#1C1C1C] bg-white outline-none cursor-pointer"
                  >
                    <option value="">Sort: Relevance</option>
                    <option value="rating">Rating: High to Low</option>
                    <option value="time">Delivery: Fastest</option>
                    <option value="cost_asc">Cost: Low to High</option>
                    <option value="cost_desc">Cost: High to Low</option>
                  </select>
                </div>

                <button
                  onClick={() => setFilterRating((v) => !v)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${
                    filterRating ? 'bg-[#E23744] text-white border-[#E23744]' : 'bg-white text-[#696969] border-[#DCDCDC] hover:bg-neutral-50'
                  }`}
                >
                  Rating 4.4+
                </button>
                <button
                  onClick={() => setFilterFast((v) => !v)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${
                    filterFast ? 'bg-[#E23744] text-white border-[#E23744]' : 'bg-white text-[#696969] border-[#DCDCDC] hover:bg-neutral-50'
                  }`}
                >
                  ≤ 25 mins
                </button>
                <button
                  onClick={() => setFilterUnder300((v) => !v)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${
                    filterUnder300 ? 'bg-[#E23744] text-white border-[#E23744]' : 'bg-white text-[#696969] border-[#DCDCDC] hover:bg-neutral-50'
                  }`}
                >
                  Under ₹300/head
                </button>
                <button
                  onClick={() => setFilterVeg((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${
                    filterVeg ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-[#696969] border-[#DCDCDC] hover:bg-neutral-50'
                  }`}
                >
                  <Leaf className="w-3.5 h-3.5" /> Pure Veg
                </button>
                <button
                  onClick={() => setFilterGold((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${
                    filterGold ? 'bg-[#1C1C1C] text-[#F5D076] border-[#1C1C1C]' : 'bg-white text-[#696969] border-[#DCDCDC] hover:bg-neutral-50'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 text-[#D4AF37]" /> Gold
                </button>
                {filtersActive && (
                  <button
                    onClick={() => {
                      setSelectedCategory('all');
                      setFilterVeg(false);
                      setFilterGold(false);
                      setFilterRating(false);
                      setFilterFast(false);
                      setFilterUnder300(false);
                      setSortBy('');
                      setSearchQuery('');
                    }}
                    className="text-xs font-bold text-[#E23744] hover:underline px-2 shrink-0 cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="flex items-end justify-between mb-5">
                <h2 className="font-display text-xl sm:text-3xl font-bold text-[#1C1C1C]">
                  Delivery Restaurants in {selectedCity?.name || 'Bengaluru'}
                </h2>
                <span className="text-xs font-semibold text-[#696969]">{restaurants.length} places</span>
              </div>

              {loadingRestaurants ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="rounded-2xl overflow-hidden border border-[#F0F0F0] animate-pulse">
                      <div className="h-52 bg-neutral-200" />
                      <div className="p-4 space-y-2.5">
                        <div className="h-4 bg-neutral-200 rounded w-2/3" />
                        <div className="h-3 bg-neutral-100 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : restaurantsError ? (
                <div className="text-center py-16 bg-red-50 border border-red-200 rounded-3xl space-y-3">
                  <div className="font-display font-bold text-lg text-red-900">{restaurantsError}</div>
                  <button
                    onClick={() => fetchRestaurants(0)}
                    className="px-5 py-2.5 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer"
                  >
                    Retry Loading Restaurants
                  </button>
                </div>
              ) : restaurants.length === 0 ? (
                <div className="text-center py-16 bg-[#F8F8F8] rounded-3xl">
                  <div className="font-display font-bold text-lg text-[#1C1C1C]">No restaurants match these filters</div>
                  <p className="text-sm text-[#696969] mt-1">Try loosening your filters or searching another dish.</p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {restaurants.map((rest) => {
                    const eta = Math.max(14, rest.deliveryTime + (selectedCity?.etaOffset || 0));
                    const isFav = profile?.favorites?.includes(rest.id);
                    return (
                      <article
                        key={rest.id}
                        onClick={() => openRestaurant(rest)}
                        className="group rounded-2xl p-2.5 border border-transparent hover:border-[#E8E8E8] hover:shadow-[0_10px_30px_rgba(28,28,28,0.1)] transition-all cursor-pointer bg-white"
                      >
                        <div className="relative h-52 sm:h-56 rounded-2xl overflow-hidden bg-neutral-100">
                          <img src={rest.image} alt={rest.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

                          {rest.isPromoted && (
                            <span className="absolute top-3 left-3 text-[10px] font-semibold bg-black/55 text-white px-2 py-0.5 rounded backdrop-blur-sm">
                              Promoted
                            </span>
                          )}

                          <button
                            onClick={(e) => handleToggleFav(e, rest.id)}
                            aria-label="Favorite restaurant"
                            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow cursor-pointer"
                          >
                            <Heart className={`w-4 h-4 ${isFav ? 'fill-[#E23744] text-[#E23744]' : 'text-[#52525B]'}`} />
                          </button>

                          <span className="absolute bottom-3 left-0 bg-[#256FEF] text-white text-xs font-bold px-2.5 py-1 rounded-r-md shadow">
                            {rest.offer}
                          </span>
                          <span className="absolute bottom-3 right-3 bg-white/95 text-[#1C1C1C] text-xs font-bold px-2 py-1 rounded-md shadow flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#696969]" /> {eta} min
                          </span>
                        </div>

                        <div className="pt-3 px-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display font-bold text-lg text-[#1C1C1C] truncate group-hover:text-[#E23744] transition-colors">
                              {rest.name}
                            </h3>
                            <span className="inline-flex items-center gap-0.5 bg-[#267E3E] text-white text-xs font-bold px-1.5 py-0.5 rounded-md shrink-0">
                              {rest.rating} <Star className="w-3 h-3 fill-white" />
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-sm text-[#696969] mt-1">
                            <span className="truncate">{rest.cuisine}</span>
                            <span className="shrink-0">₹{rest.costForTwo} for two</span>
                          </div>
                          <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-[#F2F2F2] text-xs">
                            <span className="text-[#8C8C8C]">{rest.area} • {rest.distanceKm} km</span>
                            {rest.isGoldPartner && (
                              <span className="inline-flex items-center gap-1 font-bold text-[#9A7400] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                <Crown className="w-3 h-3" /> Extra {rest.goldDiscount}% Gold
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* RESTAURANT DETAIL: MENU + OFFERS + IN-MENU SEARCH + REVIEWS */}
        {view === 'restaurant' && activeRestaurant && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-slide-up">
            <button onClick={() => setView('home')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#696969] hover:text-[#1C1C1C] mb-4 cursor-pointer">
              <ArrowLeft className="w-4 h-4" /> All Restaurants
            </button>

            <div className="relative h-56 sm:h-72 rounded-3xl overflow-hidden shadow-md mb-5">
              <img src={activeRestaurant.image} alt={activeRestaurant.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex items-end p-5 sm:p-8 text-white">
                <div className="w-full flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 bg-[#267E3E] text-white text-xs font-bold px-2 py-0.5 rounded-md">
                        {activeRestaurant.rating} <Star className="w-3 h-3 fill-white" />
                      </span>
                      <span className="text-xs text-neutral-200">{activeRestaurant.reviewsCount} ratings</span>
                      {activeRestaurant.isGoldPartner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#D4AF37] text-[#141414] px-2 py-0.5 rounded-full">
                          <Crown className="w-3 h-3" /> Gold Extra {activeRestaurant.goldDiscount}% OFF
                        </span>
                      )}
                    </div>
                    <h1 className="font-display text-2xl sm:text-4xl font-extrabold">{activeRestaurant.name}</h1>
                    <p className="text-xs sm:text-sm text-neutral-200 mt-1">
                      {activeRestaurant.cuisine} • {activeRestaurant.area} • {activeRestaurant.deliveryTime} mins
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* One-Tap Offers Carousel */}
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 mb-5">
              {coupons.slice(0, 4).map((c) => (
                <button
                  key={c.code}
                  onClick={() => {
                    setAppliedCoupon(c.code);
                    showToast('success', `${c.code} Applied!`, c.title);
                  }}
                  className={`shrink-0 text-left px-4 py-2.5 rounded-2xl border transition-all cursor-pointer ${
                    appliedCoupon === c.code
                      ? 'border-emerald-400 bg-emerald-50'
                      : 'border-[#E8E8E8] bg-[#FAFAFA] hover:border-[#E23744]/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1C1C1C]">
                    <Tag className="w-3.5 h-3.5 text-[#E23744]" /> {c.title}
                  </div>
                  <div className="text-[10.5px] font-mono text-[#696969] mt-0.5">
                    Tap to use <span className="font-bold text-[#E23744]">{c.code}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Tabs: Menu vs Reviews */}
            <div className="flex border-b border-[#E8E8E8] mb-5 gap-6">
              <button
                onClick={() => setRestTab('menu')}
                className={`pb-3 text-sm font-bold border-b-2 cursor-pointer transition-colors ${
                  restTab === 'menu' ? 'border-[#E23744] text-[#E23744]' : 'border-transparent text-[#696969]'
                }`}
              >
                Order Menu ({activeRestaurant.menu.length})
              </button>
              <button
                onClick={() => setRestTab('reviews')}
                className={`pb-3 text-sm font-bold border-b-2 cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                  restTab === 'reviews' ? 'border-[#E23744] text-[#E23744]' : 'border-transparent text-[#696969]'
                }`}
              >
                <MessageSquare className="w-4 h-4" /> Reviews ({restReviews.length})
              </button>
            </div>

            {restTab === 'menu' ? (
              <>
                {/* In-Menu Search & Filter Chips */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
                  <div className="flex-1 flex items-center gap-2 bg-[#F8F8F8] border border-[#E8E8E8] rounded-xl h-10 px-3">
                    <Search className="w-4 h-4 text-[#828282]" />
                    <input
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      placeholder={`Search within ${activeRestaurant.name}...`}
                      className="w-full text-sm bg-transparent outline-none"
                    />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'bestseller', label: 'Bestsellers' },
                      { id: 'veg', label: 'Veg' },
                      { id: 'nonveg', label: 'Non-Veg' },
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        onClick={() => setMenuFilter(chip.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer shrink-0 ${
                          menuFilter === chip.id
                            ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]'
                            : 'bg-white border-[#DCDCDC] text-[#52525B]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-[#EFEFEF] border-y border-[#EFEFEF]">
                  {filteredMenu.length === 0 ? (
                    <div className="py-12 text-center text-sm text-[#696969]">No dishes match your filter.</div>
                  ) : (
                    filteredMenu.map((item) => {
                      const totalQty = getDishTotalQty(item.id);
                      return (
                        <div key={item.id} className="py-5 sm:py-6 flex items-start justify-between gap-4 sm:gap-5">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className={`w-4 h-4 rounded-[4px] border-2 flex items-center justify-center ${item.veg ? 'border-emerald-600' : 'border-red-600'}`}>
                                <span className={`w-2 h-2 rounded-full ${item.veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                              </span>
                              {item.bestseller && (
                                <span className="text-[11px] font-bold text-[#E23744] bg-rose-50 px-2 py-0.5 rounded-full">Bestseller</span>
                              )}
                              <span className="text-xs font-semibold text-amber-600">★ {item.rating}</span>
                            </div>
                            <h3 className="font-display font-bold text-base sm:text-lg text-[#1C1C1C]">{item.name}</h3>
                            <div className="font-bold text-sm text-[#1C1C1C] mt-1">₹{item.price}</div>
                            <p className="text-xs sm:text-sm text-[#696969] mt-1.5 leading-relaxed max-w-2xl">{item.desc}</p>
                            <button
                              onClick={() => setCustomizeItem(item)}
                              className="mt-2 text-[11px] font-bold text-[#E23744] hover:underline cursor-pointer"
                            >
                              Customisable (Size, Spice &amp; Add-ons)
                            </button>
                          </div>

                          <div className="relative shrink-0 flex flex-col items-center">
                            <img src={item.image} alt={item.name} className="w-28 h-24 sm:w-36 sm:h-32 rounded-2xl object-cover border border-black/5 shadow-sm" />
                            <div className="-mt-4 sm:-mt-5 z-10">
                              <button
                                onClick={() => setCustomizeItem(item)}
                                className={`px-5 sm:px-7 py-2 rounded-xl font-extrabold text-xs shadow-md cursor-pointer transition-colors ${
                                  totalQty > 0
                                    ? 'bg-[#E23744] text-white hover:bg-[#CB202D]'
                                    : 'bg-white border-2 border-[#E23744]/40 text-[#E23744] hover:bg-rose-50'
                                }`}
                              >
                                {totalQty > 0 ? `ADDED (${totalQty}) +` : 'ADD +'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              /* Reviews & Ratings Tab */
              <div className="space-y-6">
                <form onSubmit={handlePostReview} className="bg-[#F8F8F8] border border-[#E8E8E8] rounded-2xl p-5 space-y-3">
                  <div className="font-display font-bold text-sm text-[#1C1C1C]">Write a Review</div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button type="button" key={n} onClick={() => setNewRevRating(n)} className="cursor-pointer">
                        <Star className={`w-6 h-6 ${n <= newRevRating ? 'fill-amber-400 text-amber-500' : 'text-neutral-300'}`} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={newRevText}
                    onChange={(e) => setNewRevText(e.target.value)}
                    placeholder="Share your experience with the food quality, packaging & delivery..."
                    className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] rounded-xl text-sm outline-none focus:border-[#E23744]"
                  />
                  <button
                    type="submit"
                    disabled={postingRev}
                    className="px-5 py-2 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {postingRev ? 'Posting...' : 'Post Review'}
                  </button>
                </form>

                <div className="space-y-3">
                  {restReviews.map((rev) => (
                    <div key={rev.id} className="border border-[#E8E8E8] rounded-2xl p-4 bg-white">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-rose-100 text-[#E23744] font-extrabold text-sm flex items-center justify-center">
                            {rev.author[0]}
                          </div>
                          <div>
                            <div className="font-bold text-sm text-[#1C1C1C]">{rev.author}</div>
                            <div className="text-[11px] text-[#8C8C8C]">{rev.tag} • {rev.date}</div>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-0.5 bg-[#267E3E] text-white text-xs font-bold px-2 py-0.5 rounded-md">
                          {rev.rating} <Star className="w-3 h-3 fill-white" />
                        </span>
                      </div>
                      <p className="text-sm text-[#52525B] mt-3 leading-relaxed">{rev.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* DEDICATED CHECKOUT */}
        {view === 'checkout' && (
          <CheckoutView
            restaurant={cartRestaurant}
            items={cartItems}
            onUpdateQty={updateItemQty}
            quote={quote}
            coupons={coupons}
            appliedCouponCode={appliedCoupon}
            onApplyCoupon={setAppliedCoupon}
            activePass={activePass}
            onOpenGoldPass={() => setView('pass')}
            addresses={addresses}
            selectedAddress={selectedAddress}
            onSelectAddress={setSelectedAddress}
            onAddAddress={handleAddAddress}
            profile={profile}
            tip={tip}
            onSetTip={setTip}
            instructions={instructions}
            onSetInstructions={setInstructions}
            cityId={selectedCity?.id || 'bengaluru'}
            onOrderSuccess={(ord, loyaltyPoints) => {
              setOrders((prev) => [ord, ...prev]);
              if (loyaltyPoints !== undefined) setProfile((p) => (p ? { ...p, loyaltyPoints } : p));
              setCartItems([]);
              setCartRestaurant(null);
              setAppliedCoupon('');
              setTip(0);
              setView('orders');
              window.scrollTo({ top: 0, behavior: 'smooth' });
              showToast('success', 'Order Confirmed!', 'Tracking your rider live on the map.');
            }}
            onOrderFailed={(ord) => setOrders((prev) => [ord, ...prev])}
            onBack={() => setView(activeRestaurant ? 'restaurant' : 'home')}
          />
        )}

        {/* GOLD PASS */}
        {view === 'pass' && (
          <GoldPassView
            plans={passPlans}
            activePass={activePass}
            onPassUpdated={(p) => setActivePass(p)}
            onBack={() => setView('home')}
          />
        )}

        {/* LIVE DELIVERY STATUS & MAP */}
        {view === 'orders' && (
          <DeliveryStatusView
            orders={orders}
            onBack={() => setView('home')}
            onReorder={handleReorder}
            onOrderUpdated={(updated) =>
              setOrders((prev) => prev.map((o) => (o.orderId === updated.orderId ? updated : o)))
            }
          />
        )}

        {/* USER PROFILE */}
        {view === 'profile' && profile && (
          <ProfileView
            profile={profile}
            profiles={profiles}
            addresses={addresses}
            restaurants={restaurants}
            activePass={activePass}
            ordersCount={orders.length}
            onProfileUpdated={(p) => setProfile(p)}
            onSwitchProfile={handleSwitchProfile}
            onAddressesUpdated={(list) => {
              setAddresses(list);
              if (!list.some((a) => a.id === selectedAddress?.id)) setSelectedAddress(list[0] || null);
            }}
            onOpenRestaurant={openRestaurant}
            onOpenGoldPass={() => setView('pass')}
            onOpenOrders={() => setView('orders')}
            onBack={() => setView('home')}
          />
        )}
      </main>

      {/* Active Live Order Floating Pill (when browsing away from tracking) */}
      {activeLiveOrder && view !== 'orders' && cartCount === 0 && (
        <button
          onClick={() => setView('orders')}
          className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 bg-[#1C1C1C] hover:bg-neutral-800 text-white rounded-full px-5 py-3 shadow-2xl flex items-center gap-3 cursor-pointer animate-slide-up border border-white/10"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <Bike className="w-4 h-4 text-amber-300" />
          <span className="text-xs font-bold whitespace-nowrap">
            {activeLiveOrder.restaurant?.name} is on the way • Track Live →
          </span>
        </button>
      )}

      {/* Sticky Bottom Cart Bar */}
      {cartCount > 0 && !cartOpen && view !== 'checkout' && view !== 'orders' && (
        <div className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-lg animate-slide-up">
          <button
            onClick={() => setView('checkout')}
            className="w-full bg-[#E23744] hover:bg-[#CB202D] text-white rounded-2xl px-5 py-3.5 shadow-2xl shadow-rose-500/35 flex items-center justify-between cursor-pointer transition-colors"
          >
            <div className="text-left">
              <div className="text-xs font-extrabold uppercase tracking-wider">
                {cartCount} {cartCount === 1 ? 'ITEM' : 'ITEMS'} • ₹{quote?.grandTotal || 0}
              </div>
              <div className="text-[11px] text-rose-100 truncate max-w-[180px] sm:max-w-xs">{cartRestaurant?.name}</div>
            </div>
            <span className="inline-flex items-center gap-1.5 font-extrabold text-sm">
              <ShoppingBag className="w-4 h-4" /> Checkout →
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E8E8E8] grid grid-cols-4 h-16 px-2">
        {[
          { id: 'home', label: 'Delivery', icon: Home },
          { id: 'pass', label: 'Gold', icon: Crown },
          { id: 'orders', label: 'Orders', icon: ReceiptText },
          { id: 'profile', label: 'Profile', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = view === item.id || (item.id === 'home' && view === 'restaurant');
          return (
            <button
              key={item.id}
              onClick={() => {
                setView(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-[#E23744]' : 'text-[#696969]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Clean Footer */}
      <footer className="bg-[#F8F8F8] border-t border-[#E8E8E8] py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#696969]">
          <div className="flex items-center gap-3">
            <span className="font-display text-2xl font-extrabold italic text-[#E23744]">zomato</span>
            <span>Discover the best food &amp; drinks near you.</span>
          </div>
          <div className="flex items-center gap-5">
            <button onClick={() => setView('home')} className="hover:text-[#1C1C1C] cursor-pointer">Restaurants</button>
            <button onClick={() => setView('pass')} className="hover:text-[#1C1C1C] cursor-pointer">Zomato Gold</button>
            <button onClick={() => setView('orders')} className="hover:text-[#1C1C1C] cursor-pointer">Track Order</button>
            <button onClick={() => setView('profile')} className="hover:text-[#1C1C1C] cursor-pointer">Profile</button>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        restaurant={cartRestaurant}
        items={cartItems}
        onUpdateQty={updateItemQty}
        onClearCart={() => {
          setCartItems([]);
          setCartRestaurant(null);
          setAppliedCoupon('');
        }}
        quote={quote}
        activePass={activePass}
        onOpenGoldPass={() => setView('pass')}
        onGoToCheckout={() => {
          setView('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <DishCustomizeModal
        open={Boolean(customizeItem)}
        item={customizeItem}
        restaurant={activeRestaurant}
        onClose={() => setCustomizeItem(null)}
        onAdd={addItemToCart}
      />
    </div>
  );
}
