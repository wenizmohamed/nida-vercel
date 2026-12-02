-- ============================================================================
-- BALDOUR SaaS Platform - PostgreSQL 16 Production Schema + Row-Level Security
-- Multi-tenant isolation enforced at the database engine layer (RLS).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Subscription Plans (Managed by Super Admin)
CREATE TABLE IF NOT EXISTS plans (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(40) UNIQUE NOT NULL,
    name_ar         VARCHAR(120) NOT NULL,
    name_en         VARCHAR(120) NOT NULL,
    price_monthly_kwd NUMERIC(10,3) NOT NULL DEFAULT 0,
    price_yearly_kwd  NUMERIC(10,3) NOT NULL DEFAULT 0,
    max_branches    INTEGER NOT NULL DEFAULT 1,
    max_orders_day  INTEGER NOT NULL DEFAULT 500,
    features_json   JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tenants (Restaurants & Cafes)
CREATE TABLE IF NOT EXISTS tenants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                VARCHAR(80) UNIQUE NOT NULL,
    name_ar             VARCHAR(160) NOT NULL,
    name_en             VARCHAR(160) NOT NULL,
    logo_url            TEXT,
    accent_color        VARCHAR(20) NOT NULL DEFAULT '#0F766E',
    google_review_url   TEXT,
    chime_preset        VARCHAR(40) NOT NULL DEFAULT 'warm_bell',
    status              VARCHAR(30) NOT NULL DEFAULT 'active', -- active | suspended | trial
    plan_id             UUID REFERENCES plans(id),
    foodics_business_id VARCHAR(120),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Branches (Per Restaurant)
CREATE TABLE IF NOT EXISTS branches (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    slug                VARCHAR(100) UNIQUE NOT NULL,
    name_ar             VARCHAR(160) NOT NULL,
    name_en             VARCHAR(160) NOT NULL,
    city                VARCHAR(100),
    foodics_branch_id   VARCHAR(120),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Users (Super Admin, Restaurant Owner, Branch Manager, Cashier)
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id       UUID REFERENCES branches(id) ON DELETE SET NULL,
    email           VARCHAR(180) UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    full_name       VARCHAR(160) NOT NULL,
    role            VARCHAR(32) NOT NULL CHECK (role IN ('super_admin', 'restaurant_owner', 'branch_manager', 'cashier')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Subscriptions & KNET / Tap / MyFatoorah Payments
CREATE TABLE IF NOT EXISTS subscriptions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id                 UUID NOT NULL REFERENCES plans(id),
    billing_cycle           VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
    status                  VARCHAR(30) NOT NULL DEFAULT 'active', -- active | past_due | cancelled | trialing
    amount_kwd              NUMERIC(10,3) NOT NULL,
    provider                VARCHAR(30) NOT NULL DEFAULT 'tap_knet', -- tap_knet | myfatoorah_knet
    provider_charge_id      VARCHAR(160),
    current_period_start    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    current_period_end      TIMESTAMPTZ NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Orders (Zero Customer PII inside QR Tokens)
CREATE TABLE IF NOT EXISTS orders (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id           UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    order_number        VARCHAR(40) NOT NULL,
    source              VARCHAR(30) NOT NULL DEFAULT 'manual', -- manual | foodics | pos
    external_order_id   VARCHAR(140),
    receipt_url         TEXT, -- Optional HTTPS electronic invoice URL supplied by the POS
    status              VARCHAR(30) NOT NULL DEFAULT 'received'
                        CHECK (status IN ('received', 'preparing', 'ready', 'picked_up', 'cancelled')),
    qr_nonce            VARCHAR(64) NOT NULL,
    qr_expires_at       TIMESTAMPTZ NOT NULL,
    ring_count          INTEGER NOT NULL DEFAULT 0,
    last_ring_at        TIMESTAMPTZ,
    ready_at            TIMESTAMPTZ,
    picked_up_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, external_order_id)
);

-- 7. Push Subscriptions (Apple ActivityKit Live Activity + Android Web Push VAPID)
CREATE TABLE IF NOT EXISTS push_registrations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    platform            VARCHAR(24) NOT NULL CHECK (platform IN ('ios_live_activity', 'web_push')),
    apns_activity_token TEXT,
    web_push_endpoint   TEXT,
    web_push_p256dh     TEXT,
    web_push_auth       TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Private Feedback & Smart Review Filter Log
CREATE TABLE IF NOT EXISTS customer_reviews (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id           UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    sentiment           VARCHAR(16) NOT NULL CHECK (sentiment IN ('positive', 'negative')),
    comment             TEXT,
    routed_to_google    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Webhook Idempotency Guard (Foodics / Payment Gateways)
CREATE TABLE IF NOT EXISTS webhook_events (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider            VARCHAR(40) NOT NULL,
    idempotency_key     VARCHAR(200) NOT NULL,
    event_type          VARCHAR(80) NOT NULL,
    payload_json        JSONB NOT NULL,
    processed_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (provider, idempotency_key)
);

-- 10. Immutable Security & Operations Audit Log
CREATE TABLE IF NOT EXISTS audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID REFERENCES tenants(id) ON DELETE SET NULL,
    actor_user_id   UUID REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(100) NOT NULL,
    resource_type   VARCHAR(60) NOT NULL,
    resource_id     VARCHAR(120),
    metadata_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address      VARCHAR(64),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_tenant_status ON orders(tenant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_branch_created ON orders(branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_push_order ON push_registrations(order_id);
CREATE INDEX IF NOT EXISTS idx_audit_tenant_created ON audit_logs(tenant_id, created_at DESC);

-- ============================================================================
-- PostgreSQL Row-Level Security (Strict Multi-Tenant Isolation)
-- Application sets `SET LOCAL app.current_tenant_id = '<uuid>';`
-- or `SET LOCAL app.is_super_admin = 'true';` inside each transaction.
-- ============================================================================
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_branches ON branches;
CREATE POLICY tenant_isolation_branches ON branches
    USING (
        current_setting('app.is_super_admin', true) = 'true'
        OR tenant_id::text = current_setting('app.current_tenant_id', true)
    );

DROP POLICY IF EXISTS tenant_isolation_orders ON orders;
CREATE POLICY tenant_isolation_orders ON orders
    USING (
        current_setting('app.is_super_admin', true) = 'true'
        OR tenant_id::text = current_setting('app.current_tenant_id', true)
    );

DROP POLICY IF EXISTS tenant_isolation_push ON push_registrations;
CREATE POLICY tenant_isolation_push ON push_registrations
    USING (
        current_setting('app.is_super_admin', true) = 'true'
        OR tenant_id::text = current_setting('app.current_tenant_id', true)
    );

DROP POLICY IF EXISTS tenant_isolation_reviews ON customer_reviews;
CREATE POLICY tenant_isolation_reviews ON customer_reviews
    USING (
        current_setting('app.is_super_admin', true) = 'true'
        OR tenant_id::text = current_setting('app.current_tenant_id', true)
    );

DROP POLICY IF EXISTS tenant_isolation_subscriptions ON subscriptions;
CREATE POLICY tenant_isolation_subscriptions ON subscriptions
    USING (
        current_setting('app.is_super_admin', true) = 'true'
        OR tenant_id::text = current_setting('app.current_tenant_id', true)
    );
