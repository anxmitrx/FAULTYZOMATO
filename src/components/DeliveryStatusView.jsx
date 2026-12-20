import React, { useEffect, useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Bike,
  ChefHat,
  PackageCheck,
  Phone,
  MessageCircle,
  ArrowLeft,
  Navigation,
  ZoomIn,
  ZoomOut,
  Crosshair,
  ShieldCheck,
  Send,
  Home,
  Store,
  RotateCcw,
  MapPin,
  X,
  Star,
  Printer,
  Ban,
} from 'lucide-react';
import { api } from '../api.js';

const TRACKING_STEPS = [
  { label: 'Order Placed', icon: CheckCircle2 },
  { label: 'Accepted', icon: PackageCheck },
  { label: 'Preparing', icon: ChefHat },
  { label: 'On the Way', icon: Bike },
  { label: 'Arriving', icon: Navigation },
  { label: 'Delivered', icon: Home },
];

// Cubic bezier route helper (Restaurant -> Customer)
const ROUTE = {
  p0: { x: 135, y: 295 },
  p1: { x: 290, y: 295 },
  p2: { x: 430, y: 120 },
  p3: { x: 665, y: 115 },
};

function bezierPoint(t) {
  const { p0, p1, p2, p3 } = ROUTE;
  const u = 1 - t;
  const x = u ** 3 * p0.x + 3 * u ** 2 * t * p1.x + 3 * u * t ** 2 * p2.x + t ** 3 * p3.x;
  const y = u ** 3 * p0.y + 3 * u ** 2 * t * p1.y + 3 * u * t ** 2 * p2.y + t ** 3 * p3.y;
  const dx =
    3 * u ** 2 * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t ** 2 * (p3.x - p2.x);
  const dy =
    3 * u ** 2 * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t ** 2 * (p3.y - p2.y);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angle };
}

function LiveDeliveryMap({ order, tracking }) {
  const [zoom, setZoom] = useState(1);
  const travelT = tracking?.riderTravelProgress ?? 0;
  const riderPos = useMemo(() => bezierPoint(travelT), [travelT]);

  // Build completed polyline path up to rider position
  const completedPath = useMemo(() => {
    const steps = 40;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const pt = bezierPoint((travelT * i) / steps);
      pts.push(`${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [travelT]);

  const fullPath = `M ${ROUTE.p0.x} ${ROUTE.p0.y} C ${ROUTE.p1.x} ${ROUTE.p1.y}, ${ROUTE.p2.x} ${ROUTE.p2.y}, ${ROUTE.p3.x} ${ROUTE.p3.y}`;

  return (
    <div className="relative rounded-3xl overflow-hidden border border-[#E2E2E2] bg-[#F2EFE9] shadow-inner">
      {/* Floating Top Status Pill */}
      <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2">
        <div className="bg-white/95 backdrop-blur-sm border border-black/5 shadow-md rounded-2xl px-3.5 py-2 flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#696969]">Live GPS Tracking</div>
            <div className="text-xs font-extrabold text-[#1C1C1C]">
              {tracking?.stageIndex === 5
                ? 'Delivered!'
                : `ETA ${tracking?.etaMinutes ?? order.etaMinutes ?? 20} mins • ${tracking?.distanceRemainingKm ?? 2.4} km`}
            </div>
          </div>
        </div>

        {tracking?.speedKmh > 0 && (
          <div className="bg-slate-900/90 text-white shadow-md rounded-2xl px-3 py-2 text-xs font-bold flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5 text-emerald-400" />
            {tracking.speedKmh} km/h
          </div>
        )}
      </div>

      {/* Zoom Controls */}
      <div className="absolute right-4 top-4 z-10 flex flex-col gap-1.5">
        <button
          onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
          className="w-9 h-9 rounded-xl bg-white/95 hover:bg-white border border-black/10 shadow flex items-center justify-center text-[#1C1C1C] cursor-pointer"
          title="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
          className="w-9 h-9 rounded-xl bg-white/95 hover:bg-white border border-black/10 shadow flex items-center justify-center text-[#1C1C1C] cursor-pointer"
          title="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={() => setZoom(1)}
          className="w-9 h-9 rounded-xl bg-white/95 hover:bg-white border border-black/10 shadow flex items-center justify-center text-[#E23744] cursor-pointer"
          title="Recenter map"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* Map Canvas */}
      <div className="w-full h-[320px] sm:h-[380px] overflow-hidden flex items-center justify-center">
        <svg
          viewBox="0 0 800 400"
          className="w-full h-full transition-transform duration-300"
          style={{ transform: `scale(${zoom})` }}
        >
          {/* Base city land */}
          <rect width="800" height="400" fill="#F2EFE9" />

          {/* Parks */}
          <path d="M 40 30 Q 120 20 155 90 Q 125 145 55 125 Z" fill="#D4E8CE" />
          <path d="M 490 250 Q 590 230 650 305 Q 600 370 490 345 Z" fill="#D4E8CE" />
          <rect x="260" y="160" width="95" height="65" rx="18" fill="#D8EBD3" />

          {/* Water / Lake */}
          <path d="M 650 210 Q 730 190 785 260 Q 765 340 695 320 Q 655 290 650 210 Z" fill="#C7E0F4" />

          {/* Minor city blocks */}
          <g fill="#E7E3DB">
            <rect x="180" y="40" width="75" height="45" rx="6" />
            <rect x="275" y="40" width="90" height="45" rx="6" />
            <rect x="410" y="30" width="85" height="45" rx="6" />
            <rect x="520" y="25" width="95" height="40" rx="6" />
            <rect x="65" y="165" width="85" height="55" rx="6" />
            <rect x="175" y="165" width="60" height="55" rx="6" />
            <rect x="180" y="325" width="110" height="45" rx="6" />
            <rect x="330" y="275" width="115" height="55" rx="6" />
          </g>

          {/* Secondary streets */}
          <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round">
            <line x1="0" y1="95" x2="800" y2="95" />
            <line x1="0" y1="240" x2="800" y2="240" />
            <line x1="170" y1="0" x2="170" y2="400" />
            <line x1="390" y1="0" x2="390" y2="400" />
            <line x1="590" y1="0" x2="590" y2="400" />
          </g>

          {/* Major Arterial Roads */}
          <g stroke="#F9D99A" strokeWidth="10" strokeLinecap="round" opacity="0.8">
            <line x1="0" y1="300" x2="800" y2="290" />
            <line x1="295" y1="0" x2="465" y2="400" />
          </g>
          <g stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round">
            <line x1="0" y1="300" x2="800" y2="290" />
            <line x1="295" y1="0" x2="465" y2="400" />
          </g>

          {/* Road & Neighborhood Labels */}
          <g fill="#7A766E" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
            <text x="58" y="88">CMH Road</text>
            <text x="415" y="232">100 Feet Road</text>
            <text x="520" y="295" fill="#5D7D57">Domlur Park</text>
            <text x="688" y="275" fill="#4A7EA8">Ulsoor Lake</text>
            <text x="195" y="317">Old Airport Rd</text>
          </g>

          {/* Full Route (dashed remaining) */}
          <path d={fullPath} fill="none" stroke="#94A3B8" strokeWidth="5.5" strokeDasharray="8 8" strokeLinecap="round" />

          {/* Completed Route (solid vibrant Zomato red) */}
          <path d={completedPath} fill="none" stroke="#E23744" strokeWidth="6" strokeLinecap="round" />

          {/* Restaurant Pickup Pin */}
          <g transform={`translate(${ROUTE.p0.x}, ${ROUTE.p0.y})`}>
            <circle r="22" fill="#E23744" opacity="0.16" />
            <circle r="15" fill="#E23744" stroke="#FFFFFF" strokeWidth="3" />
            <g transform="translate(-7,-7) scale(0.58)" stroke="#FFFFFF" strokeWidth="2.5" fill="none">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            </g>
            <g transform="translate(0, 30)">
              <rect x="-56" y="-9" width="112" height="19" rx="9" fill="#1C1C1C" opacity="0.9" />
              <text x="0" y="3.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                {(order.restaurant?.name || 'Restaurant').slice(0, 17)}
              </text>
            </g>
          </g>

          {/* Customer Home Pin */}
          <g transform={`translate(${ROUTE.p3.x}, ${ROUTE.p3.y})`}>
            <circle r="24" fill="#10B981" opacity="0.18">
              <animate attributeName="r" values="16;28;16" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.3;0.05;0.3" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle r="15" fill="#10B981" stroke="#FFFFFF" strokeWidth="3" />
            <circle r="4.5" fill="#FFFFFF" />
            <g transform="translate(0, -28)">
              <rect x="-38" y="-9" width="76" height="19" rx="9" fill="#065F46" />
              <text x="0" y="3.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                {order.address?.label || 'Home'}
              </text>
            </g>
          </g>

          {/* Animated Live Rider Marker */}
          <g transform={`translate(${riderPos.x}, ${riderPos.y})`}>
            <circle r="20" fill="#1C1C1C" opacity="0.16" />
            <g transform={`rotate(${riderPos.angle})`}>
              <polygon points="18,0 -6,-8 -2,0 -6,8" fill="#1C1C1C" opacity="0.85" />
            </g>
            <circle r="15" fill="#FFFFFF" stroke="#E23744" strokeWidth="3.5" />
            <circle r="7" fill="#E23744" />
            {/* Floating Rider Pill */}
            <g transform="translate(0, -28)">
              <rect x="-46" y="-10" width="92" height="20" rx="10" fill="#1C1C1C" />
              <text x="0" y="3.5" textAnchor="middle" fill="#FDE047" fontSize="9.5" fontWeight="800">
                {(tracking?.rider?.name || 'Rider').split(' ')[0]} • {tracking?.etaMinutes ?? order.etaMinutes}m
              </text>
            </g>
          </g>
        </svg>
      </div>

      {/* Bottom Live Status Bar */}
      <div className="bg-white/95 border-t border-[#E8E8E8] px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#1C1C1C]">
          <MapPin className="w-4 h-4 text-[#E23744]" />
          <span>{tracking?.statusText || 'Rider assigned and on the way'}</span>
        </div>
        <span className="text-[#696969] font-medium">{tracking?.riderHeading || 'Active Delivery'}</span>
      </div>
    </div>
  );
}

export default function DeliveryStatusView({ orders, onBack, onReorder, onOrderUpdated }) {
  const confirmedOrders = orders.filter((o) => o.status === 'CONFIRMED');
  const [selectedOrderId, setSelectedOrderId] = useState(confirmedOrders[0]?.orderId || orders[0]?.orderId || null);
  const [tracking, setTracking] = useState(null);
  const [smoothT, setSmoothT] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [showCallToast, setShowCallToast] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Changed my mind');
  const [cancelling, setCancelling] = useState(false);
  const [actionNotice, setActionNotice] = useState(null);

  // Rating modal state
  const [foodRating, setFoodRating] = useState(5);
  const [riderRating, setRiderRating] = useState(5);
  const [rateTags, setRateTags] = useState([]);
  const [rateNote, setRateNote] = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);

  const selectedOrder =
    orders.find((o) => o.orderId === selectedOrderId) || confirmedOrders[0] || orders[0] || null;

  useEffect(() => {
    if (!selectedOrder && orders.length > 0) {
      setSelectedOrderId(orders[0].orderId);
    }
  }, [orders, selectedOrder]);

  // Poll live GPS tracking every 2 seconds for selected confirmed order (stop immediately on 404)
  useEffect(() => {
    if (!selectedOrder || selectedOrder.status !== 'CONFIRMED') {
      setTracking(null);
      return;
    }
    let stopped = false;
    let id = null;
    const fetchTrack = async () => {
      const res = await api.getTracking(selectedOrder.orderId);
      if (stopped) return;
      if (res.status === 404) {
        stopped = true;
        if (id) clearInterval(id);
        setActionNotice({
          type: 'error',
          text: `Order ${selectedOrder.orderId} is no longer on the server (server was restarted). Please place a fresh order.`,
        });
        return;
      }
      if (res.ok && res.data.tracking) {
        setTracking(res.data.tracking);
        setMessages(res.data.tracking.messages || []);
      }
    };
    fetchTrack();
    id = setInterval(fetchTrack, 2000);
    return () => {
      stopped = true;
      if (id) clearInterval(id);
    };
  }, [selectedOrder?.orderId, selectedOrder?.status]);

  // Smooth 60fps visual interpolation along delivery route
  useEffect(() => {
    const target = tracking?.riderTravelProgress ?? 0;
    let raf;
    const step = () => {
      setSmoothT((prev) => {
        const diff = target - prev;
        if (Math.abs(diff) < 0.001) return target;
        return prev + diff * 0.08;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [tracking?.riderTravelProgress]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? chatInput).trim();
    if (!text || !selectedOrder) return;
    setChatInput('');
    const res = await api.sendRiderMessage(selectedOrder.orderId, text);
    if (res.ok) setMessages(res.data.messages || []);
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder) return;
    setCancelling(true);
    const res = await api.cancelOrder(selectedOrder.orderId, cancelReason);
    setCancelling(false);
    setShowCancelModal(false);
    if (!res.ok) {
      setActionNotice({ type: 'error', text: res.data?.error || 'Could not cancel order.' });
    } else {
      setActionNotice({ type: 'success', text: 'Order cancelled! Full refund has been initiated.' });
      onOrderUpdated?.(res.data.order);
    }
    setTimeout(() => setActionNotice(null), 5000);
  };

  const handleRateOrder = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setRatingSubmitting(true);
    const res = await api.rateOrder(selectedOrder.orderId, {
      foodRating,
      riderRating,
      tags: rateTags,
      note: rateNote,
    });
    setRatingSubmitting(false);
    if (res.ok) {
      onOrderUpdated?.({ ...selectedOrder, userRating: res.data.rating });
      setActionNotice({ type: 'success', text: 'Thanks for rating! You earned +25 reward points.' });
      setTimeout(() => setActionNotice(null), 4000);
    }
  };

  const printReceipt = () => {
    if (!selectedOrder) return;
    const w = window.open('', '_blank', 'width=460,height=640');
    if (!w) return;
    const rows = (selectedOrder.items || [])
      .map(
        (i) =>
          `<tr><td style="padding:6px 0">${i.qty}× ${i.name}${i.customizationText ? `<br><small style="color:#666">${i.customizationText}</small>` : ''}</td><td style="text-align:right">₹${i.price * i.qty}</td></tr>`
      )
      .join('');
    w.document.write(`
      <html><head><title>Zomato Receipt - ${selectedOrder.orderId}</title></head>
      <body style="font-family:Inter,Arial,sans-serif;padding:24px;color:#1C1C1C">
        <h1 style="color:#E23744;font-style:italic;margin:0">zomato</h1>
        <p style="color:#666;margin:4px 0 18px">Tax Invoice / Order Receipt • ${selectedOrder.orderId}</p>
        <h3 style="margin:0 0 4px">${selectedOrder.restaurant?.name || ''}</h3>
        <p style="font-size:12px;color:#555;margin:0 0 16px">${new Date(selectedOrder.createdAt).toLocaleString('en-IN')}</p>
        <table style="width:100%;border-top:1px solid #eee;border-bottom:1px solid #eee;padding:8px 0;font-size:13px">${rows}</table>
        <div style="font-size:13px;margin-top:14px">
          <div style="display:flex;justify-content:space-between"><span>Delivery &amp; Surge</span><span>₹${(selectedOrder.quote?.deliveryFee || 0) + (selectedOrder.quote?.surgeFee || 0)}</span></div>
          <div style="display:flex;justify-content:space-between"><span>GST &amp; Platform Fee</span><span>₹${(selectedOrder.quote?.gst || 0) + (selectedOrder.quote?.platformFee || 0)}</span></div>
          <div style="display:flex;justify-content:space-between;font-weight:800;font-size:16px;margin-top:10px;border-top:1px solid #ddd;padding-top:8px"><span>Total Paid</span><span>₹${selectedOrder.quote?.grandTotal || 0}</span></div>
        </div>
        <p style="font-size:11px;color:#888;margin-top:20px">Payment: ${selectedOrder.paymentDetailLabel || selectedOrder.paymentMethod}${selectedOrder.razorpayPaymentId ? `<br>Razorpay Payment ID: ${selectedOrder.razorpayPaymentId}` : ''}${selectedOrder.razorpayOrderId ? `<br>Razorpay Order ID: ${selectedOrder.razorpayOrderId}` : ''}</p>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  const smoothTracking = tracking ? { ...tracking, riderTravelProgress: smoothT } : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-slide-up">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#696969] hover:text-[#1C1C1C] mb-3 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Restaurants
      </button>

      <h1 className="font-display text-3xl font-extrabold text-[#1C1C1C] mb-6">Your Orders &amp; Live Delivery Status</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20 bg-[#F8F8F8] rounded-3xl border border-dashed border-[#D4D4D8]">
          <Clock className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
          <div className="font-display text-xl font-bold text-[#1C1C1C]">No orders yet</div>
          <p className="text-sm text-[#696969] mt-1">Place your first order to watch live delivery tracking on the map.</p>
          <button
            onClick={onBack}
            className="mt-6 px-6 py-2.5 rounded-xl bg-[#E23744] text-white text-sm font-bold cursor-pointer"
          >
            Browse Restaurants
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Active Order Live Map & Rider Status */}
          <div className="lg:col-span-8 space-y-5">
            {actionNotice && (
              <div
                className={`rounded-2xl px-4 py-3 text-xs font-bold border ${
                  actionNotice.type === 'error'
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                {actionNotice.text}
              </div>
            )}

            {selectedOrder?.status === 'CONFIRMED' ? (
              <>
                <LiveDeliveryMap order={selectedOrder} tracking={smoothTracking} />

                {/* Quick Actions Strip: Receipt + Cancel Order (always available while active) */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-[#E8E8E8] rounded-2xl px-4 py-3">
                  <div className="text-xs text-[#696969]">
                    <span className="font-bold text-[#1C1C1C]">{selectedOrder.items?.length} item(s)</span> • Paid ₹{selectedOrder.quote?.grandTotal || 0}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={printReceipt}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-[#1C1C1C] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Receipt
                    </button>
                    <button
                      onClick={() => setShowCancelModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 border border-red-200 cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" /> Cancel Order
                    </button>
                  </div>
                </div>

                {/* Cancel Confirmation Box */}
                {showCancelModal && (
                  <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-3">
                    <div className="text-xs text-red-900">
                      <div className="font-bold text-sm">Cancel this order?</div>
                      <div className="mt-0.5">
                        {selectedOrder.paymentMethod === 'cod'
                          ? 'No payment will be charged.'
                          : 'A full refund will be initiated to your original payment method.'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['Changed my mind', 'Ordered by mistake', 'Taking too long', 'Wrong address'].map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setCancelReason(reason)}
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border cursor-pointer ${
                            cancelReason === reason
                              ? 'bg-red-600 text-white border-red-600'
                              : 'bg-white text-red-900 border-red-200 hover:bg-red-100'
                          }`}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => setShowCancelModal(false)} className="px-3.5 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-bold cursor-pointer">
                        Keep Order
                      </button>
                      <button
                        onClick={handleCancelOrder}
                        disabled={cancelling}
                        className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {cancelling ? 'Cancelling...' : 'Yes, Cancel Order'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Rate Delivery Card (shows once arrived/delivered or after trip) */}
                {tracking?.stageIndex === 5 && !selectedOrder.userRating && (
                  <form onSubmit={handleRateOrder} className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 space-y-4">
                    <div>
                      <h3 className="font-display font-bold text-lg text-[#1C1C1C]">How was your order?</h3>
                      <p className="text-xs text-amber-900">Rate food &amp; delivery partner to earn +25 reward points</p>
                    </div>
                    <div className="flex flex-wrap gap-6">
                      <div>
                        <div className="text-xs font-bold text-[#52525B] mb-1">Food Quality</div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button type="button" key={n} onClick={() => setFoodRating(n)} className="cursor-pointer">
                              <Star className={`w-6 h-6 ${n <= foodRating ? 'fill-amber-400 text-amber-500' : 'text-neutral-300'}`} />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#52525B] mb-1">Rider ({selectedOrder.rider?.name})</div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button type="button" key={n} onClick={() => setRiderRating(n)} className="cursor-pointer">
                              <Star className={`w-6 h-6 ${n <= riderRating ? 'fill-emerald-500 text-emerald-600' : 'text-neutral-300'}`} />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['Fast Delivery', 'Hot Food', 'Polite Rider', 'Great Packaging'].map((tag) => {
                        const on = rateTags.includes(tag);
                        return (
                          <button
                            type="button"
                            key={tag}
                            onClick={() => setRateTags((p) => (on ? p.filter((t) => t !== tag) : [...p, tag]))}
                            className={`text-xs font-semibold px-3 py-1 rounded-full border cursor-pointer ${
                              on ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]' : 'bg-white border-amber-300 text-amber-900'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      value={rateNote}
                      onChange={(e) => setRateNote(e.target.value)}
                      placeholder="Optional compliment or feedback..."
                      className="w-full px-3.5 py-2 bg-white border border-amber-200 rounded-xl text-xs outline-none"
                    />
                    <button
                      type="submit"
                      disabled={ratingSubmitting}
                      className="px-6 py-2.5 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer"
                    >
                      {ratingSubmitting ? 'Submitting...' : 'Submit Rating (+25 pts)'}
                    </button>
                  </form>
                )}

                {selectedOrder.userRating && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 text-xs text-emerald-900 flex items-center justify-between">
                    <span className="font-bold">
                      You rated Food ★ {selectedOrder.userRating.foodRating} &amp; Rider ★ {selectedOrder.userRating.riderRating}
                    </span>
                    <span className="text-[11px] opacity-80">Thank you!</span>
                  </div>
                )}

                {/* Live Timeline Stepper */}
                <div className="bg-white border border-[#E8E8E8] rounded-3xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                        {tracking?.stageLabel || 'Order Placed'}
                      </div>
                      <h2 className="font-display text-xl font-extrabold text-[#1C1C1C] mt-0.5">
                        {selectedOrder.restaurant?.name}
                      </h2>
                    </div>
                    <div className="text-right font-mono text-xs text-[#696969]">
                      <div>{selectedOrder.orderId}</div>
                      <div>{selectedOrder.paymentDetailLabel || selectedOrder.paymentMethod?.toUpperCase()}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                    {TRACKING_STEPS.map((st, idx) => {
                      const Icon = st.icon;
                      const done = idx <= (tracking?.stageIndex ?? 0);
                      return (
                        <div key={st.label} className="flex flex-col items-center text-center">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                              done
                                ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                                : 'bg-white border-neutral-200 text-neutral-400'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className={`text-[11px] font-semibold mt-1.5 ${done ? 'text-emerald-800' : 'text-neutral-400'}`}>
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rider Status Card */}
                {selectedOrder.rider && (
                  <div className="bg-white border border-[#E8E8E8] rounded-3xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#E23744] to-rose-700 text-white font-display font-extrabold text-xl flex items-center justify-center">
                            {selectedOrder.rider.name[0]}
                          </div>
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-lg text-[#1C1C1C]">{selectedOrder.rider.name}</span>
                            <span className="text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                              ★ {selectedOrder.rider.rating}
                            </span>
                          </div>
                          <div className="text-xs text-[#696969] mt-0.5">
                            {selectedOrder.rider.vehicle} • {selectedOrder.rider.trips} deliveries completed
                          </div>
                          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-1">
                            <ShieldCheck className="w-3.5 h-3.5" /> Verified Partner • Temperature Checked
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setShowCallToast(true);
                            setTimeout(() => setShowCallToast(false), 3000);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
                        >
                          <Phone className="w-4 h-4" /> Call
                        </button>
                        <button
                          onClick={() => setChatOpen((v) => !v)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1C1C] hover:bg-neutral-800 text-white text-xs font-bold cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" /> Chat
                        </button>
                      </div>
                    </div>

                    {showCallToast && (
                      <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">
                        Connecting masked call to {selectedOrder.rider.name} ({selectedOrder.rider.phone})...
                      </div>
                    )}

                    {/* Interactive Rider Chat Box */}
                    {chatOpen && (
                      <div className="border border-[#E8E8E8] rounded-2xl bg-[#F8F8F8] overflow-hidden">
                        <div className="bg-white px-4 py-2.5 border-b border-[#E8E8E8] flex items-center justify-between text-xs font-bold">
                          <span>Chat with {selectedOrder.rider.name}</span>
                          <button onClick={() => setChatOpen(false)} className="text-[#696969] hover:text-[#1C1C1C] cursor-pointer">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="p-3 space-y-2 max-h-48 overflow-y-auto">
                          {messages.map((m) => (
                            <div
                              key={m.id}
                              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                            >
                              <div
                                className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs ${
                                  m.sender === 'user'
                                    ? 'bg-[#E23744] text-white rounded-br-sm'
                                    : 'bg-white border border-[#E8E8E8] text-[#1C1C1C] rounded-bl-sm'
                                }`}
                              >
                                {m.text}
                              </div>
                              <span className="text-[9.5px] text-[#8C8C8C] mt-0.5">{m.time}</span>
                            </div>
                          ))}
                        </div>
                        <div className="px-3 pb-2 flex flex-wrap gap-1.5">
                          {['Leave at the gate please', "Don't ring the bell", 'Call when you reach'].map((q) => (
                            <button
                              key={q}
                              onClick={() => sendMessage(q)}
                              className="text-[10.5px] font-semibold bg-white border border-[#DCDCDC] px-2.5 py-1 rounded-full hover:border-[#E23744] cursor-pointer"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                        <div className="p-2 bg-white border-t border-[#E8E8E8] flex gap-2">
                          <input
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                            placeholder="Message your rider..."
                            className="flex-1 px-3 py-2 text-xs bg-[#F8F8F8] rounded-xl outline-none"
                          />
                          <button
                            onClick={() => sendMessage()}
                            className="px-3.5 py-2 rounded-xl bg-[#E23744] text-white cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              selectedOrder && (
                <div className="bg-white border border-red-200 rounded-3xl p-8 text-center space-y-4">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${selectedOrder.status === 'CANCELLED' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-600'}`}>
                    {selectedOrder.status === 'CANCELLED' ? <Ban className="w-9 h-9" /> : <XCircle className="w-9 h-9" />}
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-[#1C1C1C]">
                    {selectedOrder.errorTitle || (selectedOrder.status === 'CANCELLED' ? 'Order Cancelled' : 'Order Stopped')}
                  </h2>
                  <p className="text-sm text-[#52525B] max-w-md mx-auto">{selectedOrder.errorMessage}</p>
                  <div className="inline-block bg-[#F8F8F8] border border-[#E8E8E8] rounded-xl px-4 py-2 text-xs font-mono text-[#52525B]">
                    {selectedOrder.orderId} • {selectedOrder.paymentStatus} • Ref: {selectedOrder.traceId}
                  </div>
                  <div>
                    <button
                      onClick={() => onReorder(selectedOrder)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E23744] text-white text-sm font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> Order Again
                    </button>
                  </div>
                </div>
              )
            )}
          </div>

          {/* Right Column: Order History List */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="text-sm font-bold text-[#1C1C1C] px-1">All Orders ({orders.length})</div>
            <div className="space-y-3 max-h-[700px] overflow-y-auto pr-1">
              {orders.map((ord) => {
                const isSelected = selectedOrder?.orderId === ord.orderId;
                const failed = ord.status === 'FAILED';
                const cancelled = ord.status === 'CANCELLED';
                return (
                  <button
                    key={ord.orderId}
                    onClick={() => setSelectedOrderId(ord.orderId)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      isSelected
                        ? failed
                          ? 'border-red-400 bg-red-50/40'
                          : cancelled
                          ? 'border-amber-400 bg-amber-50/40'
                          : 'border-[#E23744] bg-rose-50/30 shadow-sm'
                        : 'border-[#E8E8E8] bg-white hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img src={ord.restaurant?.image} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#1C1C1C] truncate">{ord.restaurant?.name}</div>
                          <div className="text-[11px] text-[#696969] truncate">
                            {ord.items?.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          failed
                            ? 'bg-red-100 text-red-700'
                            : cancelled
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {failed ? 'FAILED' : cancelled ? 'CANCELLED' : 'LIVE'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#F0F0F0] text-xs">
                      <span className="text-[#8C8C8C] font-mono text-[10.5px]">
                        {new Date(ord.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="font-extrabold text-[#1C1C1C]">₹{ord.quote?.grandTotal || 0}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
