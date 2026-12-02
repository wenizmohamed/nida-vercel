# بالدور · BALDOUR — API Reference v1.1

Base URL: `https://<your-domain>`

## Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Accepts `email` and `password`; sets the signed HttpOnly `baldour_session` cookie. |
| `GET` | `/api/auth/me` | Returns the current session user. |
| `DELETE` | `/api/auth/me` | Clears the session cookie. |

Demo quick-login is accepted only while `NEXT_PUBLIC_DEMO_MODE=true`.

## Public plans

`GET /api/public/plans`

Returns active plans with Arabic/English names, monthly/yearly KWD prices, quotas, and features. Internal active/inactive flags are not exposed.

```json
{
  "currency": "KWD",
  "plans": [
    {
      "id": "plan-growth",
      "code": "growth",
      "nameAr": "باقة النمو (الأكثر طلباً)",
      "nameEn": "Growth Pro",
      "priceMonthlyKwd": 45,
      "priceYearlyKwd": 450,
      "maxBranches": 5,
      "maxOrdersDay": 3000,
      "features": ["..."]
    }
  ]
}
```

## Orders and public tracking

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/orders` | Authenticated | Returns data scoped to the caller's tenant. Cross-tenant requests return `403`. |
| `POST` | `/api/orders` | Authenticated | Creates an order and signed QR token. Accepts `branchId`, `orderNumber`, `tenantId` (super admin), and optional `receiptUrl`. |
| `PATCH` | `/api/orders/{id}/status` | Authenticated | Changes status or triggers `reRing`. Publishes realtime updates and registered push updates. |
| `GET` | `/api/orders/public/{token}` | Signed public token | Validates signature and expiry; returns order status, restaurant/branch branding, and `receiptUrl`. |

Public order fields include:

```json
{
  "order": {
    "orderNumber": "515",
    "status": "preparing",
    "source": "foodics",
    "receiptUrl": "https://pos.example.com/receipts/515",
    "ringCount": 0,
    "qrExpiresAt": "..."
  },
  "restaurant": {
    "nameAr": "...",
    "nameEn": "...",
    "logoUrl": "https://cdn.example.com/logo.png",
    "accentColor": "#0F766E"
  }
}
```

`receiptUrl` is `null` when the POS did not provide one. Production receipt links must be HTTPS and cannot contain embedded credentials. The `/receipt/demo-*` relative route is accepted only in demo mode.

## Restaurant branding

`POST /api/tenant/settings` with an authenticated owner/manager session:

```json
{
  "action": "branding",
  "nameAr": "مقهى غيمة المختص",
  "nameEn": "Ghaymah Specialty Coffee",
  "accentColor": "#0F766E",
  "logoUrl": "https://cdn.example.com/ghaymah.png",
  "googleReviewUrl": "https://maps.google.com/?q=...",
  "chimePreset": "warm_bell"
}
```

`logoUrl` accepts HTTPS or an app-relative asset path. `googleReviewUrl` must be HTTPS. The public order response exposes the saved branding to the web customer page and App Clip.

## Foodics webhook

`POST /api/webhooks/foodics`

Headers:

- `X-Foodics-Signature: sha256=<hmac-sha256-hex>` in live mode.
- `Idempotency-Key: <unique-event-id>` recommended.

Example:

```json
{
  "event": "order.created",
  "business_id": "fd_biz_ghaymah_01",
  "branch_id": "fd_br_ghaymah_salmiya",
  "order": {
    "id": "fd_ord_9001",
    "reference": "515",
    "status": 1,
    "receipt_url": "https://pos.example.com/receipts/515"
  }
}
```

`order.receiptUrl` is also accepted. `order.updated` handles status changes and can attach/replace a receipt URL. Matching by Foodics IDs is mandatory in live mode; the demo tenant fallback exists only for `simulate: true` in demo mode.

## Generic POS webhook

`POST /api/webhooks/pos`

Use this adapter for another POS or a small middleware service. Live requests require `POS_WEBHOOK_SECRET` and `X-POS-Signature` calculated over the exact raw JSON body.

```json
{
  "event": "order.created",
  "provider": "your-pos-name",
  "tenant_slug": "ghaymah-coffee",
  "branch_slug": "ghaymah-salmiya",
  "order": {
    "id": "external-order-9001",
    "reference": "515",
    "status": "received",
    "receipt_url": "https://pos.example.com/receipts/515"
  }
}
```

Supported event names are `order.created` and `order.updated`. Common status aliases are normalized to `received`, `preparing`, `ready`, `picked_up`, or `cancelled`.

Successful create returns `201`; a replay returns `200` with `deduplicated: true` and the original order. Invalid payload/receipt URLs return `400`; invalid signatures return `401`; unmatched tenant/branch returns `404`; missing live server secret returns `503`.

## Realtime, counter, and push registration

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/counter/{branchSlug}` | Returns branch/restaurant branding and active orders for the counter display. |
| `GET` | `/api/realtime/stream?orderToken=...` | Customer order SSE stream. |
| `GET` | `/api/realtime/stream?branchSlug=...` | Counter order SSE stream. |
| `POST` | `/api/devices/live-activity-token` | Registers `qrToken` and the iOS ActivityKit push token. |
| `POST` | `/api/devices/webpush-subscribe` | Registers `qrToken` and a browser VAPID subscription. |
| `GET` | `/.well-known/apple-app-site-association` | Returns Apple App Links/App Clips configuration from environment variables. |

## Reviews and billing

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/reviews` | Saves feedback; positive responses can return `googleReviewUrl`, while negative feedback stays internal. |
| `PATCH` | `/api/admin/plans` | Super-admin price/quota update. |
| `POST` / `PATCH` | `/api/admin/tenants` | Super-admin tenant onboarding/status/plan management. |
| `POST` | `/api/billing/checkout` | Creates a Tap/MyFatoorah checkout request; without merchant keys the adapter returns a demo/sandbox-style response. |

## Runtime boundary

The current Next.js routes use the in-memory demo store in `src/lib/store.ts`. PostgreSQL migrations are included, but a persistent repository adapter is not yet wired into these routes. SSE rooms and rate limiting are also process-local. Complete those production integrations before a multi-instance launch.
