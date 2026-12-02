import test from "node:test";
import assert from "node:assert/strict";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3099";

async function loginAs(email) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "Baldour@2026!" }),
  });
  assert.equal(res.status, 200, `Login failed for ${email}`);
  const setCookie = res.headers.get("set-cookie");
  assert.ok(setCookie && setCookie.includes("baldour_session="), "Missing HttpOnly session cookie");
  return setCookie.split(";")[0];
}

test("1. Apple Associated Domains (AASA) endpoint returns valid App Clip JSON", async () => {
  const res = await fetch(`${BASE}/.well-known/apple-app-site-association`);
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.ok(Array.isArray(json.appclips?.apps) && json.appclips.apps.length > 0);
  assert.ok(Array.isArray(json.applinks?.details) && json.applinks.details.length > 0);
});

test("2. Strict Multi-Tenant Isolation blocks Tenant B from reading or mutating Tenant A orders", async () => {
  const ghaymahCookie = await loginAs("owner@ghaymah.kw");
  const cinnamorCookie = await loginAs("owner@cinnamor.sa");

  // Create order under Ghaymah (Tenant A)
  const createRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: ghaymahCookie },
    body: JSON.stringify({ orderNumber: "777" }),
  });
  assert.equal(createRes.status, 201);
  const { order } = await createRes.json();
  assert.ok(order.qrToken && order.qrToken.includes("."));

  // Attempt cross-tenant query by Cinnamor (Tenant B) -> must be 403
  const crossQuery = await fetch(`${BASE}/api/orders?tenantId=ten-ghaymah`, {
    headers: { Cookie: cinnamorCookie },
  });
  assert.equal(crossQuery.status, 403);

  // Attempt cross-tenant status mutation by Cinnamor -> must be 403
  const crossMutate = await fetch(`${BASE}/api/orders/${order.id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cinnamorCookie },
    body: JSON.stringify({ status: "ready" }),
  });
  assert.equal(crossMutate.status, 403);
});

test("3. Signed HMAC QR Token verifies cleanly and rejects tampered signatures", async () => {
  const ghaymahCookie = await loginAs("owner@ghaymah.kw");
  const createRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: ghaymahCookie },
    body: JSON.stringify({ orderNumber: "888" }),
  });
  const { order } = await createRes.json();

  // Valid token succeeds without login
  const pubOk = await fetch(`${BASE}/api/orders/public/${encodeURIComponent(order.qrToken)}`);
  assert.equal(pubOk.status, 200);
  const pubData = await pubOk.json();
  assert.equal(pubData.order.orderNumber, "888");
  assert.equal(pubData.restaurant.nameAr, "مقهى غيمة المختص");

  // Tampered signature rejected with 401
  const tampered = order.qrToken.slice(0, -3) + "XXX";
  const pubBad = await fetch(`${BASE}/api/orders/public/${encodeURIComponent(tampered)}`);
  assert.equal(pubBad.status, 401);
});

test("4. Foodics POS Webhook enforces strict idempotency (zero duplicate orders)", async () => {
  const extId = `fd_test_${Date.now()}`;
  const payload = {
    event: "order.created",
    business_id: "fd_biz_ghaymah_01",
    branch_id: "fd_br_ghaymah_salmiya",
    order: { id: extId, reference: "901", status: 1 },
    simulate: true,
  };

  const r1 = await fetch(`${BASE}/api/webhooks/foodics`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": extId },
    body: JSON.stringify(payload),
  });
  assert.equal(r1.status, 201);
  const j1 = await r1.json();
  assert.equal(j1.deduplicated, false);

  // Replay exact same Foodics webhook -> must deduplicate and return same order ID
  const r2 = await fetch(`${BASE}/api/webhooks/foodics`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": extId },
    body: JSON.stringify(payload),
  });
  assert.equal(r2.status, 200);
  const j2 = await r2.json();
  assert.equal(j2.deduplicated, true);
  assert.equal(j2.order.id, j1.order.id);
});

test("5. Full Order Lifecycle + APNs Live Activity Registration + KNET Checkout + Super Admin Overview", async () => {
  const ghaymahCookie = await loginAs("owner@ghaymah.kw");
  const adminCookie = await loginAs("admin@baldour.app");

  const cRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: ghaymahCookie },
    body: JSON.stringify({ orderNumber: "912" }),
  });
  const { order } = await cRes.json();

  // Register iOS ActivityKit Push Token
  const regRes = await fetch(`${BASE}/api/devices/live-activity-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      qrToken: order.qrToken,
      activityPushToken: "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
    }),
  });
  assert.equal(regRes.status, 200);

  // Mark order ready -> dispatches APNs payload & increments ringCount
  const readyRes = await fetch(`${BASE}/api/orders/${order.id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: ghaymahCookie },
    body: JSON.stringify({ status: "ready" }),
  });
  assert.equal(readyRes.status, 200);
  const readyJson = await readyRes.json();
  assert.equal(readyJson.order.status, "ready");
  assert.equal(readyJson.order.ringCount, 1);
  assert.ok(readyJson.pushSummary.length >= 1);

  // KNET Subscription Checkout
  const knetRes = await fetch(`${BASE}/api/billing/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: ghaymahCookie },
    body: JSON.stringify({ planId: "plan-growth", billingCycle: "yearly", provider: "tap_knet" }),
  });
  assert.equal(knetRes.status, 200);
  const knetJson = await knetRes.json();
  assert.equal(knetJson.checkout.currency, "KWD");

  // Super Admin Overview
  const admRes = await fetch(`${BASE}/api/admin/overview`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(admRes.status, 200);
  const admJson = await admRes.json();
  assert.ok(admJson.kpis.totalTenants >= 3);
  assert.ok(admJson.auditLogs.length >= 3);
});


test("6. Public pricing exposes only active public plan data", async () => {
  const res = await fetch(`${BASE}/api/public/plans`);
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.currency, "KWD");
  assert.ok(Array.isArray(json.plans) && json.plans.length >= 3);
  assert.ok(json.plans.every((plan) => !("isActive" in plan)));
  assert.ok(json.plans.some((plan) => plan.code === "growth" && plan.priceMonthlyKwd > 0));
});

test("7. Generic POS webhook creates a signed order and exposes its HTTPS e-receipt", async () => {
  const externalId = `pos_test_${Date.now()}`;
  const receiptUrl = `https://pos.example.com/receipts/${externalId}`;
  const payload = {
    event: "order.created",
    provider: "demo-pos",
    tenant_slug: "ghaymah-coffee",
    branch_slug: "ghaymah-salmiya",
    order: { id: externalId, reference: "933", status: "received", receipt_url: receiptUrl },
    simulate: true,
  };

  const created = await fetch(`${BASE}/api/webhooks/pos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": externalId },
    body: JSON.stringify(payload),
  });
  assert.equal(created.status, 201);
  const createdJson = await created.json();
  assert.equal(createdJson.order.source, "pos");
  assert.equal(createdJson.order.receiptUrl, receiptUrl);
  assert.ok(createdJson.order.qrToken.includes("."));

  const publicOrder = await fetch(
    `${BASE}/api/orders/public/${encodeURIComponent(createdJson.order.qrToken)}`
  );
  assert.equal(publicOrder.status, 200);
  const publicJson = await publicOrder.json();
  assert.equal(publicJson.order.receiptUrl, receiptUrl);
  assert.equal(publicJson.order.source, "pos");

  const replay = await fetch(`${BASE}/api/webhooks/pos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": externalId },
    body: JSON.stringify(payload),
  });
  assert.equal(replay.status, 200);
  assert.equal((await replay.json()).deduplicated, true);

  const updatedPayload = {
    ...payload,
    event: "order.updated",
    order: { ...payload.order, status: "ready" },
  };
  const updated = await fetch(`${BASE}/api/webhooks/pos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": `${externalId}:ready` },
    body: JSON.stringify(updatedPayload),
  });
  assert.equal(updated.status, 200);
  const updatedJson = await updated.json();
  assert.equal(updatedJson.order.status, "ready");
  assert.equal(updatedJson.order.ringCount, 1);
  assert.equal(updatedJson.order.receiptUrl, receiptUrl);
});

test("8. POS integration rejects insecure or malformed electronic receipt URLs", async () => {
  const res = await fetch(`${BASE}/api/webhooks/pos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event: "order.created",
      provider: "demo-pos",
      order: {
        id: `bad_receipt_${Date.now()}`,
        reference: "934",
        receipt_url: "http://insecure.example.com/receipt",
      },
      simulate: true,
    }),
  });
  assert.equal(res.status, 400);
});
