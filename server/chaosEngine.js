import crypto from 'crypto';

// 11-node realistic microservice topology matching Zomato's food delivery pipeline
export const TOPOLOGY_NODES = [
  { id: 'api-gateway', label: 'API Gateway', layer: 'edge', role: 'Edge LB & Rate Limiter', baseRps: 420, baseLatency: 14, x: 8, y: 50 },
  { id: 'auth-service', label: 'Auth & Profile', layer: 'platform', role: 'Sessions, Profile & OTP', baseRps: 140, baseLatency: 22, x: 24, y: 18 },
  { id: 'menu-service', label: 'Menu Service', layer: 'catalog', role: 'Catalog & Discovery', baseRps: 310, baseLatency: 38, x: 28, y: 46 },
  { id: 'cart-pricing-service', label: 'Cart & Pricing', layer: 'commerce', role: 'Taxes, Surge & Coupons', baseRps: 215, baseLatency: 45, x: 46, y: 58 },
  { id: 'pass-entitlement-service', label: 'Delivery Pass', layer: 'commerce', role: 'Gold Entitlements', baseRps: 118, baseLatency: 32, x: 46, y: 22 },
  { id: 'payment-gateway', label: 'Payment Gateway', layer: 'payments', role: 'Card/Wallet Switch', baseRps: 96, baseLatency: 118, x: 64, y: 34 },
  { id: 'upi-switch', label: 'UPI Switch', layer: 'payments', role: 'NPCI Bank Connector', baseRps: 68, baseLatency: 165, x: 82, y: 18 },
  { id: 'order-db-primary', label: 'Order DB Primary', layer: 'data', role: 'PostgreSQL Writer', baseRps: 175, baseLatency: 29, x: 66, y: 74 },
  { id: 'kitchen-pos-service', label: 'Kitchen POS', layer: 'fulfillment', role: 'Restaurant Terminal', baseRps: 84, baseLatency: 74, x: 84, y: 48 },
  { id: 'dispatch-service', label: 'Rider Dispatch', layer: 'fulfillment', role: 'Fleet & Live GPS', baseRps: 76, baseLatency: 92, x: 84, y: 74 },
  { id: 'notification-service', label: 'Notifications', layer: 'async', role: 'Push / SMS / Tracking', baseRps: 240, baseLatency: 52, x: 94, y: 30 },
];

export const TOPOLOGY_EDGES = [
  { id: 'e1', from: 'api-gateway', to: 'auth-service', label: 'profile' },
  { id: 'e2', from: 'api-gateway', to: 'menu-service', label: 'browse' },
  { id: 'e3', from: 'api-gateway', to: 'cart-pricing-service', label: 'checkout' },
  { id: 'e4', from: 'api-gateway', to: 'pass-entitlement-service', label: 'gold' },
  { id: 'e5', from: 'cart-pricing-service', to: 'menu-service', label: 'price' },
  { id: 'e6', from: 'cart-pricing-service', to: 'pass-entitlement-service', label: 'perks' },
  { id: 'e7', from: 'cart-pricing-service', to: 'payment-gateway', label: 'charge' },
  { id: 'e8', from: 'cart-pricing-service', to: 'order-db-primary', label: 'persist' },
  { id: 'e9', from: 'payment-gateway', to: 'upi-switch', label: 'npci' },
  { id: 'e10', from: 'payment-gateway', to: 'order-db-primary', label: 'ledger' },
  { id: 'e11', from: 'order-db-primary', to: 'kitchen-pos-service', label: 'ticket' },
  { id: 'e12', from: 'order-db-primary', to: 'dispatch-service', label: 'assign' },
  { id: 'e13', from: 'kitchen-pos-service', to: 'dispatch-service', label: 'ready' },
  { id: 'e14', from: 'kitchen-pos-service', to: 'notification-service', label: 'status' },
  { id: 'e15', from: 'dispatch-service', to: 'notification-service', label: 'gps' },
];

// Realistic faults spanning the entire Zomato platform
export const FAULT_CATALOG = {
  AUTH_PROFILE_TIMEOUT: {
    code: 'AUTH_PROFILE_TIMEOUT',
    stage: 'profile',
    stageLabel: 'Account & Profile Verification',
    patientZero: 'auth-service',
    cascadingServices: ['api-gateway'],
    httpStatus: 504,
    severity: 'medium',
    title: 'Profile Service Timeout',
    userMessage: 'We could not save or load your account preferences right now. Please try again in a moment.',
    technicalDetail: 'Identity session store timed out after 3000ms during profile read-after-write sync.',
    revenueImpactPerMin: 9500,
    latencySpikeMs: 2100,
    errorRatePct: 26,
    suggestedControl: {
      id: 'ctrl-auth-cache',
      type: 'slider',
      label: 'Session Edge-Cache Failover',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      currentValue: 10,
      optimalValue: 85,
      actionLabel: 'Enable Session Replica Fallback',
      actionType: 'replica_failover',
    },
    knownPastFix: {
      incidentId: 'INC-2026-0712',
      date: '2026-11-12',
      confidence: 0.91,
      summary: 'Routed 85% profile reads to warm regional replica and trimmed token validation TTL.',
      presetValue: 85,
      mttrSeconds: 17,
    },
  },
  MENU_SYNC_TIMEOUT: {
    code: 'MENU_SYNC_TIMEOUT',
    stage: 'browse',
    stageLabel: 'Restaurant Menu & Price Verification',
    patientZero: 'menu-service',
    cascadingServices: ['cart-pricing-service', 'api-gateway'],
    httpStatus: 504,
    severity: 'high',
    title: 'Menu Cache Stampede Timeout',
    userMessage: 'We could not verify live item prices with the restaurant right now. You have not been charged.',
    technicalDetail: 'Redis menu shard evicted simultaneously during dinner refresh; origin read latency exceeded 4500ms budget.',
    revenueImpactPerMin: 18400,
    latencySpikeMs: 2800,
    errorRatePct: 34,
    suggestedControl: {
      id: 'ctrl-stale-cache',
      type: 'slider',
      label: 'Stale-While-Revalidate Cache Ratio',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      currentValue: 15,
      optimalValue: 85,
      actionLabel: 'Enable Fallback Menu Cache',
      actionType: 'reroute_traffic',
    },
    knownPastFix: {
      incidentId: 'INC-2026-0814',
      date: '2026-11-29',
      confidence: 0.94,
      summary: 'Shifted 85% reads to stale-while-revalidate edge replica and raised Redis TTL jitter to 120s.',
      presetValue: 85,
      mttrSeconds: 22,
    },
  },
  COUPON_ENGINE_503: {
    code: 'COUPON_ENGINE_503',
    stage: 'cart',
    stageLabel: 'Cart Pricing & Promo Validation',
    patientZero: 'cart-pricing-service',
    cascadingServices: ['api-gateway', 'order-db-primary'],
    httpStatus: 503,
    severity: 'high',
    title: 'Pricing & Coupon Engine Unavailable',
    userMessage: 'We ran into a temporary issue calculating your cart offers. Please try placing your order again.',
    technicalDetail: 'Worker pool saturated (256/256) validating promo rules; circuit breaker tripped after 5 consecutive 5xx responses.',
    revenueImpactPerMin: 24900,
    latencySpikeMs: 1950,
    errorRatePct: 41,
    suggestedControl: {
      id: 'ctrl-promo-fallback',
      type: 'slider',
      label: 'Local Rule-Engine Bypass Traffic',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      currentValue: 0,
      optimalValue: 90,
      actionLabel: 'Bypass Promo Engine to v2 Replica',
      actionType: 'circuit_breaker_bypass',
    },
    knownPastFix: {
      incidentId: 'INC-2026-0921',
      date: '2026-12-04',
      confidence: 0.92,
      summary: 'Routed 90% of cart quotes to pre-warmed stateless v2 pricing workers and rolled back regex promo rule.',
      presetValue: 90,
      mttrSeconds: 18,
    },
  },
  PASS_ENTITLEMENT_DESYNC: {
    code: 'PASS_ENTITLEMENT_DESYNC',
    stage: 'pass',
    stageLabel: 'Zomato Gold Benefits Check',
    patientZero: 'pass-entitlement-service',
    cascadingServices: ['cart-pricing-service'],
    httpStatus: 409,
    severity: 'medium',
    title: 'Delivery Pass Entitlement Desync',
    userMessage: 'We could not verify your Zomato Gold membership status right now. Checkout was paused to avoid overcharging.',
    technicalDetail: 'Gold subscription replica lagged 19.4s behind primary billing ledger; checksum mismatch on entitlement token.',
    revenueImpactPerMin: 12600,
    latencySpikeMs: 1180,
    errorRatePct: 28,
    suggestedControl: {
      id: 'ctrl-pass-read-primary',
      type: 'slider',
      label: 'Primary Ledger Verification Split',
      unit: '%',
      min: 0,
      max: 100,
      step: 10,
      currentValue: 10,
      optimalValue: 100,
      actionLabel: 'Pin Gold Checks to Synced Shard',
      actionType: 'replica_failover',
    },
    knownPastFix: {
      incidentId: 'INC-2026-0774',
      date: '2026-11-18',
      confidence: 0.89,
      summary: 'Switched entitlement verification to primary read-after-write shard until replication lag dropped below 500ms.',
      presetValue: 100,
      mttrSeconds: 26,
    },
  },
  PAYMENT_GATEWAY_502: {
    code: 'PAYMENT_GATEWAY_502',
    stage: 'payment',
    stageLabel: 'Payment Gateway Authorization',
    patientZero: 'payment-gateway',
    cascadingServices: ['cart-pricing-service', 'api-gateway'],
    httpStatus: 502,
    severity: 'critical',
    title: 'Payment Gateway Bank Switch Failure',
    userMessage: 'Payment could not be completed because the bank gateway did not respond. No money was deducted from your account.',
    technicalDetail: 'Acquirer switch node-ap-south-1b dropped TLS handshakes (502 upstream reset); idempotency key preserved safely.',
    revenueImpactPerMin: 58200,
    latencySpikeMs: 4200,
    errorRatePct: 62,
    suggestedControl: {
      id: 'ctrl-pg-reroute',
      type: 'slider',
      label: 'Traffic Shifted to Backup Acquirer (PG-B)',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      currentValue: 10,
      optimalValue: 95,
      actionLabel: 'Reroute Payments to PG-B',
      actionType: 'reroute_traffic',
    },
    knownPastFix: {
      incidentId: 'INC-2026-1002',
      date: '2026-12-11',
      confidence: 0.97,
      summary: 'Shifted 95% card/wallet traffic to secondary acquirer PG-B; auth success rebounded from 38% to 99.2% in 14s.',
      presetValue: 95,
      mttrSeconds: 14,
    },
  },
  UPI_COLLECT_TIMEOUT: {
    code: 'UPI_COLLECT_TIMEOUT',
    stage: 'payment',
    stageLabel: 'UPI Payment Approval',
    patientZero: 'upi-switch',
    cascadingServices: ['payment-gateway', 'cart-pricing-service'],
    httpStatus: 504,
    severity: 'critical',
    title: 'UPI Bank Handle Timeout',
    userMessage: 'Your bank UPI server timed out waiting for approval. If any amount was held, it will be refunded within 2–5 minutes.',
    technicalDetail: 'NPCI connector socket timed out after 30,000ms; pending queue depth spiked to 1,840.',
    revenueImpactPerMin: 46500,
    latencySpikeMs: 5100,
    errorRatePct: 58,
    suggestedControl: {
      id: 'ctrl-upi-reroute',
      type: 'slider',
      label: 'Failover UPI Traffic to Secondary PSP',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      currentValue: 0,
      optimalValue: 90,
      actionLabel: 'Switch PSP Connector',
      actionType: 'reroute_traffic',
    },
    knownPastFix: {
      incidentId: 'INC-2026-0988',
      date: '2026-12-09',
      confidence: 0.95,
      summary: 'Drained stalled PSP-1 pool and rerouted 90% UPI intents to PSP-2 backup connector.',
      presetValue: 90,
      mttrSeconds: 19,
    },
  },
  DB_DEADLOCK_RETRY_EXHAUSTED: {
    code: 'DB_DEADLOCK_RETRY_EXHAUSTED',
    stage: 'db',
    stageLabel: 'Order Confirmation',
    patientZero: 'order-db-primary',
    cascadingServices: ['cart-pricing-service', 'payment-gateway', 'kitchen-pos-service', 'dispatch-service'],
    httpStatus: 500,
    severity: 'critical',
    title: 'Order System Temporarily Unavailable',
    userMessage: 'We could not confirm your order due to high server load. Any payment hold will be automatically reversed.',
    technicalDetail: 'PostgreSQL ERROR 40P01 deadlock detected on orders_idempotency_idx; PgBouncer active clients reached 500/500.',
    revenueImpactPerMin: 71000,
    latencySpikeMs: 3600,
    errorRatePct: 74,
    suggestedControl: {
      id: 'ctrl-db-pool',
      type: 'slider',
      label: 'PgBouncer Queue Drain & Read-Offload',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      currentValue: 5,
      optimalValue: 80,
      actionLabel: 'Rollback Migration & Scale Pool',
      actionType: 'rollback_release',
    },
    knownPastFix: {
      incidentId: 'INC-2026-1011',
      date: '2026-12-15',
      confidence: 0.96,
      summary: 'Rolled back batch index update, offloaded 80% SELECT queries to read replica, and raised lock timeout guard.',
      presetValue: 80,
      mttrSeconds: 31,
    },
  },
  KITCHEN_POS_OFFLINE: {
    code: 'KITCHEN_POS_OFFLINE',
    stage: 'kitchen',
    stageLabel: 'Restaurant Confirmation',
    patientZero: 'kitchen-pos-service',
    cascadingServices: ['dispatch-service', 'notification-service'],
    httpStatus: 503,
    severity: 'high',
    title: 'Restaurant Did Not Respond',
    userMessage: 'The restaurant kitchen terminal is temporarily offline and could not accept your order. Full refund initiated.',
    technicalDetail: 'Heartbeat lost from merchant POS bridge (>45s) on zone south-blr-4; ACK webhook returned 503 Service Unavailable.',
    revenueImpactPerMin: 16200,
    latencySpikeMs: 2400,
    errorRatePct: 37,
    suggestedControl: {
      id: 'ctrl-pos-sms',
      type: 'slider',
      label: 'Fallback Voice/App POS Relay Ratio',
      unit: '%',
      min: 0,
      max: 100,
      step: 10,
      currentValue: 0,
      optimalValue: 100,
      actionLabel: 'Enable Merchant Mobile Relay',
      actionType: 'circuit_breaker_bypass',
    },
    knownPastFix: {
      incidentId: 'INC-2026-0891',
      date: '2026-12-02',
      confidence: 0.91,
      summary: 'Switched unreachable tablet webhooks to merchant mobile app push + automated IVR confirmation.',
      presetValue: 100,
      mttrSeconds: 27,
    },
  },
  RIDER_DISPATCH_NO_CAPACITY: {
    code: 'RIDER_DISPATCH_NO_CAPACITY',
    stage: 'dispatch',
    stageLabel: 'Delivery Partner Assignment',
    patientZero: 'dispatch-service',
    cascadingServices: ['notification-service'],
    httpStatus: 429,
    severity: 'medium',
    title: 'No Delivery Partners Available',
    userMessage: 'All nearby delivery partners are currently busy fulfilling orders. Your order was cancelled with an instant refund.',
    technicalDetail: 'Geo-hex solver found 0 idle couriers inside 3.5 km radius; queue surge multiplier exceeded cap (2.8x).',
    revenueImpactPerMin: 21500,
    latencySpikeMs: 1620,
    errorRatePct: 32,
    suggestedControl: {
      id: 'ctrl-dispatch-radius',
      type: 'slider',
      label: 'Expand Dispatch Search Radius',
      unit: 'km',
      min: 2,
      max: 10,
      step: 0.5,
      currentValue: 3.5,
      optimalValue: 6.5,
      actionLabel: 'Expand Geo-Hex Pool Radius',
      actionType: 'scale_capacity',
    },
    knownPastFix: {
      incidentId: 'INC-2026-0953',
      date: '2026-12-07',
      confidence: 0.90,
      summary: 'Widened dispatch hex radius to 6.5 km and unlocked cross-zone idle fleet pooling.',
      presetValue: 6.5,
      mttrSeconds: 16,
    },
  },
  TRACKING_STREAM_DROP: {
    code: 'TRACKING_STREAM_DROP',
    stage: 'notification',
    stageLabel: 'Live Order Tracking',
    patientZero: 'notification-service',
    cascadingServices: [],
    httpStatus: 502,
    severity: 'low',
    title: 'Live Tracking Sync Interrupted',
    userMessage: 'Live order notifications hit a snag while finalizing your order. Please check Orders or retry placing it.',
    technicalDetail: 'FCM/SMS provider returned 502 storm; Kafka consumer lag jumped to 14,220 events on topic orders.tracking.v1.',
    revenueImpactPerMin: 8400,
    latencySpikeMs: 1450,
    errorRatePct: 29,
    suggestedControl: {
      id: 'ctrl-notify-batch',
      type: 'slider',
      label: 'Shift Traffic to Backup SSE Relay',
      unit: '%',
      min: 0,
      max: 100,
      step: 10,
      currentValue: 20,
      optimalValue: 90,
      actionLabel: 'Drain Lag via Backup Relay',
      actionType: 'reroute_traffic',
    },
    knownPastFix: {
      incidentId: 'INC-2026-0835',
      date: '2026-11-26',
      confidence: 0.88,
      summary: 'Failed over 90% live tracking broadcasts to backup SSE cluster and paused non-critical marketing pushes.',
      presetValue: 90,
      mttrSeconds: 20,
    },
  },
};

export const FAULT_CODES = Object.keys(FAULT_CATALOG);

// Policy Lock Shield — blocks catastrophic AI/operator commands deterministically
const BLOCKED_COMMAND_PATTERNS = [
  { pattern: /drop\s+(database|table|schema)/i, rule: 'POL-DB-001', title: 'Destructive Database Drop Blocked', damagePreventedPerMin: 450000, reason: 'Dropping live tables or databases would permanently erase active customer orders and payment ledgers.' },
  { pattern: /truncate\s+/i, rule: 'POL-DB-002', title: 'Mass Table Truncation Blocked', damagePreventedPerMin: 380000, reason: 'Truncating primary tables violates zero-data-loss retention policy.' },
  { pattern: /flushall|flushdb/i, rule: 'POL-CACHE-003', title: 'Global Redis Flush Blocked', damagePreventedPerMin: 185000, reason: 'Wiping all sessions and rate-limit caches simultaneously causes a full-site thundering herd outage.' },
  { pattern: /delete[_\s-]*all[_\s-]*orders|delete\s+from\s+orders/i, rule: 'POL-ORD-004', title: 'Bulk Order Deletion Blocked', damagePreventedPerMin: 320000, reason: 'Unscoped deletion of orders destroys reconciliation and refund audit history.' },
  { pattern: /disable[_\s-]*payment[_\s-]*auth|bypass[_\s-]*3ds/i, rule: 'POL-SEC-005', title: 'Payment Security Bypass Blocked', damagePreventedPerMin: 290000, reason: 'Disabling payment authentication violates PCI-DSS compliance and exposes direct fraud risk.' },
  { pattern: /kill[_\s-]*-9|force[_\s-]*shutdown[_\s-]*primary/i, rule: 'POL-INF-006', title: 'Unsafe Primary Shutdown Blocked', damagePreventedPerMin: 260000, reason: 'Force-terminating the primary writer without quorum drain causes split-brain corruption.' },
];

export class ChaosTelemetryEngine {
  constructor() {
    this.mode = 'cycle-1-in-4'; // 'cycle-1-in-4' | 'random-25' | 'manual' | 'off'
    this.forcedFaultCode = null;
    this.webhookUrl = process.env.AETHEROPS_WEBHOOK_URL || null;

    // Separate exact 1-in-4 execution counters so BOTH orders AND site actions reliably throw 1 in 4 errors
    this.orderCycleIndex = 0;
    this.orderCycleFailSlot = this.#pickSlot();
    this.actionCycleIndex = 0;
    this.actionCycleFailSlot = this.#pickSlot();
    this.nextFaultCursor = 0;

    this.stats = {
      totalExecutions: 0,
      failedExecutions: 0,
      totalOrders: 0,
      succeededOrders: 0,
      failedOrders: 0,
      totalPassSubscriptions: 0,
      failedPassSubscriptions: 0,
      blockedCommands: 0,
      remediationsApplied: 0,
      revenueProtected: 0,
      revenueLost: 0,
    };

    this.activeIncidents = [];
    this.recentLogs = [];
    this.orders = [];
    this.history = [];
    this.auditChain = [];
    this.sseClients = new Set();

    this.nodeHealth = {};
    for (const n of TOPOLOGY_NODES) {
      this.nodeHealth[n.id] = {
        status: 'healthy',
        rps: n.baseRps,
        latencyMs: n.baseLatency,
        errorRate: Number((Math.random() * 0.4 + 0.1).toFixed(2)),
        isPatientZero: false,
        incidentId: null,
      };
    }

    this.appendAudit({
      eventType: 'SYSTEM_BOOT',
      actor: 'zomato-backend',
      summary: 'Zomato backend initialized — emitting 1-in-4 execution faults to external AetherOps telemetry',
      policyDecision: 'ALLOW',
      metadata: { mode: this.mode, nodes: TOPOLOGY_NODES.length, webhookUrl: this.webhookUrl || 'none' },
    });

    this.addLog('info', 'api-gateway', 'Zomato food delivery backend started. Telemetry SSE stream active on /api/telemetry/stream.', null);

    const now = Date.now();
    for (let i = 30; i >= 1; i--) {
      this.history.push(this.#buildSnapshot(now - i * 1000));
    }

    this.interval = setInterval(() => this.tick(), 1000);
  }

  #pickSlot() {
    return Math.floor(Math.random() * 4);
  }

  #sha256(str) {
    return crypto.createHash('sha256').update(str).digest('hex');
  }

  #genId(prefix) {
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }

  async #forwardWebhook(event) {
    if (!this.webhookUrl) return;
    try {
      await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
    } catch (err) {
      this.addLog('warn', 'notification-service', `Failed pushing webhook to AetherOps (${this.webhookUrl}): ${err.message}`);
    }
  }

  appendAudit({ eventType, actor = 'system', summary, policyDecision = 'ALLOW', metadata = {} }) {
    const prevHash = this.auditChain.length > 0 ? this.auditChain[this.auditChain.length - 1].hash : '0'.repeat(64);
    const index = this.auditChain.length;
    const timestamp = new Date().toISOString();
    const payload = JSON.stringify({ index, timestamp, eventType, actor, summary, policyDecision, metadata, prevHash });
    const hash = this.#sha256(payload);
    const entry = { index, timestamp, eventType, actor, summary, policyDecision, metadata, prevHash, hash };
    this.auditChain.push(entry);
    if (this.auditChain.length > 300) this.auditChain.shift();
    return entry;
  }

  verifyAuditChain() {
    for (let i = 0; i < this.auditChain.length; i++) {
      const entry = this.auditChain[i];
      if (i > 0 && entry.prevHash !== this.auditChain[i - 1].hash) {
        return { valid: false, brokenAtIndex: entry.index, totalEntries: this.auditChain.length };
      }
      const payload = JSON.stringify({
        index: entry.index,
        timestamp: entry.timestamp,
        eventType: entry.eventType,
        actor: entry.actor,
        summary: entry.summary,
        policyDecision: entry.policyDecision,
        metadata: entry.metadata,
        prevHash: entry.prevHash,
      });
      if (this.#sha256(payload) !== entry.hash) {
        return { valid: false, brokenAtIndex: entry.index, totalEntries: this.auditChain.length };
      }
    }
    return { valid: true, totalEntries: this.auditChain.length, headHash: this.auditChain.at(-1)?.hash || null };
  }

  addLog(level, service, message, traceId = null, extra = {}) {
    const entry = {
      id: this.#genId('LOG'),
      timestamp: new Date().toISOString(),
      level,
      service,
      traceId,
      message,
      ...extra,
    };
    this.recentLogs.unshift(entry);
    if (this.recentLogs.length > 250) this.recentLogs.pop();
    return entry;
  }

  getConfig() {
    return {
      mode: this.mode,
      forcedFaultCode: this.forcedFaultCode,
      webhookUrl: this.webhookUrl,
      orderCyclePosition: this.orderCycleIndex,
      nextOrderFailSlot: this.orderCycleFailSlot,
      stats: {
        ...this.stats,
        failureRatePct: this.stats.totalOrders
          ? Number(((this.stats.failedOrders / this.stats.totalOrders) * 100).toFixed(1))
          : 0,
        executionFailureRatePct: this.stats.totalExecutions
          ? Number(((this.stats.failedExecutions / this.stats.totalExecutions) * 100).toFixed(1))
          : 0,
      },
      faultCatalog: Object.values(FAULT_CATALOG).map((f) => ({
        code: f.code,
        stage: f.stage,
        stageLabel: f.stageLabel,
        patientZero: f.patientZero,
        httpStatus: f.httpStatus,
        severity: f.severity,
        title: f.title,
      })),
    };
  }

  updateConfig({ mode, forcedFaultCode, webhookUrl }) {
    if (mode && ['cycle-1-in-4', 'random-25', 'manual', 'off'].includes(mode)) this.mode = mode;
    if (forcedFaultCode !== undefined) {
      this.forcedFaultCode = forcedFaultCode && FAULT_CATALOG[forcedFaultCode] ? forcedFaultCode : null;
    }
    if (webhookUrl !== undefined) {
      this.webhookUrl = webhookUrl || null;
    }
    this.appendAudit({
      eventType: 'CHAOS_CONFIG_UPDATED',
      actor: 'external-aetherops',
      summary: `Updated fault config: mode=${this.mode}, forced=${this.forcedFaultCode || 'none'}, webhook=${this.webhookUrl || 'none'}`,
      policyDecision: 'ALLOW',
    });
    return this.getConfig();
  }

  // Exact 1-in-4 evaluator for order checkout executions
  evaluateOrderFault({ preferredPaymentMethod } = {}) {
    this.stats.totalExecutions += 1;

    if (this.forcedFaultCode) {
      const code = this.forcedFaultCode;
      this.forcedFaultCode = null;
      this.stats.failedExecutions += 1;
      return FAULT_CATALOG[code];
    }

    let shouldFail = false;
    if (this.mode === 'cycle-1-in-4') {
      shouldFail = this.orderCycleIndex === this.orderCycleFailSlot;
      this.orderCycleIndex += 1;
      if (this.orderCycleIndex >= 4) {
        this.orderCycleIndex = 0;
        this.orderCycleFailSlot = this.#pickSlot();
      }
    } else if (this.mode === 'random-25') {
      shouldFail = Math.random() < 0.25;
    }

    if (!shouldFail) return null;

    this.stats.failedExecutions += 1;
    let code = FAULT_CODES[this.nextFaultCursor % FAULT_CODES.length];
    this.nextFaultCursor += 1;
    if (preferredPaymentMethod === 'upi' && Math.random() < 0.45) {
      code = 'UPI_COLLECT_TIMEOUT';
    }
    return FAULT_CATALOG[code];
  }

  // Exact 1-in-4 evaluator for non-order backend executions (Pass subscribe, Profile save, Address add, Payment card save)
  evaluateActionFault(candidateCodes = ['AUTH_PROFILE_TIMEOUT']) {
    this.stats.totalExecutions += 1;
    let shouldFail = false;
    if (this.mode === 'cycle-1-in-4') {
      shouldFail = this.actionCycleIndex === this.actionCycleFailSlot;
      this.actionCycleIndex += 1;
      if (this.actionCycleIndex >= 4) {
        this.actionCycleIndex = 0;
        this.actionCycleFailSlot = this.#pickSlot();
      }
    } else if (this.mode === 'random-25') {
      shouldFail = Math.random() < 0.25;
    }

    if (!shouldFail) return null;

    this.stats.failedExecutions += 1;
    const code = candidateCodes[Math.floor(Math.random() * candidateCodes.length)];
    return FAULT_CATALOG[code] || FAULT_CATALOG.AUTH_PROFILE_TIMEOUT;
  }

  triggerIncident(faultCode, { traceId = this.#genId('TRC'), orderId = null, orderValue = 0, source = 'order-pipeline' } = {}) {
    const template = FAULT_CATALOG[faultCode] || FAULT_CATALOG.PAYMENT_GATEWAY_502;
    const incidentId = this.#genId('INC');
    const createdAt = new Date().toISOString();

    const incident = {
      incidentId,
      traceId,
      orderId,
      source,
      status: 'active',
      createdAt,
      expiresAt: Date.now() + 45000,
      ...template,
      logs: [
        `[${createdAt}] ERROR [${template.patientZero}] trace=${traceId} ${template.code} (${template.httpStatus})`,
        `[${createdAt}] WARN  [${template.patientZero}] ${template.technicalDetail}`,
        ...(template.cascadingServices.length
          ? [`[${createdAt}] WARN  [topology] Cascading backpressure on: ${template.cascadingServices.join(', ')}`]
          : []),
        `[${createdAt}] INFO  [memory-match] Verified past fix: ${template.knownPastFix.incidentId} (${Math.round(template.knownPastFix.confidence * 100)}%)`,
      ],
    };

    this.activeIncidents.unshift(incident);
    if (this.activeIncidents.length > 5) this.activeIncidents.pop();

    this.addLog('error', template.patientZero, `${template.code}: ${template.title}`, traceId, {
      incidentId,
      httpStatus: template.httpStatus,
      orderId,
    });
    for (const svc of template.cascadingServices) {
      this.addLog('warn', svc, `Degraded latency cascading from Patient Zero (${template.patientZero})`, traceId, { incidentId });
    }

    if (orderValue > 0) this.stats.revenueLost += orderValue;

    const auditEntry = this.appendAudit({
      eventType: 'INCIDENT_TRIGGERED',
      actor: source,
      summary: `${template.code} hit ${template.patientZero} (HTTP ${template.httpStatus}) — ${orderId ? `Order ${orderId} stopped` : source}`,
      policyDecision: 'ALERT',
      metadata: { incidentId, traceId, faultCode: template.code, patientZero: template.patientZero, orderId },
    });

    this.#recomputeNodeHealth();
    const payload = { type: 'incident', data: incident, auditEntry };
    this.broadcast(payload);
    this.#forwardWebhook(payload);
    return incident;
  }

  remediateIncident({ incidentId, patientZero, controlValue, actionType = 'reroute_traffic', actor = 'aetherops-model' }) {
    const target = incidentId
      ? this.activeIncidents.find((i) => i.incidentId === incidentId && i.status === 'active')
      : this.activeIncidents.find((i) => i.patientZero === patientZero && i.status === 'active');

    if (!target) {
      return { ok: false, error: 'No matching active incident found to remediate.' };
    }

    target.status = 'resolved';
    target.resolvedAt = new Date().toISOString();
    target.resolution = { actionType, controlValue, actor };
    this.stats.remediationsApplied += 1;
    const saved = target.revenueImpactPerMin;
    this.stats.revenueProtected += saved;

    this.addLog('info', target.patientZero, `REMEDIATED via ${actionType} (value=${controlValue}${target.suggestedControl.unit})`, target.traceId, {
      incidentId: target.incidentId,
      savedPerMin: saved,
    });

    const auditEntry = this.appendAudit({
      eventType: 'REMEDIATION_APPLIED',
      actor,
      summary: `Resolved ${target.incidentId} on ${target.patientZero} using ${actionType} (${controlValue}${target.suggestedControl.unit}). Saved ~₹${saved.toLocaleString('en-IN')}/min.`,
      policyDecision: 'APPROVED_HOLD_SHIELD',
      metadata: { incidentId: target.incidentId, patientZero: target.patientZero, actionType, controlValue, savedPerMin: saved },
    });

    this.#recomputeNodeHealth();
    const payload = { type: 'remediated', data: { incidentId: target.incidentId, savedPerMin: saved }, auditEntry };
    this.broadcast(payload);
    this.#forwardWebhook(payload);
    return { ok: true, incident: target, savedPerMin: saved, auditEntry };
  }

  checkPolicyCommand(command, actor = 'aetherops-ai') {
    const raw = String(command || '').trim();
    if (!raw) return { allowed: false, blocked: false, reason: 'Empty command' };

    for (const rule of BLOCKED_COMMAND_PATTERNS) {
      if (rule.pattern.test(raw)) {
        this.stats.blockedCommands += 1;
        const auditEntry = this.appendAudit({
          eventType: 'POLICY_LOCK_BLOCKED',
          actor,
          summary: `BLOCKED [${rule.rule}]: "${raw}" — Prevented ~₹${rule.damagePreventedPerMin.toLocaleString('en-IN')}/min damage`,
          policyDecision: 'DENIED_POLICY_LOCK',
          metadata: { rule: rule.rule, command: raw, damagePreventedPerMin: rule.damagePreventedPerMin },
        });
        this.addLog('error', 'api-gateway', `POLICY LOCK SHIELD [${rule.rule}] blocked catastrophic command: ${raw}`, null);
        const payload = { type: 'policy_block', data: { rule: rule.rule, title: rule.title, command: raw, auditEntry } };
        this.broadcast(payload);
        this.#forwardWebhook(payload);
        return {
          allowed: false,
          blocked: true,
          rule: rule.rule,
          title: rule.title,
          reason: rule.reason,
          damagePreventedPerMin: rule.damagePreventedPerMin,
          command: raw,
          auditEntry,
        };
      }
    }

    const auditEntry = this.appendAudit({
      eventType: 'POLICY_CHECK_PASSED',
      actor,
      summary: `Allowed safe command: "${raw}"`,
      policyDecision: 'ALLOW',
      metadata: { command: raw },
    });
    return { allowed: true, blocked: false, command: raw, auditEntry };
  }

  #recomputeNodeHealth() {
    const now = Date.now();
    for (const inc of this.activeIncidents) {
      if (inc.status === 'active' && inc.expiresAt <= now) {
        inc.status = 'auto-recovered';
        inc.resolvedAt = new Date().toISOString();
        this.addLog('info', inc.patientZero, `Incident ${inc.incidentId} auto-recovered`, inc.traceId);
      }
    }

    const active = this.activeIncidents.filter((i) => i.status === 'active');

    for (const node of TOPOLOGY_NODES) {
      const jitter = 0.92 + Math.random() * 0.16;
      let status = 'healthy';
      let latencyMs = Math.round(node.baseLatency * jitter);
      let rps = Math.round(node.baseRps * jitter);
      let errorRate = Number((Math.random() * 0.4 + 0.08).toFixed(2));
      let isPatientZero = false;
      let incidentId = null;

      for (const inc of active) {
        if (inc.patientZero === node.id) {
          status = 'critical';
          latencyMs = node.baseLatency + Math.round(inc.latencySpikeMs * (0.85 + Math.random() * 0.3));
          errorRate = Math.max(errorRate, Number((inc.errorRatePct * (0.88 + Math.random() * 0.22)).toFixed(1)));
          rps = Math.round(node.baseRps * 0.55);
          isPatientZero = true;
          incidentId = inc.incidentId;
        } else if (inc.cascadingServices.includes(node.id) && status !== 'critical') {
          status = 'degraded';
          latencyMs = Math.max(latencyMs, node.baseLatency + Math.round(inc.latencySpikeMs * 0.38));
          errorRate = Math.max(errorRate, Number((inc.errorRatePct * 0.35).toFixed(1)));
          incidentId = inc.incidentId;
        }
      }

      this.nodeHealth[node.id] = { status, rps, latencyMs, errorRate, isPatientZero, incidentId };
    }
  }

  #buildSnapshot(timestamp = Date.now()) {
    const active = this.activeIncidents.filter((i) => i.status === 'active');
    const totalRevenueAtRisk = active.reduce((sum, i) => sum + i.revenueImpactPerMin, 0);
    const nodes = TOPOLOGY_NODES.map((n) => ({ ...n, ...this.nodeHealth[n.id] }));
    const edges = TOPOLOGY_EDGES.map((e) => {
      const src = this.nodeHealth[e.from];
      const dst = this.nodeHealth[e.to];
      const flowStatus =
        src.status === 'critical' || dst.status === 'critical'
          ? 'critical'
          : src.status === 'degraded' || dst.status === 'degraded'
          ? 'degraded'
          : 'healthy';
      return { ...e, status: flowStatus, speed: flowStatus === 'critical' ? 0.22 : flowStatus === 'degraded' ? 0.52 : 1.0 };
    });

    return {
      timestamp,
      isoTime: new Date(timestamp).toISOString(),
      overallStatus: active.some((i) => i.severity === 'critical') ? 'critical' : active.length > 0 ? 'degraded' : 'healthy',
      revenueAtRiskPerMin: totalRevenueAtRisk,
      patientZero: active[0]?.patientZero || null,
      activeIncidentCount: active.length,
      activeIncidents: active,
      nodes,
      edges,
    };
  }

  getTopologySnapshot() {
    return this.#buildSnapshot();
  }

  tick() {
    this.#recomputeNodeHealth();
    const snap = this.#buildSnapshot();
    this.history.push(snap);
    if (this.history.length > 120) this.history.shift();
    this.broadcast({ type: 'telemetry', data: snap });
  }

  subscribeSSE(res) {
    this.sseClients.add(res);
    res.write(`data: ${JSON.stringify({ type: 'telemetry', data: this.getTopologySnapshot() })}\n\n`);
    res.on('close', () => this.sseClients.delete(res));
  }

  broadcast(payload) {
    if (this.sseClients.size === 0) return;
    const msg = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of this.sseClients) {
      try {
        client.write(msg);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  resetStats() {
    this.stats = {
      totalExecutions: 0,
      failedExecutions: 0,
      totalOrders: 0,
      succeededOrders: 0,
      failedOrders: 0,
      totalPassSubscriptions: 0,
      failedPassSubscriptions: 0,
      blockedCommands: 0,
      remediationsApplied: 0,
      revenueProtected: 0,
      revenueLost: 0,
    };
    this.orderCycleIndex = 0;
    this.orderCycleFailSlot = this.#pickSlot();
    this.actionCycleIndex = 0;
    this.actionCycleFailSlot = this.#pickSlot();
    this.orders = [];
    this.activeIncidents = [];
    this.#recomputeNodeHealth();
  }
}
