import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { CITIES, CATEGORIES, PASS_PLANS, COUPONS, RESTAURANTS, INITIAL_ADDRESSES, RIDERS } from './data.js';
import { ChaosTelemetryEngine } from './chaosEngine.js';
import { loadState, scheduleSaveState } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const engine = new ChaosTelemetryEngine();
const persisted = loadState();
if (persisted?.orders?.length) {
  engine.orders = persisted.orders;
}

// In-memory user profiles (switchable realistic customer accounts)
const restaurantReviews = new Map();
function getReviewsFor(restId) {
  if (!restaurantReviews.has(restId)) {
    restaurantReviews.set(restId, [
      { id: 'rev-1', author: 'Ananya Verma', rating: 5, tag: 'DELIVERY', date: '2 days ago', text: 'Piping hot when it arrived! Portions are generous and packaging kept everything crisp.' },
      { id: 'rev-2', author: 'Vikram Rao', rating: 4, tag: 'DELIVERY', date: '5 days ago', text: 'Authentic flavors and great value with the Gold discount. Would love slightly spicier chutney.' },
      { id: 'rev-3', author: 'Sneha Kulkarni', rating: 5, tag: 'DELIVERY', date: '1 week ago', text: 'Easily our go-to weekend dinner spot. Rider reached 5 minutes ahead of ETA!' },
    ]);
  }
  return restaurantReviews.get(restId);
}

let profiles = [
  {
    id: 'usr-aarav',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91 98765 43210',
    avatarColor: '#E23744',
    dietaryPreference: 'All',
    memberSince: 'March 2023',
    zomatoCredits: 320,
    loyaltyPoints: 1480,
    notifications: { orderUpdates: true, smsAlerts: true, offers: false, whatsapp: true },
    favorites: ['meghana-biryani-house', 'brik-oven-craft', 'rameshwaram-tiffin'],
    savedPayments: [
      { id: 'pm-1', type: 'upi', label: 'Google Pay UPI', detail: 'aarav@okaxis', isDefault: true },
      { id: 'pm-2', type: 'card', label: 'HDFC Millennia', detail: '•••• •••• •••• 4242', isDefault: false },
      { id: 'pm-3', type: 'wallet', label: 'Amazon Pay', detail: 'Balance ₹1,250', isDefault: false },
    ],
  },
  {
    id: 'usr-priya',
    name: 'Priya Menon',
    email: 'priya.menon@example.com',
    phone: '+91 98450 77889',
    avatarColor: '#256FEF',
    dietaryPreference: 'Pure Veg',
    memberSince: 'August 2024',
    zomatoCredits: 150,
    loyaltyPoints: 640,
    notifications: { orderUpdates: true, smsAlerts: false, offers: true, whatsapp: true },
    favorites: ['rameshwaram-tiffin', 'magnolia-patisserie'],
    savedPayments: [
      { id: 'pm-p1', type: 'upi', label: 'PhonePe UPI', detail: 'priya@ybl', isDefault: true },
    ],
  },
];

let currentProfileId = persisted?.currentProfileId || profiles[0].id;
let activePass = persisted?.activePass || null;
let savedAddresses = persisted?.savedAddresses?.length ? persisted.savedAddresses : [...INITIAL_ADDRESSES];
if (persisted?.profiles?.length) profiles = persisted.profiles;
if (persisted?.reviews) {
  for (const [k, v] of Object.entries(persisted.reviews)) {
    restaurantReviews.set(k, v);
  }
}

function persistNow() {
  scheduleSaveState(() => ({
    orders: engine.orders,
    profiles,
    currentProfileId,
    activePass,
    savedAddresses,
    reviews: Object.fromEntries(restaurantReviews.entries()),
  }));
}

function getActiveProfile() {
  return profiles.find((p) => p.id === currentProfileId) || profiles[0];
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function calcCartQuote({ items = [], restaurantId, couponCode, hasGold, distanceKm = 2.8, tip = 0, cityId = 'bengaluru' }) {
  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);
  const itemTotal = items.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.qty || 1), 0);

  const rawSurge = itemTotal > 0 ? 15 : 0;
  const surgeFee = hasGold ? 0 : rawSurge;

  const baseDeliveryFee = Math.max(25, Math.round(20 + distanceKm * 8));
  let deliveryFee = itemTotal === 0 ? 0 : baseDeliveryFee;
  if (hasGold && itemTotal >= 149 && distanceKm <= 7) deliveryFee = 0;

  let goldDiscount = 0;
  if (hasGold && restaurant?.isGoldPartner && itemTotal >= 199) {
    goldDiscount = Math.min(120, Math.round((itemTotal * (restaurant.goldDiscount || 15)) / 100));
  }

  let couponDiscount = 0;
  let appliedCoupon = null;
  let couponError = null;
  if (couponCode) {
    const found = COUPONS.find((c) => c.code.toUpperCase() === couponCode.trim().toUpperCase());
    if (!found) {
      couponError = `Coupon "${couponCode}" is invalid.`;
    } else if (found.goldOnly && !hasGold) {
      couponError = `${found.code} is exclusive to Gold Delivery Pass members.`;
    } else if (itemTotal < found.minOrder) {
      couponError = `Add items worth ₹${found.minOrder - itemTotal} more to apply ${found.code}.`;
    } else {
      appliedCoupon = found;
      if (found.discountType === 'flat') couponDiscount = found.value;
      else if (found.discountType === 'percent') couponDiscount = Math.min(found.maxDiscount, Math.round((itemTotal * found.value) / 100));
      else if (found.discountType === 'free_delivery') {
        deliveryFee = 0;
        couponDiscount = Math.min(baseDeliveryFee, found.maxDiscount);
      }
    }
  }

  const platformFee = itemTotal > 0 ? 6 : 0;
  const taxable = Math.max(0, itemTotal - couponDiscount - goldDiscount);
  const gst = Math.round(taxable * 0.05);
  const grandTotal = Math.max(0, taxable + deliveryFee + surgeFee + platformFee + gst + Number(tip || 0));

  const city = CITIES.find((c) => c.id === cityId) || CITIES[0];
  const etaMinutes = Math.max(15, (restaurant?.deliveryTime || 25) + city.etaOffset);

  return {
    itemTotal,
    baseDeliveryFee,
    deliveryFee,
    rawSurge,
    surgeFee,
    platformFee,
    gst,
    tip: Number(tip || 0),
    goldDiscount,
    couponDiscount,
    appliedCoupon,
    couponError,
    totalSavings: (hasGold ? (baseDeliveryFee - deliveryFee) + (rawSurge - surgeFee) + goldDiscount : 0) + couponDiscount,
    grandTotal,
    etaMinutes,
  };
}

// Compute live rider GPS/progress state for confirmed orders
function buildTrackingState(order) {
  if (!order || order.status !== 'CONFIRMED') return null;
  const elapsedSec = Math.max(0, (Date.now() - new Date(order.createdAt).getTime()) / 1000);
  // Complete full delivery journey across ~90 seconds for interactive live map demo
  const progress = Math.min(1, elapsedSec / 90);
  let stageIndex = 0;
  let stageLabel = 'Order Placed';
  let statusText = 'Waiting for restaurant confirmation...';

  if (progress >= 0.98) {
    stageIndex = 5;
    stageLabel = 'Delivered';
    statusText = 'Enjoy your meal! Delivered safely to your doorstep.';
  } else if (progress >= 0.8) {
    stageIndex = 4;
    stageLabel = 'Arriving Soon';
    statusText = `${order.rider.name} is entering your street`;
  } else if (progress >= 0.35) {
    stageIndex = 3;
    stageLabel = 'On the Way';
    statusText = `${order.rider.name} picked up your order and is heading to you`;
  } else if (progress >= 0.16) {
    stageIndex = 2;
    stageLabel = 'Preparing Food';
    statusText = `${order.restaurant.name} is freshly preparing your dishes`;
  } else if (progress >= 0.06) {
    stageIndex = 1;
    stageLabel = 'Order Accepted';
    statusText = `${order.restaurant.name} accepted your order`;
  }

  const distanceTotalKm = order.address?.distanceKm || 2.8;
  const riderTravelProgress = progress < 0.35 ? 0 : Math.min(1, (progress - 0.35) / 0.65);
  const distanceRemainingKm = Number(Math.max(0, distanceTotalKm * (1 - riderTravelProgress)).toFixed(2));
  const etaMins = Math.max(0, Math.round((order.etaMinutes || 24) * (1 - progress)));
  const speedKmh = progress >= 0.35 && progress < 0.98 ? Math.round(18 + Math.sin(elapsedSec / 3) * 6 + 4) : 0;

  return {
    orderId: order.orderId,
    progress: Number(progress.toFixed(3)),
    riderTravelProgress: Number(riderTravelProgress.toFixed(3)),
    stageIndex,
    stageLabel,
    statusText,
    etaMinutes: etaMins,
    distanceTotalKm,
    distanceRemainingKm,
    speedKmh,
    riderHeading: progress >= 0.35 ? 'Towards Delivery Location' : 'At Restaurant Pickup',
    rider: order.rider,
    messages: order.riderMessages || [],
    updatedAt: new Date().toISOString(),
  };
}

// ============================================================
// ZOMATO STOREFRONT & PROFILE REST API
// ============================================================

app.get('/api/meta', (req, res) => {
  res.json({
    cities: CITIES,
    categories: CATEGORIES,
    coupons: COUPONS,
    passPlans: PASS_PLANS,
    activePass,
    addresses: savedAddresses,
    profile: getActiveProfile(),
    profiles: profiles.map(({ id, name, email, avatarColor }) => ({ id, name, email, avatarColor })),
  });
});

app.get('/api/restaurants', (req, res) => {
  const { category, q, veg, gold, minRating, fast, under300, sort } = req.query;
  let list = [...RESTAURANTS];

  if (category && category !== 'all') list = list.filter((r) => r.category === category);
  if (veg === 'true') list = list.filter((r) => r.isPureVeg);
  if (gold === 'true') list = list.filter((r) => r.isGoldPartner);
  if (minRating) list = list.filter((r) => r.rating >= Number(minRating));
  if (fast === 'true') list = list.filter((r) => r.deliveryTime <= 25);
  if (under300 === 'true') list = list.filter((r) => r.costForTwo <= 600);
  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    list = list.filter(
      (r) =>
        r.name.toLowerCase().includes(term) ||
        r.cuisine.toLowerCase().includes(term) ||
        r.area.toLowerCase().includes(term) ||
        r.menu.some((m) => m.name.toLowerCase().includes(term) || m.desc.toLowerCase().includes(term))
    );
  }

  if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  else if (sort === 'time') list.sort((a, b) => a.deliveryTime - b.deliveryTime);
  else if (sort === 'cost_asc') list.sort((a, b) => a.costForTwo - b.costForTwo);
  else if (sort === 'cost_desc') list.sort((a, b) => b.costForTwo - a.costForTwo);

  res.json({ restaurants: list, total: list.length });
});

app.get('/api/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ restaurants: [], dishes: [] });
  const matchedRests = RESTAURANTS.filter(
    (r) => r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q) || r.area.toLowerCase().includes(q)
  ).slice(0, 4);
  const matchedDishes = [];
  for (const r of RESTAURANTS) {
    for (const m of r.menu) {
      if (m.name.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q)) {
        matchedDishes.push({
          ...m,
          restaurantId: r.id,
          restaurantName: r.name,
          deliveryTime: r.deliveryTime,
          rating: m.rating || r.rating,
        });
      }
      if (matchedDishes.length >= 6) break;
    }
    if (matchedDishes.length >= 6) break;
  }
  res.json({ restaurants: matchedRests, dishes: matchedDishes });
});

app.get('/api/restaurants/:id', (req, res) => {
  const restaurant = RESTAURANTS.find((r) => r.id === req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
  res.json({ restaurant, reviews: getReviewsFor(restaurant.id) });
});

app.post('/api/restaurants/:id/reviews', (req, res) => {
  const restaurant = RESTAURANTS.find((r) => r.id === req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
  const { rating = 5, text = '' } = req.body || {};
  if (!text.trim()) return res.status(400).json({ error: 'Review text required' });
  const list = getReviewsFor(restaurant.id);
  const rev = {
    id: `rev-${Date.now()}`,
    author: getActiveProfile().name,
    rating: Math.max(1, Math.min(5, Number(rating))),
    tag: 'VERIFIED ORDER',
    date: 'Just now',
    text: text.trim(),
  };
  list.unshift(rev);
  persistNow();
  res.status(201).json({ ok: true, review: rev, reviews: list });
});

// ---- Profiles ----
app.get('/api/profile', (req, res) => {
  res.json({
    profile: getActiveProfile(),
    profiles: profiles.map(({ id, name, email, avatarColor }) => ({ id, name, email, avatarColor })),
    addresses: savedAddresses,
    activePass,
  });
});

app.patch('/api/profile', async (req, res) => {
  await sleep(180);
  const fault = engine.evaluateActionFault(['AUTH_PROFILE_TIMEOUT']);
  if (fault) {
    const incident = engine.triggerIncident(fault.code, { source: 'profile-update' });
    return res.status(incident.httpStatus).json({
      ok: false,
      error: fault.title,
      message: fault.userMessage,
      referenceId: incident.traceId,
    });
  }

  const profile = getActiveProfile();
  const { name, email, phone, dietaryPreference, notifications } = req.body || {};
  if (name) profile.name = String(name).trim();
  if (email) profile.email = String(email).trim();
  if (phone) profile.phone = String(phone).trim();
  if (dietaryPreference) profile.dietaryPreference = dietaryPreference;
  if (notifications) profile.notifications = { ...profile.notifications, ...notifications };

  engine.addLog('info', 'auth-service', `Profile updated for ${profile.name}`);
  persistNow();
  res.json({ ok: true, profile });
});

app.post('/api/profile/switch', (req, res) => {
  const { profileId } = req.body || {};
  const found = profiles.find((p) => p.id === profileId);
  if (!found) return res.status(404).json({ error: 'Profile not found' });
  currentProfileId = found.id;
  engine.addLog('info', 'auth-service', `Switched active account to ${found.name}`);
  res.json({ ok: true, profile: found });
});

app.post('/api/favorites/toggle', (req, res) => {
  const { restaurantId } = req.body || {};
  const profile = getActiveProfile();
  if (!restaurantId) return res.status(400).json({ error: 'restaurantId required' });
  const exists = profile.favorites.includes(restaurantId);
  if (exists) profile.favorites = profile.favorites.filter((id) => id !== restaurantId);
  else profile.favorites.push(restaurantId);
  res.json({ ok: true, favorites: profile.favorites, isFavorite: !exists });
});

// ---- Saved Payment Methods ----
app.post('/api/payments/methods', async (req, res) => {
  await sleep(160);
  const fault = engine.evaluateActionFault(['PAYMENT_GATEWAY_502', 'UPI_COLLECT_TIMEOUT']);
  if (fault) {
    const incident = engine.triggerIncident(fault.code, { source: 'payment-method-add' });
    return res.status(incident.httpStatus).json({
      ok: false,
      error: fault.title,
      message: fault.userMessage,
      referenceId: incident.traceId,
    });
  }

  const profile = getActiveProfile();
  const { type = 'upi', label, detail } = req.body || {};
  if (!label || !detail) return res.status(400).json({ error: 'Label and detail are required' });
  const method = { id: `pm-${Date.now()}`, type, label, detail, isDefault: false };
  profile.savedPayments.push(method);
  res.status(201).json({ ok: true, method, savedPayments: profile.savedPayments });
});

app.delete('/api/payments/methods/:id', (req, res) => {
  const profile = getActiveProfile();
  profile.savedPayments = profile.savedPayments.filter((m) => m.id !== req.params.id);
  res.json({ ok: true, savedPayments: profile.savedPayments });
});

// ---- Addresses ----
app.post('/api/addresses', async (req, res) => {
  await sleep(150);
  const fault = engine.evaluateActionFault(['AUTH_PROFILE_TIMEOUT', 'DB_DEADLOCK_RETRY_EXHAUSTED']);
  if (fault) {
    const incident = engine.triggerIncident(fault.code, { source: 'address-save' });
    return res.status(incident.httpStatus).json({
      ok: false,
      error: fault.title,
      message: fault.userMessage,
      referenceId: incident.traceId,
    });
  }

  const { label, line1, line2, phone } = req.body || {};
  if (!line1) return res.status(400).json({ error: 'Address line1 is required' });
  const addr = {
    id: `addr-${Date.now()}`,
    label: label || 'Other',
    line1,
    line2: line2 || 'Bengaluru',
    phone: phone || getActiveProfile().phone,
    distanceKm: Number((1.5 + Math.random() * 4.5).toFixed(1)),
  };
  savedAddresses.push(addr);
  persistNow();
  res.status(201).json({ ok: true, address: addr, addresses: savedAddresses });
});

app.delete('/api/addresses/:id', (req, res) => {
  if (savedAddresses.length <= 1) return res.status(400).json({ error: 'Keep at least one address.' });
  savedAddresses = savedAddresses.filter((a) => a.id !== req.params.id);
  res.json({ ok: true, addresses: savedAddresses });
});

// ---- Cart Quote ----
app.post('/api/cart/quote', (req, res) => {
  const quote = calcCartQuote({
    ...req.body,
    hasGold: Boolean(activePass),
  });
  res.json({ quote, hasGold: Boolean(activePass) });
});

// ---- Delivery Pass (Zomato Gold) ----
app.get('/api/pass', (req, res) => {
  res.json({ plans: PASS_PLANS, activePass });
});

app.post('/api/pass/subscribe', async (req, res) => {
  const { planId, paymentMethod = 'upi' } = req.body || {};
  const plan = PASS_PLANS.find((p) => p.id === planId);
  if (!plan) return res.status(404).json({ error: 'Plan not found' });

  engine.stats.totalPassSubscriptions += 1;
  await sleep(350);

  const fault = engine.evaluateActionFault(['PASS_ENTITLEMENT_DESYNC', 'PAYMENT_GATEWAY_502', 'UPI_COLLECT_TIMEOUT']);
  if (fault) {
    engine.stats.failedPassSubscriptions += 1;
    const incident = engine.triggerIncident(fault.code, {
      orderValue: plan.price,
      source: 'pass-subscription',
    });
    return res.status(incident.httpStatus).json({
      ok: false,
      status: 'FAILED',
      error: fault.title,
      message: fault.userMessage,
      referenceId: incident.traceId,
    });
  }

  const days = plan.id === 'gold-annual' ? 365 : plan.id === 'gold-quarterly' ? 90 : 30;
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + days * 24 * 60 * 60 * 1000);
  activePass = {
    planId: plan.id,
    name: plan.name,
    price: plan.price,
    paymentMethod,
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
  persistNow();

  engine.addLog('info', 'pass-entitlement-service', `Activated ${plan.name} via ${paymentMethod}`);
  engine.appendAudit({
    eventType: 'GOLD_PASS_ACTIVATED',
    actor: getActiveProfile().email,
    summary: `Subscribed to ${plan.name} (₹${plan.price}) via ${paymentMethod}`,
    policyDecision: 'ALLOW',
    metadata: { planId: plan.id, price: plan.price, paymentMethod },
  });

  res.status(201).json({ ok: true, activePass });
});

app.post('/api/pass/cancel', (req, res) => {
  activePass = null;
  persistNow();
  res.json({ ok: true, activePass: null });
});

// ---- Mock Razorpay Payment Gateway Endpoints ----
const RZP_TEST_SECRET = 'rzp_test_mock_secret_key_2026';

app.post('/api/payments/razorpay/create-order', async (req, res) => {
  const { amount, currency = 'INR', receipt = `rcpt_${Date.now()}`, notes = {} } = req.body || {};
  const numericRupees = Number(amount || 0);
  if (!numericRupees || numericRupees <= 0) {
    return res.status(400).json({ error: 'Valid positive amount is required' });
  }
  const orderId = `order_RZP_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const rzpOrder = {
    id: orderId,
    entity: 'order',
    amount: Math.round(numericRupees * 100), // paise (exact Razorpay schema)
    amountInRupees: numericRupees,
    currency,
    receipt,
    status: 'created',
    notes,
    created_at: Math.floor(Date.now() / 1000),
  };
  engine.addLog('info', 'payment-gateway', `Razorpay order created: ${orderId} (₹${numericRupees})`);
  res.status(201).json({ ok: true, keyId: 'rzp_test_ZomatoMock2026', order: rzpOrder });
});

app.post('/api/payments/razorpay/verify', async (req, res) => {
  await sleep(350);
  const { razorpayOrderId, method = 'upi', simulateOutcome = 'auto', upiId = '', cardNumber = '' } = req.body || {};
  if (!razorpayOrderId) {
    return res.status(400).json({ ok: false, error: 'Missing razorpayOrderId' });
  }

  // Deterministic user-selected test decline OR 1-in-4 backend failure
  const cleanCard = String(cardNumber).replace(/\s/g, '');
  let fault = null;
  if (simulateOutcome === 'fail' || cleanCard === '4000000000000002' || String(upiId).toLowerCase().includes('fail')) {
    fault = {
      code: method === 'upi' ? 'UPI_COLLECT_TIMEOUT' : 'PAYMENT_GATEWAY_502',
      title: method === 'upi' ? 'UPI Payment Timed Out' : 'Card Declined by Issuing Bank',
      userMessage:
        method === 'upi'
          ? 'Your UPI app did not approve the request in time. No money was deducted.'
          : 'Your issuing bank declined the transaction. Please try another card or UPI.',
    };
    engine.triggerIncident(fault.code, { source: 'razorpay-verify' });
  } else if (simulateOutcome === 'auto') {
    const autoFault = engine.evaluateActionFault(
      method === 'upi' ? ['UPI_COLLECT_TIMEOUT', 'PAYMENT_GATEWAY_502'] : ['PAYMENT_GATEWAY_502']
    );
    if (autoFault) {
      const incident = engine.triggerIncident(autoFault.code, { source: 'razorpay-verify' });
      return res.status(incident.httpStatus).json({
        ok: false,
        error: {
          code: autoFault.code,
          description: autoFault.userMessage,
          source: 'bank',
          step: 'payment_authorization',
          reason: autoFault.title,
          referenceId: incident.traceId,
        },
      });
    }
  }

  if (fault) {
    return res.status(402).json({
      ok: false,
      error: {
        code: fault.code,
        description: fault.userMessage,
        source: 'bank',
        step: 'payment_authentication',
        reason: fault.title,
      },
    });
  }

  const paymentId = `pay_RZP_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const signature = crypto
    .createHmac('sha256', RZP_TEST_SECRET)
    .update(`${razorpayOrderId}|${paymentId}`)
    .digest('hex');

  engine.addLog('info', 'payment-gateway', `Razorpay payment verified: ${paymentId} for ${razorpayOrderId}`);
  engine.appendAudit({
    eventType: 'RAZORPAY_PAYMENT_VERIFIED',
    actor: getActiveProfile().email,
    summary: `Verified Razorpay ${method.toUpperCase()} payment ${paymentId} (${razorpayOrderId})`,
    policyDecision: 'ALLOW',
    metadata: { razorpayOrderId, paymentId, method },
  });

  res.json({
    ok: true,
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
    verified: true,
  });
});

// ---- Orders (STRICT 1-in-4 FAULT PIPELINE -> emits to external AetherOps) ----
app.post('/api/orders', async (req, res) => {
  const {
    restaurantId,
    items = [],
    addressId,
    couponCode,
    paymentMethod = 'upi',
    paymentDetail = {},
    tip = 0,
    instructions = '',
    cutlery = false,
    cityId = 'bengaluru',
    razorpayOrderId = null,
    razorpayPaymentId = null,
    razorpaySignature = null,
  } = req.body || {};

  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId) || RESTAURANTS[0];
  if (!items.length) return res.status(400).json({ error: 'Cart is empty' });

  const address = savedAddresses.find((a) => a.id === addressId) || savedAddresses[0];
  const quote = calcCartQuote({
    items,
    restaurantId: restaurant.id,
    couponCode,
    hasGold: Boolean(activePass),
    distanceKm: address?.distanceKm || 2.8,
    tip,
    cityId,
  });

  const orderId = `ZMT-${Math.floor(100000 + Math.random() * 900000)}`;
  const traceId = `TRC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  engine.stats.totalOrders += 1;
  const selectedFault = engine.evaluateOrderFault({ preferredPaymentMethod: paymentMethod });

  await sleep(selectedFault ? 380 : 280);

  if (selectedFault) {
    engine.stats.failedOrders += 1;
    const incident = engine.triggerIncident(selectedFault.code, {
      traceId,
      orderId,
      orderValue: quote.grandTotal,
      source: 'order-checkout',
    });

    const postPaymentStages = ['db', 'kitchen', 'dispatch', 'notification'];
    const order = {
      orderId,
      traceId,
      status: 'FAILED',
      failedStage: selectedFault.stage,
      failedStageLabel: selectedFault.stageLabel,
      errorCode: selectedFault.code,
      errorTitle: selectedFault.title,
      errorMessage: selectedFault.userMessage,
      httpStatus: selectedFault.httpStatus,
      restaurant: { id: restaurant.id, name: restaurant.name, image: restaurant.image, area: restaurant.area },
      items,
      address,
      paymentMethod,
      paymentDetailLabel: paymentDetail?.label || paymentMethod.toUpperCase(),
      paymentStatus: postPaymentStages.includes(selectedFault.stage) || razorpayPaymentId ? 'REFUND_INITIATED' : 'NOT_CHARGED',
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      instructions,
      cutlery,
      quote,
      rider: null,
      createdAt: new Date().toISOString(),
    };

    engine.orders.unshift(order);
    if (engine.orders.length > 50) engine.orders.pop();
    persistNow();
    engine.broadcast({ type: 'order', data: order });

    // Clean customer-facing error payload (full incident already sent to AetherOps SSE / webhook!)
    return res.status(selectedFault.httpStatus).json({
      ok: false,
      order,
      error: selectedFault.title,
      message: selectedFault.userMessage,
      referenceId: traceId,
      incidentId: incident.incidentId,
    });
  }

  engine.stats.succeededOrders += 1;
  const profile = getActiveProfile();
  profile.loyaltyPoints += Math.round(quote.grandTotal / 10);

  const rider = RIDERS[Math.floor(Math.random() * RIDERS.length)];
  const order = {
    orderId,
    traceId,
    status: 'CONFIRMED',
    restaurant: { id: restaurant.id, name: restaurant.name, image: restaurant.image, area: restaurant.area, distanceKm: restaurant.distanceKm },
    items,
    address,
    paymentMethod,
    paymentDetailLabel: paymentDetail?.label || paymentMethod.toUpperCase(),
    paymentStatus: paymentMethod === 'cod' ? 'PAY_ON_DELIVERY' : 'PAID',
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    instructions,
    cutlery,
    quote,
    rider: { ...rider, vaccinated: true, languages: 'English, Hindi, Kannada' },
    riderMessages: [
      {
        id: 'msg-init',
        sender: 'rider',
        text: `Hi ${profile.name.split(' ')[0]}! I'm ${rider.name}, your delivery partner. I'm heading to ${restaurant.name} now.`,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
    ],
    etaMinutes: quote.etaMinutes,
    createdAt: new Date().toISOString(),
  };

  engine.orders.unshift(order);
  if (engine.orders.length > 50) engine.orders.pop();

  engine.addLog('info', 'order-db-primary', `Order ${orderId} confirmed (₹${quote.grandTotal}) via ${paymentMethod}`, traceId);
  engine.appendAudit({
    eventType: 'ORDER_CONFIRMED',
    actor: profile.email,
    summary: `Order ${orderId} succeeded — ${restaurant.name} (₹${quote.grandTotal})`,
    policyDecision: 'ALLOW',
    metadata: { orderId, traceId, grandTotal: quote.grandTotal, paymentMethod },
  });
  engine.broadcast({ type: 'order', data: order });
  persistNow();

  res.status(201).json({ ok: true, order, tracking: buildTrackingState(order), loyaltyPoints: profile.loyaltyPoints });
});

app.get('/api/orders', (req, res) => {
  const enriched = engine.orders.map((o) => ({
    ...o,
    tracking: o.status === 'CONFIRMED' ? buildTrackingState(o) : null,
  }));
  res.json({ orders: enriched });
});

app.get('/api/orders/:id', (req, res) => {
  const order = engine.orders.find((o) => o.orderId === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json({ order, tracking: buildTrackingState(order) });
});

app.get('/api/orders/:id/tracking', (req, res) => {
  const order = engine.orders.find((o) => o.orderId === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json({ tracking: buildTrackingState(order) });
});

app.post('/api/orders/:id/rider-message', (req, res) => {
  const order = engine.orders.find((o) => o.orderId === req.params.id);
  if (!order || order.status !== 'CONFIRMED') return res.status(404).json({ error: 'Active order not found' });

  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Message text required' });

  const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  order.riderMessages = order.riderMessages || [];
  order.riderMessages.push({ id: `m-${Date.now()}`, sender: 'user', text, time: now });

  const replyText = text.toLowerCase().includes('gate') || text.toLowerCase().includes('door')
    ? 'Got it! I will leave it right at the doorstep / gate and call you.'
    : text.toLowerCase().includes('bell')
    ? 'Sure thing, I will not ring the bell.'
    : text.toLowerCase().includes('fast') || text.toLowerCase().includes('time')
    ? 'Riding safely and reaching you as quickly as possible!'
    : 'Noted, thanks! See you shortly.';

  order.riderMessages.push({ id: `m-${Date.now() + 1}`, sender: 'rider', text: replyText, time: now });
  persistNow();
  res.json({ ok: true, messages: order.riderMessages });
});

app.post('/api/orders/:id/rate', (req, res) => {
  const order = engine.orders.find((o) => o.orderId === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const { foodRating = 5, riderRating = 5, tags = [], note = '' } = req.body || {};
  order.userRating = { foodRating, riderRating, tags, note, ratedAt: new Date().toISOString() };
  getActiveProfile().loyaltyPoints += 25;
  engine.addLog('info', 'order-db-primary', `Order ${order.orderId} rated ${foodRating}/5 (rider ${riderRating}/5)`);
  persistNow();
  res.json({ ok: true, rating: order.userRating, loyaltyPoints: getActiveProfile().loyaltyPoints });
});

app.post('/api/orders/:id/cancel', (req, res) => {
  const order = engine.orders.find((o) => o.orderId === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status === 'CANCELLED') return res.json({ ok: true, order });
  if (order.status !== 'CONFIRMED') return res.status(400).json({ error: 'Only active orders can be cancelled.' });

  order.status = 'CANCELLED';
  order.cancelledAt = new Date().toISOString();
  order.cancelReason = req.body?.reason || 'Cancelled by customer';
  order.errorTitle = 'Order Cancelled';
  order.errorMessage = `Your order was cancelled (${order.cancelReason}). ${order.paymentMethod === 'cod' ? 'No payment was charged.' : 'Full refund has been initiated to your original payment method.'}`;
  order.paymentStatus = order.paymentMethod === 'cod' ? 'CANCELLED' : 'REFUND_INITIATED';
  engine.addLog('warn', 'order-db-primary', `Order ${order.orderId} cancelled by customer (${order.cancelReason})`);
  engine.appendAudit({
    eventType: 'ORDER_CANCELLED',
    actor: getActiveProfile().email,
    summary: `Customer cancelled order ${order.orderId} (${order.cancelReason})`,
    policyDecision: 'ALLOW',
    metadata: { orderId: order.orderId, paymentStatus: order.paymentStatus },
  });
  engine.broadcast({ type: 'order', data: order });
  persistNow();
  res.json({ ok: true, order });
});

// ============================================================
// EXTERNAL AETHEROPS MODEL TELEMETRY, FAULT & AUDIT API
// (No UI for this on the Zomato site — headless for your AI model!)
// ============================================================

app.get('/api/telemetry/topology', (req, res) => res.json(engine.getTopologySnapshot()));

app.get('/api/telemetry/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  engine.subscribeSSE(res);
});

app.get('/api/telemetry/history', (req, res) => {
  res.json({ windowSeconds: engine.history.length, snapshots: engine.history });
});

app.get('/api/telemetry/logs', (req, res) => {
  const { service, level, traceId, limit = 100 } = req.query;
  let logs = [...engine.recentLogs];
  if (service) logs = logs.filter((l) => l.service === service);
  if (level) logs = logs.filter((l) => l.level === level);
  if (traceId) logs = logs.filter((l) => l.traceId === traceId);
  res.json({ logs: logs.slice(0, Number(limit)) });
});

app.get('/api/chaos/config', (req, res) => res.json(engine.getConfig()));
app.post('/api/chaos/config', (req, res) => res.json(engine.updateConfig(req.body || {})));

app.post('/api/chaos/webhook', (req, res) => {
  const { url } = req.body || {};
  res.json(engine.updateConfig({ webhookUrl: url }));
});

app.post('/api/chaos/inject', (req, res) => {
  const { faultCode } = req.body || {};
  const incident = engine.triggerIncident(faultCode || 'PAYMENT_GATEWAY_502', { source: 'external-injection', orderValue: 480 });
  res.status(201).json({ ok: true, incident });
});

app.post('/api/chaos/reset', (req, res) => {
  engine.resetStats();
  res.json({ ok: true, config: engine.getConfig() });
});

app.post('/api/ops/remediate', (req, res) => {
  const result = engine.remediateIncident(req.body || {});
  if (!result.ok) return res.status(404).json(result);
  res.json(result);
});

app.post('/api/ops/policy-check', (req, res) => {
  const { command, actor } = req.body || {};
  const result = engine.checkPolicyCommand(command, actor);
  if (result.blocked) return res.status(403).json(result);
  res.json(result);
});

app.get('/api/audit/chain', (req, res) => {
  res.json({ verification: engine.verifyAuditChain(), entries: [...engine.auditChain].reverse() });
});

app.get('/api/audit/verify', (req, res) => res.json(engine.verifyAuditChain()));

// Serve built frontend
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'API route not found' });
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Zomato Food Delivery App running on http://localhost:${PORT}`);
  console.log(`AetherOps headless telemetry stream: http://localhost:${PORT}/api/telemetry/stream`);
});
