-- =====================================================================
-- AquaFacture — Schéma initial
-- Modèle multi-tenant : base partagée, isolation par la colonne tenant_id.
-- Devise de référence : XOF (FCFA). Les montants sont stockés en NUMERIC(14,2).
-- =====================================================================

-- ---------------------------------------------------------------- tenants
CREATE TABLE tenants (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(50)  NOT NULL,
    name        VARCHAR(150) NOT NULL,
    legal_name  VARCHAR(200),
    address     VARCHAR(300),
    phone       VARCHAR(40),
    email       VARCHAR(150),
    logo_url    VARCHAR(500),
    currency    VARCHAR(10)  NOT NULL DEFAULT 'XOF',
    locale      VARCHAR(10)  NOT NULL DEFAULT 'fr',
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_tenants_code UNIQUE (code)
);

-- ---------------------------------------------------------------- app_users
CREATE TABLE app_users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID REFERENCES tenants (id) ON DELETE CASCADE,
    username      VARCHAR(80)  NOT NULL,
    email         VARCHAR(150),
    full_name     VARCHAR(150) NOT NULL,
    password_hash VARCHAR(120) NOT NULL,
    role          VARCHAR(30)  NOT NULL,
    phone         VARCHAR(40),
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    preferences   TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_app_users_username_tenant UNIQUE (tenant_id, username)
);

-- Un compte de plateforme (tenant_id NULL) doit avoir un identifiant unique à l'échelle globale.
CREATE UNIQUE INDEX uq_app_users_platform_username
    ON app_users (username) WHERE tenant_id IS NULL;

CREATE INDEX idx_app_users_tenant ON app_users (tenant_id);

-- ---------------------------------------------------------------- tenant_settings
CREATE TABLE tenant_settings (
    id                              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                       UUID NOT NULL UNIQUE REFERENCES tenants (id) ON DELETE CASCADE,
    unit_price                      NUMERIC(12, 2) NOT NULL DEFAULT 150.00,
    fixed_fee                       NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    meter_maintenance_fee           NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    minimum_billable_consumption    NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    discount_amount                 NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    tax_rate                        NUMERIC(6, 2)  NOT NULL DEFAULT 0.00,
    tax_label                       VARCHAR(120),
    penalty_rate                    NUMERIC(6, 2)  NOT NULL DEFAULT 2.00,
    penalty_period_days              INTEGER       NOT NULL DEFAULT 10,
    penalty_base                    VARCHAR(20)   NOT NULL DEFAULT 'BALANCE',
    penalty_max_periods             INTEGER,
    payment_delay_days              INTEGER       NOT NULL DEFAULT 30,
    invoice_prefix                  VARCHAR(20)   NOT NULL DEFAULT 'FA',
    receipt_prefix                  VARCHAR(20)   NOT NULL DEFAULT 'REC',
    next_invoice_sequence           BIGINT        NOT NULL DEFAULT 1,
    next_receipt_sequence           BIGINT        NOT NULL DEFAULT 1,
    next_consumer_sequence          BIGINT        NOT NULL DEFAULT 1,
    logo_url                        VARCHAR(500),
    accent_color                    VARCHAR(20)   DEFAULT '#0E7C86',
    invoice_footer                  TEXT,
    invoice_note                    TEXT,
    water_unit_label                VARCHAR(20)   DEFAULT 'm³',
    language                        VARCHAR(10)   NOT NULL DEFAULT 'fr',
    currency                        VARCHAR(10)   NOT NULL DEFAULT 'XOF',
    created_at                      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at                      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_settings_penalty_base CHECK (penalty_base IN ('BALANCE', 'TOTAL'))
);

-- ---------------------------------------------------------------- meters
CREATE TABLE meters (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id             UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    serial_number         VARCHAR(60) NOT NULL,
    type                  VARCHAR(30) NOT NULL DEFAULT 'A_COMPTEUR',
    diameter_mm           INTEGER,
    installation_date     DATE,
    last_maintenance_date DATE,
    next_maintenance_date  DATE,
    status                VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_meters_serial_tenant UNIQUE (tenant_id, serial_number)
);

CREATE INDEX idx_meters_tenant ON meters (tenant_id);

-- ---------------------------------------------------------------- consumers
CREATE TABLE consumers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    code            VARCHAR(40)  NOT NULL,
    first_name      VARCHAR(80)  NOT NULL,
    last_name       VARCHAR(80)  NOT NULL,
    phone           VARCHAR(40),
    email           VARCHAR(150),
    address         VARCHAR(300),
    district        VARCHAR(100),
    connection_date DATE,
    meter_id        UUID REFERENCES meters (id) ON DELETE SET NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_consumers_code_tenant UNIQUE (tenant_id, code)
);

CREATE INDEX idx_consumers_tenant ON consumers (tenant_id);
CREATE INDEX idx_consumers_tenant_status ON consumers (tenant_id, status);
CREATE INDEX idx_consumers_meter ON consumers (meter_id);

-- ---------------------------------------------------------------- readings
CREATE TABLE readings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    meter_id        UUID NOT NULL REFERENCES meters (id) ON DELETE CASCADE,
    consumer_id     UUID REFERENCES consumers (id) ON DELETE SET NULL,
    previous_index  NUMERIC(12, 2) NOT NULL DEFAULT 0,
    current_index   NUMERIC(12, 2) NOT NULL DEFAULT 0,
    consumption     NUMERIC(12, 2) NOT NULL DEFAULT 0,
    period_start    DATE         NOT NULL,
    period_end      DATE         NOT NULL,
    reading_date    DATE         NOT NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_readings_indexes CHECK (current_index >= previous_index)
);

CREATE INDEX idx_readings_tenant ON readings (tenant_id);
CREATE INDEX idx_readings_tenant_meter ON readings (tenant_id, meter_id);
CREATE UNIQUE INDEX uq_readings_meter_period ON readings (tenant_id, meter_id, period_end);

-- ---------------------------------------------------------------- invoices
CREATE TABLE invoices (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id          UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    number             VARCHAR(40)   NOT NULL,
    consumer_id        UUID NOT NULL REFERENCES consumers (id) ON DELETE RESTRICT,
    reading_id         UUID REFERENCES readings (id) ON DELETE SET NULL,
    status             VARCHAR(20)   NOT NULL DEFAULT 'DRAFT',
    issue_date         DATE          NOT NULL,
    due_date           DATE          NOT NULL,
    period_start       DATE,
    period_end         DATE,
    previous_index     NUMERIC(12, 2),
    current_index      NUMERIC(12, 2),
    consumption        NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unit_price         NUMERIC(12, 2) NOT NULL DEFAULT 0,
    consumption_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
    fixed_fee          NUMERIC(14, 2) NOT NULL DEFAULT 0,
    maintenance_fee    NUMERIC(14, 2) NOT NULL DEFAULT 0,
    discount           NUMERIC(14, 2) NOT NULL DEFAULT 0,
    tax_rate           NUMERIC(6, 2)  NOT NULL DEFAULT 0,
    tax_amount         NUMERIC(14, 2) NOT NULL DEFAULT 0,
    penalty_rate       NUMERIC(6, 2)  NOT NULL DEFAULT 0,
    penalty_periods    INTEGER        NOT NULL DEFAULT 0,
    penalty_amount     NUMERIC(14, 2) NOT NULL DEFAULT 0,
    subtotal           NUMERIC(14, 2) NOT NULL DEFAULT 0,
    total_amount       NUMERIC(14, 2) NOT NULL DEFAULT 0,
    amount_paid        NUMERIC(14, 2) NOT NULL DEFAULT 0,
    balance            NUMERIC(14, 2) NOT NULL DEFAULT 0,
    notes              TEXT,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_invoices_number_tenant UNIQUE (tenant_id, number)
);

CREATE INDEX idx_invoices_tenant ON invoices (tenant_id);
CREATE INDEX idx_invoices_tenant_status ON invoices (tenant_id, status);
CREATE INDEX idx_invoices_tenant_issue_date ON invoices (tenant_id, issue_date);
CREATE INDEX idx_invoices_tenant_due_date ON invoices (tenant_id, due_date);
CREATE INDEX idx_invoices_consumer ON invoices (consumer_id);

-- ---------------------------------------------------------------- invoice_lines
CREATE TABLE invoice_lines (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    invoice_id  UUID NOT NULL REFERENCES invoices (id) ON DELETE CASCADE,
    type        VARCHAR(30)   NOT NULL,
    designation VARCHAR(250)  NOT NULL,
    quantity    NUMERIC(12, 2) NOT NULL DEFAULT 1,
    unit_price  NUMERIC(14, 2) NOT NULL DEFAULT 0,
    amount      NUMERIC(14, 2) NOT NULL DEFAULT 0,
    sort_order  INTEGER        NOT NULL DEFAULT 0
);

CREATE INDEX idx_invoice_lines_invoice ON invoice_lines (invoice_id);
CREATE INDEX idx_invoice_lines_tenant ON invoice_lines (tenant_id);

-- ---------------------------------------------------------------- payments
CREATE TABLE payments (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id      UUID NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    invoice_id     UUID NOT NULL REFERENCES invoices (id) ON DELETE CASCADE,
    receipt_number VARCHAR(40)  NOT NULL,
    amount         NUMERIC(14, 2) NOT NULL,
    payment_date   DATE          NOT NULL,
    method         VARCHAR(20)   NOT NULL,
    reference      VARCHAR(120),
    notes          TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_payments_receipt_tenant UNIQUE (tenant_id, receipt_number)
);

CREATE INDEX idx_payments_tenant ON payments (tenant_id);
CREATE INDEX idx_payments_invoice ON payments (invoice_id);
CREATE INDEX idx_payments_tenant_date ON payments (tenant_id, payment_date);

-- ---------------------------------------------------------------- audit_logs
CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID REFERENCES tenants (id) ON DELETE CASCADE,
    user_id     UUID REFERENCES app_users (id) ON DELETE SET NULL,
    username    VARCHAR(80),
    action      VARCHAR(60) NOT NULL,
    entity_type VARCHAR(60),
    entity_id   UUID,
    details     TEXT,
    ip_address  VARCHAR(60),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_tenant ON audit_logs (tenant_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
