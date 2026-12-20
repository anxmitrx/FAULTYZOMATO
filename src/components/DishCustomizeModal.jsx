import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, Check, ChefHat } from 'lucide-react';

const PORTIONS = [
  { id: 'regular', label: 'Regular (Serves 1)', add: 0 },
  { id: 'large', label: 'Large (Serves 2)', add: 120 },
  { id: 'family', label: 'Family Pack (Serves 4)', add: 260 },
];

const SPICE_LEVELS = [
  { id: 'mild', label: 'Mild', add: 0 },
  { id: 'medium', label: 'Medium', add: 0 },
  { id: 'spicy', label: 'Spicy', add: 0 },
];

const ADDONS = [
  { id: 'extra-dip', label: 'House Chutney / Dip', add: 29 },
  { id: 'extra-cheese', label: 'Extra Cheese / Butter', add: 49 },
  { id: 'coke', label: 'Chilled Thums Up (250ml)', add: 45 },
  { id: 'dessert', label: 'Mini Gulab Jamun (2 pcs)', add: 69 },
];

export default function DishCustomizeModal({ open, item, restaurant, onClose, onAdd }) {
  const [portion, setPortion] = useState(PORTIONS[0]);
  const [spice, setSpice] = useState(SPICE_LEVELS[1]);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (open) {
      setPortion(PORTIONS[0]);
      setSpice(SPICE_LEVELS[1]);
      setSelectedAddons([]);
      setNote('');
      setQty(1);
    }
  }, [open, item?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !item) return null;

  const toggleAddon = (addon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id) ? prev.filter((a) => a.id !== addon.id) : [...prev, addon]
    );
  };

  const unitPrice = item.price + portion.add + selectedAddons.reduce((s, a) => s + a.add, 0);
  const totalPrice = unitPrice * qty;

  const handleConfirm = () => {
    const summaryParts = [portion.label.split(' ')[0], spice.label, ...selectedAddons.map((a) => a.label)];
    if (note.trim()) summaryParts.push(`"${note.trim()}"`);
    const cartKey = `${item.id}|${portion.id}|${spice.id}|${selectedAddons.map((a) => a.id).sort().join(',')}|${note.trim()}`;
    onAdd(restaurant, {
      ...item,
      cartKey,
      price: unitPrice,
      customizationText: summaryParts.join(' • '),
      qty,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-slide-up max-h-[90vh] flex flex-col">
        {/* Top Dish Header */}
        <div className="relative h-40 shrink-0">
          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex items-end p-5 text-white">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={`w-3.5 h-3.5 rounded-[3px] border bg-white/95 flex items-center justify-center ${item.veg ? 'border-emerald-600' : 'border-red-600'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${item.veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                </span>
                <span className="text-xs font-bold text-amber-300">★ {item.rating}</span>
              </div>
              <h2 className="font-display text-xl font-extrabold leading-tight">{item.name}</h2>
              <p className="text-xs text-neutral-200 line-clamp-1 mt-0.5">{item.desc}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#1C1C1C] flex items-center justify-center shadow cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Customization Options */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Portion Size */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-display font-bold text-sm text-[#1C1C1C]">Choose Portion</span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-[#E23744] px-2 py-0.5 rounded-full">Required</span>
            </div>
            <div className="space-y-2">
              {PORTIONS.map((p) => {
                const active = portion.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPortion(p)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border-2 text-xs font-semibold cursor-pointer transition-colors ${
                      active ? 'border-[#E23744] bg-rose-50/40 text-[#1C1C1C]' : 'border-[#ECECEC] hover:border-neutral-300 text-[#52525B]'
                    }`}
                  >
                    <span>{p.label}</span>
                    <span className="font-bold">{p.add === 0 ? 'Included' : `+₹${p.add}`}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spice Level */}
          <div>
            <div className="font-display font-bold text-sm text-[#1C1C1C] mb-2">Spice Preference</div>
            <div className="grid grid-cols-3 gap-2">
              {SPICE_LEVELS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSpice(s)}
                  className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    spice.id === s.id
                      ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]'
                      : 'bg-white border-[#DCDCDC] text-[#52525B] hover:bg-neutral-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Add-ons */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-display font-bold text-sm text-[#1C1C1C]">Make it a Meal (Add-ons)</span>
              <span className="text-[10px] font-semibold text-[#696969]">Optional</span>
            </div>
            <div className="space-y-2">
              {ADDONS.map((addon) => {
                const checked = selectedAddons.some((a) => a.id === addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() => toggleAddon(addon)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      checked ? 'border-emerald-400 bg-emerald-50/50' : 'border-[#ECECEC] hover:bg-neutral-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 font-semibold text-[#1C1C1C]">
                      <span className={`w-4 h-4 rounded flex items-center justify-center border ${checked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-neutral-300'}`}>
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      {addon.label}
                    </span>
                    <span className="font-bold text-[#52525B]">+₹{addon.add}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cooking Note */}
          <div>
            <label className="flex items-center gap-1.5 font-display font-bold text-sm text-[#1C1C1C] mb-1.5">
              <ChefHat className="w-4 h-4 text-[#E23744]" /> Cooking Instructions
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Less oil, no onions, extra crispy..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCDCDC] text-xs outline-none focus:border-[#E23744]"
            />
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="bg-white border-t border-[#E8E8E8] p-4 flex items-center gap-3">
          <div className="flex items-center border-2 border-[#E23744]/30 bg-rose-50/50 rounded-xl overflow-hidden shrink-0">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-3 py-2.5 text-[#E23744] hover:bg-rose-100 cursor-pointer">
              <Minus className="w-4 h-4" />
            </button>
            <span className="px-3 text-sm font-extrabold text-[#1C1C1C]">{qty}</span>
            <button onClick={() => setQty((q) => q + 1)} className="px-3 py-2.5 text-[#E23744] hover:bg-rose-100 cursor-pointer">
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleConfirm}
            className="flex-1 py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-extrabold text-sm shadow-lg shadow-rose-200 cursor-pointer transition-colors"
          >
            Add Item • ₹{totalPrice}
          </button>
        </div>
      </div>
    </div>
  );
}
