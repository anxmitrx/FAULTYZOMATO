# Zomato Clone — Headless Telemetry Backend for AetherOps

A clean, fully functional Zomato-inspired food delivery web app with **zero AetherOps UI inside the website**. All errors occur naturally as 1-in-4 execution failures and are emitted headlessly over **SSE, REST, and optional Webhooks** to your external AetherOps AI model.

## Website Features
- **Discovery & Menus**: 12 curated restaurants with local food photography, 6 cities with dynamic ETAs, cuisine category strip, live search, Veg/Gold/Rating/Fast filters, favorites, and customizable menus.
- **User Profiles (`/profile`)**: Switchable accounts (`Aarav Sharma` & `Priya Menon`), editable name/email/phone/dietary preferences, Zomato Credits & Loyalty Points, Saved Addresses manager, Saved Payment Methods manager, Favorites list, and Notification settings.
- **Zomato Gold Delivery Pass**: Monthly (₹99), Quarterly (₹249), and Annual (₹699) plans waiving delivery/surge fees + extra 15%–30% off at Gold partners.
- **Full Checkout Page**: Two-column dedicated checkout with address selector, delivery instructions, cutlery opt-in, rider tip, coupons (`ZOMATO50`, `FIRST100`, `GOLD30`, `FREEDEL`, `WELCOME20`), UPI/Cards/NetBanking/Wallets/COD, itemized bill, processing steps, and realistic failure recovery cards.
- **Live Delivery Status, Map & Rider Tracking**: Interactive styled city map with animated rider marker rotating smoothly along the route, zoom/recenter controls, live speed/distance/ETA polling, 6-stage timeline, masked Call toast, interactive Rider Chat with replies, and Order History with Reorder.

## Run Locally
```powershell
npm install
npm run build
npm start      # Serves Zomato UI + headless API on http://localhost:3001
```
Hot-reload dev mode: `npm run dev` (UI on `5173`, API on `3001`).

## Headless 1-in-4 Error & Telemetry Integration (for Your External AetherOps Model)
By default (`cycle-1-in-4`), **1 out of every 4 orders** and **1 out of every 4 backend action executions** (profile saves, address adds, payment method adds, Gold Pass subscriptions) fails with a realistic error across 10 microservices (`auth-service`, `menu-service`, `cart-pricing-service`, `pass-entitlement-service`, `payment-gateway`, `upi-switch`, `order-db-primary`, `kitchen-pos-service`, `dispatch-service`, `notification-service`).

### Push Webhook (Optional)
Forward every incident, remediation, and policy block event automatically via HTTP POST:
```powershell
$env:AETHEROPS_WEBHOOK_URL="http://localhost:8000/webhook"
npm start
```
Or configure at runtime:
```bash
curl -X POST http://localhost:3001/api/chaos/webhook \
  -H "Content-Type: application/json" \
  -d '{"url":"http://localhost:8000/webhook"}'
```

### Pull / Streaming Endpoints
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/telemetry/stream` | Real-time SSE stream (1s topology ticks, incidents, orders, policy blocks) |
| `GET` | `/api/telemetry/topology` | Current 11-node service graph, RPS, latency, error rates & Patient Zero |
| `GET` | `/api/telemetry/history` | Last 120s snapshot ring buffer for Time-Travel playback |
| `GET` | `/api/telemetry/logs` | Structured filterable logs (`?service=&level=&traceId=`) |
| `GET`/`POST` | `/api/chaos/config` | Configure `mode` (`cycle-1-in-4`, `random-25`, `manual`, `off`), `forcedFaultCode`, `webhookUrl` |
| `POST` | `/api/chaos/inject` | Force an immediate fault (`{ "faultCode": "PAYMENT_GATEWAY_502" }`) |
| `POST` | `/api/ops/remediate` | Mark an incident resolved (`{ "incidentId", "controlValue", "actionType" }`) |
| `POST` | `/api/ops/policy-check` | Server-side Policy Lock Shield evaluator (`{ "command": "..." }`) |
| `GET` | `/api/audit/chain` | Tamper-evident SHA-256 hash-chained audit log + verification |
| `GET` | `/api/audit/verify` | Verify SHA-256 audit chain integrity |
