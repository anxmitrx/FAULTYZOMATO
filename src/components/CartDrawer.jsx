import React from 'react';
import { X, Plus, Minus, Crown, ChevronRight, Trash2, Sparkles, Check } from 'lucide-react';

export default function CartDrawer({
  open,
  onClose,
  restaurant,
  items,
  onUpdateQty,
  onClearCart,
  quote,
  activePass,
  onOpenGoldPass,
  onGoToCheckout,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />

      <aside className="relative z-10 w-full max-w-md bg-[#F8F8F8] h-full flex flex-col shadow-2xl animate-slide-up">
        <div className="bg-white px-5 py-4 border-b border-[#E8E8E8] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#1C1C1C]">Your Cart</h2>
            {restaurant && <p className="text-xs text-[#696969]">{restaurant.name} • {restaurant.area}</p>}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                onClick={onClearCart}
                className="p-2 rounded-lg text-[#696969] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                title="Clear cart"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-[#696969] hover:text-[#1C1C1C] hover:bg-neutral-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-[#E23744] flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8" />
            </div>
            <div className="font-display font-bold text-lg text-[#1C1C1C]">Your cart is empty</div>
            <p className="text-sm text-[#696969] mt-1">Good food is always cooking! Go ahead and add some yummy items from the menu.</p>
            <button
              onClick={onClose}
              className="mt-6 px-6 py-2.5 rounded-xl bg-[#E23744] text-white text-sm font-bold hover:bg-[#CB202D] cursor-pointer"
            >
              Browse Restaurants
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activePass ? (
                <div className="bg-gradient-to-r from-[#1B1810] to-[#2D2411] text-[#F5D076] rounded-2xl p-3.5 flex items-center justify-between border border-[#D4AF37]/40">
                  <div className="flex items-center gap-2.5">
                    <Crown className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider">Gold Savings Unlocked</div>
                      <div className="text-[11px] text-amber-100/90">
                        Free delivery & zero peak surge applied
                      </div>
                    </div>
                  </div>
                  <Check className="w-5 h-5 text-emerald-400" />
                </div>
              ) : (
                <button
                  onClick={() => {
                    onClose();
                    onOpenGoldPass();
                  }}
                  className="w-full text-left bg-amber-50 hover:bg-amber-100/80 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Crown className="w-5 h-5 text-[#B58900] shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-[#1C1C1C]">Save with Zomato Gold</div>
                      <div className="text-[11px] text-amber-900">Free delivery + extra 15%–30% OFF</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#B58900]" />
                </button>
              )}

              <div className="bg-white rounded-2xl border border-[#E8E8E8] divide-y divide-[#F0F0F0]">
                {items.map((item) => {
                  const key = item.cartKey || item.id;
                  return (
                    <div key={key} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`mt-1 w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 ${
                            item.veg ? 'border-emerald-600' : 'border-red-600'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${item.veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#1C1C1C] truncate">{item.name}</div>
                          {item.customizationText && (
                            <div className="text-[11px] text-[#8C8C8C] line-clamp-2 mt-0.5">{item.customizationText}</div>
                          )}
                          <div className="text-xs text-[#696969] mt-0.5">₹{item.price} each</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center border border-[#E23744]/30 bg-rose-50/50 rounded-lg overflow-hidden">
                          <button onClick={() => onUpdateQty(key, item.qty - 1)} className="p-1.5 text-[#E23744] hover:bg-rose-100 cursor-pointer">
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-extrabold text-[#1C1C1C]">{item.qty}</span>
                          <button onClick={() => onUpdateQty(key, item.qty + 1)} className="p-1.5 text-[#E23744] hover:bg-rose-100 cursor-pointer">
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#1C1C1C] w-12 text-right">₹{item.price * item.qty}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {quote && (
                <div className="bg-white rounded-2xl border border-[#E8E8E8] p-4 space-y-2 text-xs">
                  <div className="flex justify-between text-[#52525B]">
                    <span>Item Total</span>
                    <span>₹{quote.itemTotal}</span>
                  </div>
                  <div className="flex justify-between text-[#52525B]">
                    <span>Estimated Delivery &amp; Taxes</span>
                    <span>₹{quote.deliveryFee + quote.surgeFee + quote.platformFee + quote.gst}</span>
                  </div>
                  <div className="pt-2 border-t border-[#E8E8E8] flex justify-between text-sm font-extrabold text-[#1C1C1C]">
                    <span>Subtotal</span>
                    <span>₹{quote.grandTotal}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white border-t border-[#E8E8E8] p-4">
              <button
                onClick={() => {
                  onClose();
                  onGoToCheckout();
                }}
                className="w-full py-3.5 rounded-2xl bg-[#E23744] hover:bg-[#CB202D] text-white font-extrabold text-sm flex items-center justify-between px-5 shadow-lg shadow-rose-200/70 transition-all cursor-pointer"
              >
                <span>₹{quote?.grandTotal || 0}</span>
                <span className="inline-flex items-center gap-1">
                  Proceed to Checkout <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
