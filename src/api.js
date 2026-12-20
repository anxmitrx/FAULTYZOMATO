async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export const api = {
  getMeta: () => request('/api/meta'),
  getRestaurants: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) qs.set(k, String(v));
    });
    return request(`/api/restaurants${qs.toString() ? `?${qs.toString()}` : ''}`);
  },
  search: (q) => request(`/api/search?q=${encodeURIComponent(q)}`),
  getRestaurant: (id) => request(`/api/restaurants/${id}`),
  postReview: (id, payload) => request(`/api/restaurants/${id}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),

  // Profile & Account
  getProfile: () => request('/api/profile'),
  updateProfile: (payload) => request('/api/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  switchProfile: (profileId) => request('/api/profile/switch', { method: 'POST', body: JSON.stringify({ profileId }) }),
  toggleFavorite: (restaurantId) => request('/api/favorites/toggle', { method: 'POST', body: JSON.stringify({ restaurantId }) }),

  // Saved Payment Methods
  addPaymentMethod: (payload) => request('/api/payments/methods', { method: 'POST', body: JSON.stringify(payload) }),
  deletePaymentMethod: (id) => request(`/api/payments/methods/${id}`, { method: 'DELETE' }),

  // Addresses
  addAddress: (payload) => request('/api/addresses', { method: 'POST', body: JSON.stringify(payload) }),
  deleteAddress: (id) => request(`/api/addresses/${id}`, { method: 'DELETE' }),

  // Cart & Gold Pass
  quoteCart: (payload) => request('/api/cart/quote', { method: 'POST', body: JSON.stringify(payload) }),
  getPass: () => request('/api/pass'),
  subscribePass: (payload) => request('/api/pass/subscribe', { method: 'POST', body: JSON.stringify(payload) }),
  cancelPass: () => request('/api/pass/cancel', { method: 'POST' }),

  // Mock Razorpay Gateway
  createRazorpayOrder: (payload) =>
    request('/api/payments/razorpay/create-order', { method: 'POST', body: JSON.stringify(payload) }),
  verifyRazorpayPayment: (payload) =>
    request('/api/payments/razorpay/verify', { method: 'POST', body: JSON.stringify(payload) }),

  // Orders & Live Rider Tracking
  placeOrder: (payload) => request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: () => request('/api/orders'),
  getOrder: (id) => request(`/api/orders/${id}`),
  getTracking: (id) => request(`/api/orders/${id}/tracking`),
  sendRiderMessage: (id, text) =>
    request(`/api/orders/${id}/rider-message`, { method: 'POST', body: JSON.stringify({ text }) }),
  rateOrder: (id, payload) => request(`/api/orders/${id}/rate`, { method: 'POST', body: JSON.stringify(payload) }),
  cancelOrder: (id, reason) =>
    request(`/api/orders/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),
};
